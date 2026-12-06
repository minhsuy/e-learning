import { apiClient } from '@/lib/api/client';
import {
  GetReminderTargetPreviewResponse,
  GetStudyReminderHistoryResponse,
  GetStudyReminderSettingsResponse,
  TriggerTestReminderResponse,
  UpdateStudyReminderSettingsInput,
  UpdateStudyReminderSettingsResponse,
} from '@/types/study-reminder';

function sanitizeUpdatePayload(
  payload: UpdateStudyReminderSettingsInput
): Record<string, unknown> {
  const body: Record<string, unknown> = {};

  if (typeof payload.isEnabled === 'boolean') {
    body.isEnabled = payload.isEnabled;
  }
  if (typeof payload.reminderTime === 'string' && payload.reminderTime.trim()) {
    body.reminderTime = payload.reminderTime.trim();
  }
  if (Array.isArray(payload.daysOfWeek)) {
    const cleanedDays = Array.from(
      new Set(
        payload.daysOfWeek
          .map((d) => Math.trunc(Number(d)))
          .filter((d) => Number.isInteger(d) && d >= 1 && d <= 7)
      )
    ).sort((a, b) => a - b);
    body.daysOfWeek = cleanedDays;
  }
  if (typeof payload.timezone === 'string' && payload.timezone.trim()) {
    body.timezone = payload.timezone.trim().slice(0, 50);
  }
  if (typeof payload.channelInApp === 'boolean') {
    body.channelInApp = payload.channelInApp;
  }
  if (typeof payload.channelEmail === 'boolean') {
    body.channelEmail = payload.channelEmail;
  }
  if (typeof payload.streakAtRiskEnabled === 'boolean') {
    body.streakAtRiskEnabled = payload.streakAtRiskEnabled;
  }
  if (
    typeof payload.inactivityDaysThreshold === 'number' &&
    Number.isFinite(payload.inactivityDaysThreshold)
  ) {
    body.inactivityDaysThreshold = Math.min(
      14,
      Math.max(2, Math.round(payload.inactivityDaysThreshold))
    );
  }

  return body;
}

/**
 * TMdemy Study Reminder V2 API Service (`api/rem_v2_study_reminders_api.md`)
 *
 * Uses centralized `apiClient` with `cache: 'no-store'` and mandatory Bearer JWT.
 * Real Enrollment Only — zero `/roadmap` or LearningPath coupling.
 */
export const studyReminderService = {
  /**
   * 1. GET /api/study-reminders/settings
   */
  async getReminderSettings(options?: {
    signal?: AbortSignal;
  }): Promise<GetStudyReminderSettingsResponse> {
    return apiClient.get<GetStudyReminderSettingsResponse>('/api/study-reminders/settings', {
      signal: options?.signal,
      cache: 'no-store',
    });
  },

  /**
   * 2. PUT /api/study-reminders/settings
   */
  async updateReminderSettings(
    payload: UpdateStudyReminderSettingsInput,
    options?: { signal?: AbortSignal }
  ): Promise<UpdateStudyReminderSettingsResponse> {
    return apiClient.put<UpdateStudyReminderSettingsResponse>(
      '/api/study-reminders/settings',
      sanitizeUpdatePayload(payload),
      {
        signal: options?.signal,
        cache: 'no-store',
      }
    );
  },

  /**
   * 3. GET /api/study-reminders/preview-target
   */
  async getReminderTargetPreview(options?: {
    signal?: AbortSignal;
  }): Promise<GetReminderTargetPreviewResponse> {
    return apiClient.get<GetReminderTargetPreviewResponse>(
      '/api/study-reminders/preview-target',
      {
        signal: options?.signal,
        cache: 'no-store',
      }
    );
  },

  /**
   * 4. GET /api/study-reminders/history?limit=1..50 (default 20)
   */
  async getReminderHistory(
    limit = 20,
    options?: { signal?: AbortSignal }
  ): Promise<GetStudyReminderHistoryResponse> {
    const safeLimit = Math.min(50, Math.max(1, Math.round(Number(limit) || 20)));
    return apiClient.get<GetStudyReminderHistoryResponse>(
      `/api/study-reminders/history?limit=${safeLimit}`,
      {
        signal: options?.signal,
        cache: 'no-store',
      }
    );
  },

  /**
   * 5. POST /api/study-reminders/test-trigger
   */
  async triggerTestReminder(options?: {
    signal?: AbortSignal;
  }): Promise<TriggerTestReminderResponse> {
    return apiClient.post<TriggerTestReminderResponse>(
      '/api/study-reminders/test-trigger',
      {},
      {
        signal: options?.signal,
        cache: 'no-store',
      }
    );
  },
};
