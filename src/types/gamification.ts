import { ApiPagination, ApiResponse } from './api';

export type RankName =
  | 'Beginner'
  | 'Explorer'
  | 'Learner'
  | 'Skilled'
  | 'Advanced'
  | 'Expert'
  | 'Master';

export interface RankDetail {
  name: RankName;
  minXP: number;
  maxXP?: number;
}

export interface NextRankDetail {
  name: RankName;
  minXP: number;
}

export interface UserXpSummary {
  userId: string;
  username: string;
  avatar: string;
  xpTotal: number;
  rank: RankDetail;
  currentStreak: number;
  longestStreak: number;
  lastActivityAt: string | null;
  nextRank: NextRankDetail | null;
  xpToNextRank: number;
}

export type StreakHealthStatus = 'ACTIVE_TODAY' | 'AT_RISK' | 'BROKEN' | 'NEW';

export type StreakWeeklyDayStatus =
  | 'COMPLETED'
  | 'FROZEN'
  | 'TODAY_PENDING'
  | 'MISSED'
  | 'FUTURE';

export type StreakCalendarDayStatus =
  | 'COMPLETED'
  | 'FROZEN'
  | 'TODAY_PENDING'
  | 'MISSED';

export const STREAK_MILESTONE_THRESHOLDS: readonly number[] = [3, 7, 14, 30, 60, 100];

export interface StreakWeeklyDay {
  date: string;
  dayLabel: string;
  status: StreakWeeklyDayStatus;
  activityCount: number;
  lessonCount: number;
  quizCount: number;
  codingCount: number;
  xpAwarded: number;
  isToday: boolean;
}

export interface StreakMilestoneSummary {
  thresholds: number[];
  achievedMilestones: number[];
  nextMilestone: number | null;
  daysToNextMilestone: number;
}

export interface UserStreakV2 {
  userId: string;
  currentStreak: number;
  longestStreak: number;
  lastActivityAt: string | null;
  timezone: string;
  status: StreakHealthStatus;
  hasStudiedToday: boolean;
  isAtRisk: boolean;
  expiresAt: string | null;
  weeklyActivity: StreakWeeklyDay[];
  milestones: StreakMilestoneSummary;
}

/** Backwards-compatible alias for existing callers */
export type UserStreak = UserStreakV2;

export interface StreakCalendarDay {
  date: string;
  dayLabel: string;
  status: StreakCalendarDayStatus;
  streakDayNumber: number;
  activityCount: number;
  lessonCount: number;
  quizCount: number;
  codingCount: number;
  xpAwarded: number;
  isToday: boolean;
}

export interface StreakCalendarData {
  startDate: string;
  endDate: string;
  timezone: string;
  totalActiveDays: number;
  currentStreak: number;
  longestStreak: number;
  days: StreakCalendarDay[];
}

export interface StreakActivityUpdatePayload {
  currentStreak: number;
  longestStreak: number;
  dailyXpAwarded?: number;
  isFirstActivityToday?: boolean;
  lastActivityAt?: string | null;
}

export interface LeaderboardItem {
  rank: number;
  userId: string;
  username: string;
  avatar: string;
  xpTotal: number;
  currentStreak: number;
  rankName: RankName;
  rankLevel: number;
}

export interface LeaderboardResponseData {
  leaderboard: LeaderboardItem[];
  pagination: ApiPagination;
  currentUser?: LeaderboardItem;
}

export interface UserLeaderboardPosition {
  userId: string;
  username: string;
  avatar: string;
  xpTotal: number;
  rank: number;
  rankName: RankName;
  rankLevel: number;
  currentStreak: number;
}

export type XPTransactionType =
  | 'LESSON_COMPLETED'
  | 'QUIZ_COMPLETED'
  | 'CODING_EXERCISE_COMPLETED'
  | 'CODING_CLEAN_CODE_BONUS'
  | 'DAILY_STREAK';

export interface XPTransaction {
  id: string;
  userId: string;
  amount: number;
  type: XPTransactionType;
  eventKey: string;
  createdAt: string;
}

export interface XpHistoryResponseData {
  transactions: XPTransaction[];
  pagination: ApiPagination;
}

export interface GetLeaderboardParams {
  page?: number;
  limit?: number;
  includeMe?: boolean;
}

export interface GetXpHistoryParams {
  page?: number;
  limit?: number;
  type?: XPTransactionType;
}

