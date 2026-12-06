'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertCircle,
  Award,
  CalendarDays,
  Check,
  Flame,
  RefreshCw,
  Shield,
  Trophy,
} from 'lucide-react';
import { useAuth } from '@/hooks/use-auth';
import { useGamification } from '@/contexts/gamification-context';
import { gamificationService } from '@/services/gamification.service';
import {
  computeStreakMilestones,
  formatStreakDayTooltip,
  STREAK_MILESTONE_THRESHOLDS,
  StreakCalendarData,
  StreakCalendarDay,
  StreakMilestoneSummary,
} from '@/types/gamification';

export interface StreakCalendarViewProps {
  calendar: StreakCalendarData | null;
  milestones?: StreakMilestoneSummary | null;
  selectedDays: number;
  onSelectDays?: (days: number) => void;
  isLoading?: boolean;
  error?: string | null;
  onRetry?: () => void;
}

const DAY_WINDOW_OPTIONS = [14, 30, 60] as const;

function getCompletedCellTone(activityCount: number): string {
  if (activityCount >= 5) {
    return 'bg-[#3730A3] text-white border-[#312E81]';
  }
  if (activityCount >= 3) {
    return 'bg-[#4F46E5] text-white border-[#4338CA]';
  }
  return 'bg-indigo-500/85 text-white border-indigo-500';
}

function formatShortDayNumber(isoDate: string): string {
  const parts = isoDate.split('-');
  return parts.length === 3 ? parts[2] : isoDate;
}

/**
 * Pure presentational Streak & 30-Day Activity Calendar section (SSR-testable).
 */
