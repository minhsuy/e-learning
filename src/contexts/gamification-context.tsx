'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from 'react';
import { useAuth } from '@/hooks/use-auth';
import { gamificationService } from '@/services/gamification.service';
import { toast } from '@/lib/toast';
import {
  computeStreakMilestones,
  normalizeUserStreakV2,
  STREAK_MILESTONE_THRESHOLDS,
  StreakActivityUpdatePayload,
  StreakHealthStatus,
  UserLeaderboardPosition,
  UserStreakV2,
  UserXpSummary,
} from '@/types/gamification';
import { calculateRankProgress, isTodayVietnam } from '@/hooks/use-gamification';

export interface StreakMilestoneCelebration {
  milestone: number;
  currentStreak: number;
  longestStreak: number;
  dailyXpAwarded: number;
  nextMilestone: number | null;
  daysToNextMilestone: number;
}

export interface StreakCelebrationEvaluation {
  shouldToast: boolean;
  toastMessage: string | null;
  milestoneCelebration: StreakMilestoneCelebration | null;
}

/**
 * Pure helper evaluating celebration toast & milestone modal triggers
 * when a learning action returns an additive `streak` payload.
 */
export function evaluateStreakCelebration(
  payload: StreakActivityUpdatePayload | null | undefined
): StreakCelebrationEvaluation {
  if (!payload || !payload.isFirstActivityToday) {
    return {
      shouldToast: false,
      toastMessage: null,
      milestoneCelebration: null,
    };
  }

  const newStreak = Math.max(1, Math.floor(Number(payload.currentStreak) || 1));
  const longestStreak = Math.max(newStreak, Math.floor(Number(payload.longestStreak) || newStreak));
  const dailyXp = Math.max(0, Math.floor(Number(payload.dailyXpAwarded) || 0));

  const xpSuffix = dailyXp > 0 ? ` (+${dailyXp} XP Chuyên cần)` : '';
  const toastMessage = `🔥 Chuỗi học tăng lên ${newStreak} ngày!${xpSuffix}`;

  const reachedMilestone = STREAK_MILESTONE_THRESHOLDS.includes(newStreak);
  const milestones = computeStreakMilestones(newStreak, longestStreak);

  return {
    shouldToast: true,
    toastMessage,
    milestoneCelebration: reachedMilestone
      ? {
          milestone: newStreak,
          currentStreak: newStreak,
          longestStreak,
          dailyXpAwarded: dailyXp,
          nextMilestone: milestones.nextMilestone,
          daysToNextMilestone: milestones.daysToNextMilestone,
        }
      : null,
  };
}

/**
 * Pure state reducer applying an immediate optimistic streak payload
 * before the silent background refresh reconciles weeklyActivity/rank.
 */
export function mergeOptimisticStreakUpdate(
  prev: UserStreakV2 | null,
  payload: StreakActivityUpdatePayload,
  fallbackUserId = ''
): UserStreakV2 {
  const newCurrent = Math.max(0, Math.floor(Number(payload.currentStreak) || 0));
  const newLongest = Math.max(
    newCurrent,
    prev?.longestStreak ?? 0,
    Math.floor(Number(payload.longestStreak) || 0)
  );
  const milestones = computeStreakMilestones(newCurrent, newLongest);

  const updatedWeekly = Array.isArray(prev?.weeklyActivity)
    ? prev.weeklyActivity.map((day) =>
        day.isToday
          ? {
              ...day,
              status: 'COMPLETED' as const,
              activityCount: Math.max(1, day.activityCount + 1),
              xpAwarded: day.xpAwarded + Math.max(0, Math.floor(Number(payload.dailyXpAwarded) || 0)),
            }
          : day
      )
    : [];

  return normalizeUserStreakV2({
    userId: prev?.userId || fallbackUserId,
    currentStreak: newCurrent,
    longestStreak: newLongest,
    lastActivityAt: payload.lastActivityAt ?? new Date().toISOString(),
    timezone: prev?.timezone || 'Asia/Ho_Chi_Minh',
    status: newCurrent > 0 ? 'ACTIVE_TODAY' : prev?.status ?? 'NEW',
    hasStudiedToday: true,
    isAtRisk: false,
    expiresAt: prev?.expiresAt ?? null,
    weeklyActivity: updatedWeekly,
    milestones,
  });
}