export type LeaderboardApiResponse = ApiResponse<LeaderboardResponseData>;
export type UserLeaderboardPositionResponse = ApiResponse<UserLeaderboardPosition>;
export type UserXpSummaryResponse = ApiResponse<UserXpSummary>;
export type UserStreakResponse = ApiResponse<UserStreakV2>;
export type StreakCalendarResponse = ApiResponse<StreakCalendarData>;
export type XpHistoryApiResponse = ApiResponse<XpHistoryResponseData>;

/**
 * Computes deterministic milestone progression from current & longest streaks.
 */
export function computeStreakMilestones(
  currentStreak: number,
  longestStreak: number,
  thresholds: readonly number[] = STREAK_MILESTONE_THRESHOLDS
): StreakMilestoneSummary {
  const safeCurrent = Math.max(0, Math.floor(Number(currentStreak) || 0));
  const safeLongest = Math.max(safeCurrent, Math.floor(Number(longestStreak) || 0));
  const best = Math.max(safeCurrent, safeLongest);
  const sorted = [...thresholds].sort((a, b) => a - b);
  const achievedMilestones = sorted.filter((t) => t <= best);
  const nextMilestone = sorted.find((t) => t > safeCurrent) ?? null;
  const daysToNextMilestone = nextMilestone !== null ? nextMilestone - safeCurrent : 0;

  return {
    thresholds: sorted,
    achievedMilestones,
    nextMilestone,
    daysToNextMilestone,
  };
}

/**
 * Safely normalizes a raw `/api/users/me/streak` payload into a strict `UserStreakV2`.
 */
export function normalizeUserStreakV2(raw: Partial<UserStreakV2> | null | undefined): UserStreakV2 {
  const currentStreak = Math.max(0, Math.floor(Number(raw?.currentStreak) || 0));
  const longestStreak = Math.max(currentStreak, Math.floor(Number(raw?.longestStreak) || 0));
  const hasStudiedToday = Boolean(raw?.hasStudiedToday);
  const isAtRisk = Boolean(raw?.isAtRisk);

  const validStatuses: StreakHealthStatus[] = ['ACTIVE_TODAY', 'AT_RISK', 'BROKEN', 'NEW'];
  let status: StreakHealthStatus;
  if (raw?.status && validStatuses.includes(raw.status)) {
    status = raw.status;
  } else if (hasStudiedToday) {
    status = 'ACTIVE_TODAY';
  } else if (isAtRisk && currentStreak > 0) {
    status = 'AT_RISK';
  } else if (raw?.lastActivityAt && currentStreak === 0) {
    status = 'BROKEN';
  } else {
    status = 'NEW';
  }

  const weeklyActivity: StreakWeeklyDay[] = Array.isArray(raw?.weeklyActivity)
    ? raw.weeklyActivity.map((day) => ({
        date: String(day.date || ''),
        dayLabel: String(day.dayLabel || ''),
        status: day.status || 'FUTURE',
        activityCount: Number(day.activityCount) || 0,
        lessonCount: Number(day.lessonCount) || 0,
        quizCount: Number(day.quizCount) || 0,
        codingCount: Number(day.codingCount) || 0,
        xpAwarded: Number(day.xpAwarded) || 0,
        isToday: Boolean(day.isToday),
      }))
    : [];

  const milestones: StreakMilestoneSummary =
    raw?.milestones && Array.isArray(raw.milestones.thresholds)
      ? {
          thresholds: raw.milestones.thresholds,
          achievedMilestones: Array.isArray(raw.milestones.achievedMilestones)
            ? raw.milestones.achievedMilestones
            : [],
          nextMilestone:
            typeof raw.milestones.nextMilestone === 'number'
              ? raw.milestones.nextMilestone
              : null,
          daysToNextMilestone: Math.max(0, Number(raw.milestones.daysToNextMilestone) || 0),
        }
      : computeStreakMilestones(currentStreak, longestStreak);

  return {
    userId: String(raw?.userId || ''),
    currentStreak,
    longestStreak,
    lastActivityAt: raw?.lastActivityAt ?? null,
    timezone: raw?.timezone || 'Asia/Ho_Chi_Minh',
    status,
    hasStudiedToday,
    isAtRisk,
    expiresAt: raw?.expiresAt ?? null,
    weeklyActivity,
    milestones,
  };
}

