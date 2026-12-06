import { apiClient } from '@/lib/api/client';
import {
  GetLeaderboardParams,
  GetXpHistoryParams,
  LeaderboardApiResponse,
  normalizeUserStreakV2,
  StreakCalendarResponse,
  UserLeaderboardPositionResponse,
  UserStreakResponse,
  UserStreakV2,
  UserXpSummaryResponse,
  XpHistoryApiResponse,
} from '@/types/gamification';

/**
 * Gamification Service (Streak V2 + XP + Leaderboard)
 * Strictly adheres to `api/streak_v2_api.md` & `api/GAMIFICATION_LEADERBOARD_API.md`.
 * Uses `cache: 'no-store'` on all private `/api/users/me/*` and `/api/leaderboard/me` reads.
 */
export const gamificationService = {
  /**
   * Fetch global leaderboard with pagination and optional currentUser position.
   * Public / Authenticated.
   */
  getLeaderboard(
    params?: GetLeaderboardParams,
    options?: { signal?: AbortSignal }
  ): Promise<LeaderboardApiResponse> {
    return apiClient.get<LeaderboardApiResponse>('/api/leaderboard', {
      params: {
        page: params?.page ?? 1,
        limit: params?.limit ?? 20,
        includeMe: params?.includeMe ? true : undefined,
      },
      signal: options?.signal,
      cache: 'no-store',
    });
  },

  /**
   * Fetch current user's position on the global leaderboard.
   * Requires Bearer JWT.
   */
  getUserLeaderboardPosition(options?: {
    signal?: AbortSignal;
  }): Promise<UserLeaderboardPositionResponse> {
    return apiClient.get<UserLeaderboardPositionResponse>('/api/leaderboard/me', {
      signal: options?.signal,
      cache: 'no-store',
    });
  },

  /**
   * Fetch current user's XP summary, current rank, next rank, and effective currentStreak.
   * Requires Bearer JWT.
   */
  getXpSummary(options?: { signal?: AbortSignal }): Promise<UserXpSummaryResponse> {
    return apiClient.get<UserXpSummaryResponse>('/api/users/me/xp-summary', {
      signal: options?.signal,
      cache: 'no-store',
    });
  },

  /**
   * Fetch current user's Streak V2 details (status, weeklyActivity T2..CN, milestones).
   * Requires Bearer JWT.
   */
  async getStreak(options?: { signal?: AbortSignal }): Promise<UserStreakResponse> {
    const res = await apiClient.get<UserStreakResponse>('/api/users/me/streak', {
      signal: options?.signal,
      cache: 'no-store',
    });

    if (res.success && res.data) {
      return {
        ...res,
        data: normalizeUserStreakV2(res.data as Partial<UserStreakV2>),
      };
    }

    return res;
  },

  /**
   * Fetch real daily streak calendar over an inclusive trailing window (7..90 days, default 30).
   * GET /api/users/me/streak/calendar?days=30
   * Requires Bearer JWT.
   */
  getStreakCalendar(
    days = 30,
    options?: { signal?: AbortSignal }
  ): Promise<StreakCalendarResponse> {
    const safeDays = Math.min(90, Math.max(7, Math.round(Number(days) || 30)));
    return apiClient.get<StreakCalendarResponse>(
      `/api/users/me/streak/calendar?days=${safeDays}`,
      {
        signal: options?.signal,
        cache: 'no-store',
      }
    );
  },

  /**
   * Fetch paginated XP transactions history with optional event type filter.
   * Requires Bearer JWT.
   */
  getXpHistory(
    params?: GetXpHistoryParams,
    options?: { signal?: AbortSignal }
  ): Promise<XpHistoryApiResponse> {
    return apiClient.get<XpHistoryApiResponse>('/api/users/me/xp-history', {
      params: {
        page: params?.page ?? 1,
        limit: params?.limit ?? 20,
        type: params?.type,
      },
      signal: options?.signal,
      cache: 'no-store',
    });
  },
};