export interface GamificationContextValue {
  xpSummary: UserXpSummary | null;
  streak: UserStreakV2 | null;
  position: UserLeaderboardPosition | null;
  isLoading: boolean;
  error: string | null;
  hasStudiedToday: boolean;
  isAtRisk: boolean;
  streakStatus: StreakHealthStatus;
  progressPercent: number;
  milestoneCelebration: StreakMilestoneCelebration | null;
  dismissMilestoneCelebration: () => void;
  applyStreakUpdate: (payload?: StreakActivityUpdatePayload | null) => void;
  refreshGamification: (options?: { silent?: boolean }) => Promise<void>;
}

const GamificationContext = createContext<GamificationContextValue | undefined>(undefined);

export function GamificationProvider({ children }: { children: React.ReactNode }) {
  const { user, isAuthenticated, isLoading: isAuthLoading } = useAuth();
  const authed = Boolean(isAuthenticated && user);
  const userId = user?.id || '';

  const [xpSummary, setXpSummary] = useState<UserXpSummary | null>(null);
  const [streak, setStreak] = useState<UserStreakV2 | null>(null);
  const [position, setPosition] = useState<UserLeaderboardPosition | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [milestoneCelebration, setMilestoneCelebration] =
    useState<StreakMilestoneCelebration | null>(null);

  const activeUserIdRef = useRef<string | null>(null);
  const abortRef = useRef<AbortController | null>(null);

  const fetchAll = useCallback(
    async (options?: { silent?: boolean; signal?: AbortSignal }) => {
      if (!authed) {
        setXpSummary(null);
        setStreak(null);
        setPosition(null);
        setError(null);
        setIsLoading(false);
        return;
      }

      if (!options?.silent) {
        setIsLoading(true);
      }
      setError(null);

      const signal = options?.signal;
      const [xpRes, streakRes, posRes] = await Promise.allSettled([
        gamificationService.getXpSummary({ signal }),
        gamificationService.getStreak({ signal }),
        gamificationService.getUserLeaderboardPosition({ signal }),
      ]);

      if (signal?.aborted) return;

      if (xpRes.status === 'fulfilled' && xpRes.value.success && xpRes.value.data) {
        setXpSummary(xpRes.value.data);
      }

      if (streakRes.status === 'fulfilled' && streakRes.value.success && streakRes.value.data) {
        setStreak(normalizeUserStreakV2(streakRes.value.data));
      } else if (streakRes.status === 'rejected') {
        const err = streakRes.reason;
        if ((err as { name?: string })?.name !== 'AbortError') {
          setError(
            err instanceof Error ? err.message : 'Không thể tải dữ liệu chuỗi học tập.'
          );
        }
      }

      if (posRes.status === 'fulfilled' && posRes.value.success && posRes.value.data) {
        setPosition(posRes.value.data);
      }

      setIsLoading(false);
    },
    [authed]
  );

  // Single session-scoped fetch — eliminates duplicate calls across Header, Home, Profile & Leaderboard
  useEffect(() => {
    let isCurrent = true;
    const controller = new AbortController();
    abortRef.current = controller;

    async function syncSession() {
      await Promise.resolve();
      if (!isCurrent || isAuthLoading) return;

      if (!authed || !userId) {
        activeUserIdRef.current = null;
        setXpSummary(null);
        setStreak(null);
        setPosition(null);
        setMilestoneCelebration(null);
        setError(null);
        setIsLoading(false);
        return;
      }

      if (activeUserIdRef.current !== userId) {
        activeUserIdRef.current = userId;
        await fetchAll({ silent: false, signal: controller.signal });
      }
    }

    void syncSession();

    return () => {
      isCurrent = false;
      controller.abort();
    };
  }, [authed, isAuthLoading, userId, fetchAll]);

  const refreshGamification = useCallback(
    async (options?: { silent?: boolean }) => {
      if (!authed) return;
      await fetchAll({ silent: options?.silent ?? true });
    },
    [authed, fetchAll]
  );

  const dismissMilestoneCelebration = useCallback(() => {
    setMilestoneCelebration(null);
  }, []);

  const applyStreakUpdate = useCallback(
    (payload?: StreakActivityUpdatePayload | null) => {
      if (!authed) return;

      if (payload) {
        setStreak((prev) => mergeOptimisticStreakUpdate(prev, payload, userId));
        setXpSummary((prev) => {
          if (!prev) return prev;
          const addedXp = Math.max(0, Math.floor(Number(payload.dailyXpAwarded) || 0));
          return {
            ...prev,
            xpTotal: prev.xpTotal + addedXp,
            currentStreak: Math.max(0, Math.floor(Number(payload.currentStreak) || prev.currentStreak)),
            longestStreak: Math.max(
              prev.longestStreak,
              Math.floor(Number(payload.longestStreak) || 0)
            ),
            lastActivityAt: payload.lastActivityAt ?? new Date().toISOString(),
          };
        });

        const evaluation = evaluateStreakCelebration(payload);
        if (evaluation.shouldToast && evaluation.toastMessage) {
          toast.success(evaluation.toastMessage, {
            title: 'Chuỗi học tập',
            duration: 5000,
          });
        }
        if (evaluation.milestoneCelebration) {
          setMilestoneCelebration(evaluation.milestoneCelebration);
        }
      }

      // Silently reconcile weeklyActivity, milestones, XP rank, and leaderboard position
      void fetchAll({ silent: true });
    },
    [authed, userId, fetchAll]
  );

  const hasStudiedToday =
    streak?.hasStudiedToday ??
    isTodayVietnam(streak?.lastActivityAt ?? xpSummary?.lastActivityAt ?? null);
  const isAtRisk = Boolean(streak?.isAtRisk);
  const streakStatus: StreakHealthStatus = streak?.status ?? (hasStudiedToday ? 'ACTIVE_TODAY' : 'NEW');
  const progressPercent = xpSummary
    ? calculateRankProgress(xpSummary.xpTotal, xpSummary.rank.minXP, xpSummary.nextRank?.minXP)
    : 0;

  const value = useMemo<GamificationContextValue>(
    () => ({
      xpSummary,
      streak,
      position,
      isLoading: isAuthLoading ? true : isLoading,
      error,
      hasStudiedToday,
      isAtRisk,
      streakStatus,
      progressPercent,
      milestoneCelebration,
      dismissMilestoneCelebration,
      applyStreakUpdate,
      refreshGamification,
    }),
    [
      xpSummary,
      streak,
      position,
      isAuthLoading,
      isLoading,
      error,
      hasStudiedToday,
      isAtRisk,
      streakStatus,
      progressPercent,
      milestoneCelebration,
      dismissMilestoneCelebration,
      applyStreakUpdate,
      refreshGamification,
    ]
  );

  return <GamificationContext.Provider value={value}>{children}</GamificationContext.Provider>;
}

const DEFAULT_FALLBACK_VALUE: GamificationContextValue = {
  xpSummary: null,
  streak: null,
  position: null,
  isLoading: false,
  error: null,
  hasStudiedToday: false,
  isAtRisk: false,
  streakStatus: 'NEW',
  progressPercent: 0,
  milestoneCelebration: null,
  dismissMilestoneCelebration: () => {},
  applyStreakUpdate: () => {},
  refreshGamification: async () => {},
};

/**
 * Primary hook consuming shared `GamificationProvider` state.
 * Falls back safely to idle state if rendered in isolated unit tests outside the provider.
 */
export function useGamification(): GamificationContextValue {
  const ctx = useContext(GamificationContext);
  return ctx ?? DEFAULT_FALLBACK_VALUE;
}