/**
 * Formats Vietnamese streak status copy across ACTIVE_TODAY, AT_RISK, BROKEN, and NEW states.
 */
export function getStreakStatusCopy(streak: UserStreakV2 | null | undefined): {
  status: StreakHealthStatus;
  heroPill: string;
  headerTooltip: string;
  cardStatusLabel: string;
  atRiskWarning: string | null;
} {
  if (!streak) {
    return {
      status: 'NEW',
      heroPill: 'Bắt đầu chuỗi học đầu tiên ngay hôm nay!',
      headerTooltip: 'Bắt đầu chuỗi học đầu tiên ngay hôm nay!',
      cardStatusLabel: 'Chưa bắt đầu',
      atRiskWarning: null,
    };
  }

  switch (streak.status) {
    case 'ACTIVE_TODAY':
      return {
        status: 'ACTIVE_TODAY',
        heroPill: `🔥 ${streak.currentStreak} ngày • Đã giữ chuỗi hôm nay`,
        headerTooltip: `Tuyệt vời! Chuỗi học ${streak.currentStreak} ngày đã được giữ hôm nay.`,
        cardStatusLabel: 'Đã học hôm nay ✓',
        atRiskWarning: null,
      };
    case 'AT_RISK': {
      const warning = `⚠️ Chuỗi ${streak.currentStreak} ngày sắp hết hạn lúc 23:59 hôm nay — hoàn thành 1 bài học để giữ chuỗi!`;
      return {
        status: 'AT_RISK',
        heroPill: `⚠️ Chuỗi ${streak.currentStreak} ngày sắp hết hạn hôm nay!`,
        headerTooltip: warning,
        cardStatusLabel: 'Sắp hết hạn 23:59!',
        atRiskWarning: warning,
      };
    }
    case 'BROKEN': {
      const brokenCopy =
        streak.longestStreak > 0
          ? `Kỷ lục của bạn là ${streak.longestStreak} ngày — bắt đầu lại ngay!`
          : 'Bắt đầu chuỗi học đầu tiên ngay hôm nay!';
      return {
        status: 'BROKEN',
        heroPill: brokenCopy,
        headerTooltip: brokenCopy,
        cardStatusLabel: 'Bắt đầu chuỗi mới',
        atRiskWarning: null,
      };
    }
    case 'NEW':
    default:
      return {
        status: 'NEW',
        heroPill: 'Bắt đầu chuỗi học đầu tiên ngay hôm nay!',
        headerTooltip: 'Hoàn thành 1 bài học, quiz hoặc bài tập lập trình để mở chuỗi học đầu tiên!',
        cardStatusLabel: 'Bắt đầu hôm nay',
        atRiskWarning: null,
      };
  }
}

/**
 * Builds a rich Vietnamese tooltip string for a daily streak cell.
 */
export function formatStreakDayTooltip(
  day: Pick<
    StreakWeeklyDay,
    'date' | 'dayLabel' | 'status' | 'activityCount' | 'lessonCount' | 'quizCount' | 'codingCount' | 'xpAwarded'
  >
): string {
  const datePrefix = day.date ? `${day.dayLabel} (${day.date})` : day.dayLabel;

  if (day.status === 'FUTURE') {
    return `${datePrefix} — Ngày sắp tới`;
  }
  if (day.status === 'FROZEN') {
    return `${datePrefix} — Đã được bảo vệ bằng khiên chuỗi`;
  }
  if (day.status === 'TODAY_PENDING') {
    return `${datePrefix} — Hôm nay chưa có hoạt động. Hoàn thành 1 bài học để ghi nhận!`;
  }
  if (day.status === 'MISSED' || day.activityCount <= 0) {
    return `${datePrefix} — Không có hoạt động học tập`;
  }

  const parts: string[] = [];
  if (day.lessonCount > 0) parts.push(`${day.lessonCount} bài học`);
  if (day.quizCount > 0) parts.push(`${day.quizCount} quiz`);
  if (day.codingCount > 0) parts.push(`${day.codingCount} lập trình`);
  const detail = parts.length > 0 ? ` (${parts.join(', ')})` : '';
  const xpPart = day.xpAwarded > 0 ? ` • +${day.xpAwarded} XP` : '';

  return `${datePrefix} — ${day.activityCount} hoạt động${detail}${xpPart}`;
}
