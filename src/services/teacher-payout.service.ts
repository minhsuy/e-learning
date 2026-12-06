import { apiClient } from '@/lib/api/client';
import {
  buildCreateTeacherPayoutBody,
  buildTeacherPayoutsListQuery,
} from '@/lib/teacher-payout';
import {
  CreateTeacherPayoutPayload,
  TeacherPayoutDetailResponse,
  TeacherPayoutMutationResponse,
  TeacherPayoutsListParams,
  TeacherPayoutsListResponse,
  TeacherPayoutSummaryResponse,
} from '@/types/teacher-payout';

/**
 * TMdemy Teacher Withdrawal & Payout Service (STEP 10.3)
 *
 * Covers all 5 Teacher Payout endpoints in api/TEACHER_PAYOUT_API.md.
 * - Uses `cache: 'no-store'` on every request.
 * - Strictly strips empty optional params/fields and NEVER transmits `teacherId`
 *   (backend validates via Zod `.strict()` and derives identity solely from JWT).
 */
export const teacherPayoutService = {
  /**
   * 1. GET /api/teacher/payouts/summary
   * Strictly sends zero query parameters.
   */
  async getTeacherPayoutSummary(options?: {
    signal?: AbortSignal;
  }): Promise<TeacherPayoutSummaryResponse> {
    return apiClient.get<TeacherPayoutSummaryResponse>('/api/teacher/payouts/summary', {
      signal: options?.signal,
      cache: 'no-store',
    });
  },

  /**
   * 2. GET /api/teacher/payouts
   */
  async getTeacherPayouts(
    params?: TeacherPayoutsListParams,
    options?: { signal?: AbortSignal }
  ): Promise<TeacherPayoutsListResponse> {
    const queryParams = buildTeacherPayoutsListQuery(
      params as TeacherPayoutsListParams & Record<string, unknown>
    );
    return apiClient.get<TeacherPayoutsListResponse>('/api/teacher/payouts', {
      params: queryParams,
      signal: options?.signal,
      cache: 'no-store',
    });
  },

  /**
   * 3. POST /api/teacher/payouts
   */
  async createTeacherPayout(
    body: CreateTeacherPayoutPayload,
    options?: { signal?: AbortSignal }
  ): Promise<TeacherPayoutMutationResponse> {
    const strictBody = buildCreateTeacherPayoutBody(
      body as CreateTeacherPayoutPayload & Record<string, unknown>
    );
    return apiClient.post<TeacherPayoutMutationResponse>('/api/teacher/payouts', strictBody, {
      signal: options?.signal,
      cache: 'no-store',
    });
  },

  /**
   * 4. GET /api/teacher/payouts/:id
   */
  async getTeacherPayoutById(
    id: string,
    options?: { signal?: AbortSignal }
  ): Promise<TeacherPayoutDetailResponse> {
    return apiClient.get<TeacherPayoutDetailResponse>(
      `/api/teacher/payouts/${encodeURIComponent(id.trim())}`,
      {
        signal: options?.signal,
        cache: 'no-store',
      }
    );
  },

  /**
   * 5. POST /api/teacher/payouts/:id/cancel
   * Sends strict empty JSON object `{}`.
   */
  async cancelTeacherPayout(
    id: string,
    options?: { signal?: AbortSignal }
  ): Promise<TeacherPayoutMutationResponse> {
    return apiClient.post<TeacherPayoutMutationResponse>(
      `/api/teacher/payouts/${encodeURIComponent(id.trim())}/cancel`,
      {},
      {
        signal: options?.signal,
        cache: 'no-store',
      }
    );
  },
};
