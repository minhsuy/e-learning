import { apiClient } from '@/lib/api/client';
import {
  TeacherTelegramLinkTokenResponse,
  TeacherTelegramStatusResponse,
  TeacherTelegramUnlinkResponse,
} from '@/types/telegram';

export type AdminTelegramStatusResponse = TeacherTelegramStatusResponse;
export type AdminTelegramLinkTokenResponse = TeacherTelegramLinkTokenResponse;
export type AdminTelegramUnlinkResponse = TeacherTelegramUnlinkResponse;

/**
 * TMdemy Admin Telegram Linking Service
 *
 * Covers all 3 Admin Telegram endpoints in api/tg02_account_linking_api.md (Section 2B):
 * - GET    /api/admin/telegram/status
 * - POST   /api/admin/telegram/link-token
 * - DELETE /api/admin/telegram/unlink
 *
 * Every request uses `cache: 'no-store'` and authenticated Admin Bearer JWT.
 */
export const adminTelegramService = {
  /**
   * Check current Telegram linking status for the authenticated ACTIVE ADMIN.
   * GET /api/admin/telegram/status
   */
  async getAdminTelegramStatus(options?: {
    signal?: AbortSignal;
  }): Promise<AdminTelegramStatusResponse> {
    return apiClient.get<AdminTelegramStatusResponse>('/api/admin/telegram/status', {
      signal: options?.signal,
      cache: 'no-store',
    });
  },

  /**
   * Generate a 15-minute single-use linking token and Telegram bot deep link.
   * POST /api/admin/telegram/link-token
   */
  async createAdminTelegramLinkToken(options?: {
    signal?: AbortSignal;
  }): Promise<AdminTelegramLinkTokenResponse> {
    return apiClient.post<AdminTelegramLinkTokenResponse>(
      '/api/admin/telegram/link-token',
      {},
      {
        signal: options?.signal,
        cache: 'no-store',
      }
    );
  },

  /**
   * Unlink the currently linked Admin Telegram account.
   * DELETE /api/admin/telegram/unlink
   */
  async unlinkAdminTelegram(options?: {
    signal?: AbortSignal;
  }): Promise<AdminTelegramUnlinkResponse> {
    return apiClient.delete<AdminTelegramUnlinkResponse>('/api/admin/telegram/unlink', {
      signal: options?.signal,
      cache: 'no-store',
    });
  },
};