export function StreakCalendarView({
  calendar,
  milestones,
  selectedDays,
  onSelectDays,
  isLoading = false,
  error = null,
  onRetry,
}: StreakCalendarViewProps) {
  const currentStreak = calendar?.currentStreak ?? 0;
  const longestStreak = calendar?.longestStreak ?? 0;
  const totalActiveDays = calendar?.totalActiveDays ?? 0;

  const effectiveMilestones =
    milestones ?? computeStreakMilestones(currentStreak, longestStreak);
  const thresholds =
    effectiveMilestones.thresholds.length > 0
      ? effectiveMilestones.thresholds
      : [...STREAK_MILESTONE_THRESHOLDS];

  return (
    <section
      id="streak-calendar"
      aria-label="Chuỗi học tập và lịch hoạt động 30 ngày"
      className="rounded-2xl bg-white dark:bg-[#1d1926] border border-[#f1ebff] dark:border-[#2f2742] p-5 md:p-6 shadow-xs space-y-5"
    >
      {/* Header & Range Controls */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-indigo-50 dark:bg-indigo-950/60 text-[#4F46E5] dark:text-[#a5b4fc] flex items-center justify-center shrink-0">
            <CalendarDays className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-base md:text-lg font-bold text-[#1c192c] dark:text-[#f4eeff]">
              Chuỗi học tập &amp; Lịch hoạt động {selectedDays} ngày
            </h2>
            <p className="text-xs text-[#635a72] dark:text-[#a9a0b2]">
              Ghi nhận thực tế theo múi giờ Việt Nam (GMT+7) từ bài học, quiz và bài tập lập trình
            </p>
          </div>
        </div>

        {onSelectDays && (
          <div className="flex items-center gap-1 bg-[#f7f4ff] dark:bg-[#251f33] p-1 rounded-xl self-start sm:self-auto">
            {DAY_WINDOW_OPTIONS.map((windowDays) => {
              const active = selectedDays === windowDays;
              return (
                <button
                  key={windowDays}
                  type="button"
                  onClick={() => onSelectDays(windowDays)}
                  className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-colors cursor-pointer tabular-nums ${
                    active
                      ? 'bg-[#4F46E5] text-white shadow-2xs'
                      : 'text-[#635a72] dark:text-[#b4a9c7] hover:text-[#1c192c] dark:hover:text-white'
                  }`}
                >
                  {windowDays} ngày
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Loading Skeleton */}
      {isLoading && !calendar ? (
        <div className="space-y-4 animate-pulse">
          <div className="grid grid-cols-3 gap-3">
            {[1, 2, 3].map((n) => (
              <div key={n} className="h-20 rounded-xl bg-[#f4f1ff] dark:bg-[#251f33]" />
            ))}
          </div>
          <div className="grid grid-cols-7 sm:grid-cols-10 gap-2">
            {Array.from({ length: 20 }).map((_, idx) => (
              <div key={idx} className="h-11 rounded-lg bg-[#f4f1ff] dark:bg-[#251f33]" />
            ))}
          </div>
        </div>
      ) : error && !calendar ? (
        <div className="rounded-xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-2.5 text-xs text-amber-900 dark:text-amber-200">
            <AlertCircle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
            <span>{error}</span>
          </div>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold cursor-pointer shrink-0"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Thử lại</span>
            </button>
          )}
        </div>
      ) : (
        <>
          {/* 3 Summary Metrics */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-4 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-100 dark:border-indigo-900/50 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-[#4F46E5] text-white flex items-center justify-center shrink-0">
                <Flame className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[11px] font-semibold text-[#635a72] dark:text-[#b4a9c7]">
                  Chuỗi hiện tại
                </p>
                <p className="text-xl font-black text-[#1c192c] dark:text-[#f4eeff] tabular-nums">
                  {currentStreak} <span className="text-xs font-semibold">ngày</span>
                </p>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200/70 dark:border-amber-900/40 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-amber-500 text-white flex items-center justify-center shrink-0">
                <Trophy className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[11px] font-semibold text-[#635a72] dark:text-[#b4a9c7]">
                  Kỷ lục dài nhất
                </p>
                <p className="text-xl font-black text-[#1c192c] dark:text-[#f4eeff] tabular-nums">
                  {longestStreak} <span className="text-xs font-semibold">ngày</span>
                </p>
              </div>
            </div>

            <div className="p-4 rounded-xl bg-emerald-50/70 dark:bg-emerald-950/25 border border-emerald-200/70 dark:border-emerald-900/40 flex items-center gap-3">
              <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shrink-0">
                <Check className="w-5 h-5" />
              </div>
              <div>
                <p className="text-[11px] font-semibold text-[#635a72] dark:text-[#b4a9c7]">
                  Số ngày học ({selectedDays} ngày qua)
                </p>
                <p className="text-xl font-black text-[#1c192c] dark:text-[#f4eeff] tabular-nums">
                  {totalActiveDays} <span className="text-xs font-semibold">/ {selectedDays} ngày</span>
                </p>
              </div>
            </div>
          </div>

          {/* Milestone Progression Badges */}
          <div className="rounded-xl bg-[#faf8ff] dark:bg-[#231d32] border border-[#ebe5ff] dark:border-[#342b49] p-4 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
              <span className="font-bold text-[#1c192c] dark:text-[#f4eeff] inline-flex items-center gap-1.5">
                <Award className="w-4 h-4 text-[#4F46E5] dark:text-[#a5b4fc]" />
                <span>Cột mốc chuyên cần</span>
              </span>
              {effectiveMilestones.nextMilestone !== null ? (
                <span className="text-[#4F46E5] dark:text-[#a5b4fc] font-semibold tabular-nums">
                  Mục tiêu kế tiếp: {effectiveMilestones.nextMilestone} ngày (còn{' '}
                  {effectiveMilestones.daysToNextMilestone} ngày)
                </span>
              ) : (
                <span className="text-emerald-600 dark:text-emerald-400 font-bold">
                  Đã chinh phục tất cả cột mốc!
                </span>
              )}
            </div>

            <div className="flex flex-wrap items-center gap-2">
              {thresholds.map((threshold) => {
                const achieved = effectiveMilestones.achievedMilestones.includes(threshold);
                return (
                  <span
                    key={threshold}
                    className={`inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-bold tabular-nums border ${
                      achieved
                        ? 'bg-[#4F46E5] border-[#4F46E5] text-white shadow-2xs'
                        : 'bg-white dark:bg-[#1d1926] border-[#e2d8ff] dark:border-[#372e4c] text-[#635a72] dark:text-[#a9a0b2]'
                    }`}
                  >
                    {achieved && <Check className="w-3 h-3" />}
                    <span>{threshold} ngày</span>
                  </span>
                );
              })}
            </div>
          </div>

          {/* 30-Day Activity Grid */}
          <div className="space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#635a72] dark:text-[#a9a0b2]">
              <span className="font-semibold">
                {calendar?.startDate && calendar?.endDate
                  ? `Từ ${calendar.startDate} đến ${calendar.endDate}`
                  : `${selectedDays} ngày gần nhất`}
              </span>
              <div className="flex items-center gap-3 text-[11px]">
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-xs bg-[#4F46E5]" /> Đã học
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-xs bg-indigo-100 ring-1 ring-[#4F46E5]" /> Hôm nay
                </span>
                <span className="inline-flex items-center gap-1">
                  <span className="w-2.5 h-2.5 rounded-xs bg-slate-200 dark:bg-[#2b2438]" /> Bỏ lỡ
                </span>
              </div>
            </div>

            <div className="grid grid-cols-7 sm:grid-cols-10 gap-2">
              {(calendar?.days ?? []).map((day: StreakCalendarDay) => {
                const tooltip = formatStreakDayTooltip(day);
                const dayNum = formatShortDayNumber(day.date);

                let cellClass =
                  'bg-[#f6f3ff] dark:bg-[#241e33] border-[#e8e1ff] dark:border-[#342b49] text-[#7c7483] dark:text-[#9c92ad]';

                if (day.status === 'COMPLETED') {
                  cellClass = getCompletedCellTone(day.activityCount);
                } else if (day.status === 'FROZEN') {
                  cellClass =
                    'bg-sky-100 dark:bg-sky-950/60 border-sky-300 dark:border-sky-800 text-sky-700 dark:text-sky-300';
                } else if (day.status === 'TODAY_PENDING') {
                  cellClass =
                    'bg-indigo-50 dark:bg-indigo-950/50 border-[#4F46E5] text-[#4F46E5] dark:text-[#a5b4fc] ring-2 ring-[#4F46E5]/40 animate-pulse';
                }

                return (
                  <div
                    key={day.date}
                    title={tooltip}
                    aria-label={tooltip}
                    className={`rounded-xl border p-2 flex flex-col items-center justify-center gap-0.5 transition-transform hover:scale-105 ${cellClass}`}
                  >
                    <span className="text-[10px] font-semibold opacity-80">{day.dayLabel}</span>
                    <div className="flex items-center gap-0.5">
                      {day.status === 'FROZEN' ? (
                        <Shield className="w-3.5 h-3.5" />
                      ) : (
                        <span className="text-xs font-extrabold tabular-nums">{dayNum}</span>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </>
      )}
    </section>
  );
}

/**
 * Connected Profile Page Streak & 30-Day Activity Calendar container.
 * Strictly guarded behind `useAuth()` (`isAuthenticated && user`).
 */
export function ProfileStreakCalendarSection() {
  const { user, isAuthenticated, isLoading: isAuthLoading } = useAuth();
  const { streak } = useGamification();
  const authed = Boolean(isAuthenticated && user);

  const [selectedDays, setSelectedDays] = useState<number>(30);
  const [calendar, setCalendar] = useState<StreakCalendarData | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState<number>(0);

  useEffect(() => {
    let isCurrent = true;
    const controller = new AbortController();

    async function loadCalendar() {
      await Promise.resolve();
      if (!isCurrent || isAuthLoading) return;

      if (!authed) {
        setCalendar(null);
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setError(null);

      try {
        const res = await gamificationService.getStreakCalendar(selectedDays, {
          signal: controller.signal,
        });
        if (!isCurrent) return;
        if (res.success && res.data) {
          setCalendar(res.data);
        } else {
          setCalendar(null);
        }
      } catch (err: unknown) {
        if (!isCurrent) return;
        if ((err as { name?: string })?.name !== 'AbortError') {
          setError(
            err instanceof Error
              ? err.message
              : 'Không thể tải lịch hoạt động chuỗi học tập.'
          );
        }
      } finally {
        if (isCurrent) setIsLoading(false);
      }
    }

    void loadCalendar();

    return () => {
      isCurrent = false;
      controller.abort();
    };
  }, [authed, isAuthLoading, selectedDays, reloadKey, streak?.lastActivityAt]);

  const handleRetry = useCallback(() => {
    setReloadKey((k) => k + 1);
  }, []);

  if (!authed) return null;

  return (
    <StreakCalendarView
      calendar={calendar}
      milestones={streak?.milestones ?? null}
      selectedDays={selectedDays}
      onSelectDays={setSelectedDays}
      isLoading={isLoading}
      error={error}
      onRetry={handleRetry}
    />
  );
}
