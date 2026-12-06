import { apiClient } from '@/lib/api/client';
import {
  buildAdminApprovePayoutBody,
  buildAdminMarkPayoutPaidBody,
  buildAdminPayoutsListQuery,
  buildAdminRejectPayoutBody,
} from '@/lib/teacher-payout';
import {
  AdminApprovePayoutPayload,
  AdminMarkPayoutPaidPayload,
  AdminPayoutDetailResponse,
  AdminPayoutsListParams,
  AdminPayoutsListResponse,
  AdminPayoutSummaryResponse,
  AdminRejectPayoutPayload,
  TeacherPayoutMutationResponse,
} from '@/types/teacher-payout';

/**
 * TMdemy Admin Payout Management Service (STEP 10.3)
 *
 * Covers all 6 Admin Payout endpoints in api/TEACHER_PAYOUT_API.md.
 * - Uses `cache: 'no-store'` on every request.
 * - Strictly strips empty optional query/body fields to satisfy backend Zod `.strict()`.
 */
export const adminPayoutService = {
  /**
   * 6. GET /api/admin/payouts/summary
   */
  async getAdminPayoutSummary(options?: {
    signal?: AbortSignal;
  }): Promise<AdminPayoutSummaryResponse> {
    return apiClient.get<AdminPayoutSummaryResponse>('/api/admin/payouts/summary', {
      signal: options?.signal,
      cache: 'no-store',
    });
  },

  /**
   * 7. GET /api/admin/payouts
   */
  async getAdminPayouts(
    params?: AdminPayoutsListParams,
    options?: { signal?: AbortSignal }
  ): Promise<AdminPayoutsListResponse> {
    const queryParams = buildAdminPayoutsListQuery(
      params as AdminPayoutsListParams & Record<string, unknown>
    );
    return apiClient.get<AdminPayoutsListResponse>('/api/admin/payouts', {
      params: queryParams,
      signal: options?.signal,
      cache: 'no-store',
    });
  },

  /**
   * 8. GET /api/admin/payouts/:id
   */
  async getAdminPayoutById(
    id: string,
    options?: { signal?: AbortSignal }
  ): Promise<AdminPayoutDetailResponse> {
    return apiClient.get<AdminPayoutDetailResponse>(
      `/api/admin/payouts/${encodeURIComponent(id.trim())}`,
      {
        signal: options?.signal,
        cache: 'no-store',
      }
    );
  },

  /**
   * 9. POST /api/admin/payouts/:id/approve
   */
  async approveAdminPayout(
    id: string,
    body?: AdminApprovePayoutPayload,
    options?: { signal?: AbortSignal }
  ): Promise<TeacherPayoutMutationResponse> {
    const strictBody = buildAdminApprovePayoutBody(body);
    return apiClient.post<TeacherPayoutMutationResponse>(
      `/api/admin/payouts/${encodeURIComponent(id.trim())}/approve`,
      strictBody,
      {
        signal: options?.signal,
        cache: 'no-store',
      }
    );
  },

  /**
   * 10. POST /api/admin/payouts/:id/reject
   */
  async rejectAdminPayout(
    id: string,
    body: AdminRejectPayoutPayload,
    options?: { signal?: AbortSignal }
  ): Promise<TeacherPayoutMutationResponse> {
    const strictBody = buildAdminRejectPayoutBody(body);
    return apiClient.post<TeacherPayoutMutationResponse>(
      `/api/admin/payouts/${encodeURIComponent(id.trim())}/reject`,
      strictBody,
      {
        signal: options?.signal,
        cache: 'no-store',
      }
    );
  },

  /**
   * 11. POST /api/admin/payouts/:id/mark-paid
   */
  async markAdminPayoutPaid(
    id: string,
    body: AdminMarkPayoutPaidPayload,
    options?: { signal?: AbortSignal }
  ): Promise<TeacherPayoutMutationResponse> {
    const strictBody = buildAdminMarkPayoutPaidBody(body);
    return apiClient.post<TeacherPayoutMutationResponse>(
      `/api/admin/payouts/${encodeURIComponent(id.trim())}/mark-paid`,
      strictBody,
      {
        signal: options?.signal,
        cache: 'no-store',
      }
    );
  },
};
