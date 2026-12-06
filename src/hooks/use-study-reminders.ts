'use client';

import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { studyReminderService } from '@/services/study-reminder.service';
import {
  extractDeliveriesList,
  normalizeStudyReminderError,
  ReminderTargetPreview,
  StudyReminderDeliveryV2,
  StudyReminderSettings,
  TestTriggerResultV2,
  UpdateStudyReminderSettingsInput,
} from '@/types/study-reminder';

export interface UseStudyRemindersOptions {
  /** Number of recent delivery rows to fetch (1..50, default 20). */
  historyLimit?: number;
}

export interface UseStudyRemindersReturn {
  settings: StudyReminderSettings | null;
  targetPreview: ReminderTargetPreview | null;
  deliveries: StudyReminderDeliveryV2[];
  lastTestResult: TestTriggerResultV2 | null;
  isLoading: boolean;
  isSaving: boolean;
  isTesting: boolean;
  isRefreshingHistory: boolean;
  error: string | null;
  isAuthenticated: boolean;
  isAuthLoading: boolean;
  saveSettings: (
    input: UpdateStudyReminderSettingsInput
  ) => Promise<StudyReminderSettings | null>;
  sendTestReminder: () => Promise<TestTriggerResultV2 | null>;
  refreshHistory: (limit?: number) => Promise<StudyReminderDeliveryV2[]>;
  refreshAll: () => Promise<void>;
  clearError: () => void;
}

/**
 * Custom React hook managing Study Reminder V2 (`api/rem_v2_study_reminders_api.md`):
 * settings, deterministic enrolled-course target preview, delivery history,
 * and isolated test triggers (`/api/study-reminders/*`).
 *
 * Strictly guarded by `isAuthenticated && user` — fires zero protected calls for guests.
 */
export function useStudyReminders(
  options?: UseStudyRemindersOptions
): UseStudyRemindersReturn {
  const historyLimit = options?.historyLimit ?? 20;

  const { user, isAuthenticated, isLoading: isAuthLoading } = useAuth();
  const authed = Boolean(isAuthenticated && user);

  const [settings, setSettings] = useState<StudyReminderSettings | null>(null);
  const [targetPreview, setTargetPreview] = useState<ReminderTargetPreview | null>(null);
  const [deliveries, setDeliveries] = useState<StudyReminderDeliveryV2[]>([]);
  const [lastTestResult, setLastTestResult] = useState<TestTriggerResultV2 | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [isTesting, setIsTesting] = useState<boolean>(false);
  const [isRefreshingHistory, setIsRefreshingHistory] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState<number>(0);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  const refreshAll = useCallback(async () => {
    setReloadKey((prev) => prev + 1);
  }, []);

  useEffect(() => {
    let isCurrent = true;
    const controller = new AbortController();

    async function loadReminderState() {
      await Promise.resolve();
      if (!isCurrent) return;

      if (isAuthLoading) return;

      // Strict auth guard: fire ZERO protected calls when unauthenticated
      if (!authed) {
        setSettings(null);
        setTargetPreview(null);
        setDeliveries([]);
        setLastTestResult(null);
        setError(null);
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setError(null);

      const [settingsRes, previewRes, historyRes] = await Promise.allSettled([
        studyReminderService.getReminderSettings({ signal: controller.signal }),
        studyReminderService.getReminderTargetPreview({ signal: controller.signal }),
        studyReminderService.getReminderHistory(historyLimit, { signal: controller.signal }),
      ]);

      if (!isCurrent) return;

      if (settingsRes.status === 'fulfilled') {
        if (settingsRes.value.success && settingsRes.value.data) {
          setSettings(settingsRes.value.data);
        } else {
          setSettings(null);
        }
      } else {
        const err = settingsRes.reason;
        if ((err as { name?: string })?.name !== 'AbortError') {
          setError(
            normalizeStudyReminderError(err, 'Không thể tải cài đặt nhắc nhở học tập.')
          );
        }
      }

      if (previewRes.status === 'fulfilled' && previewRes.value.success && previewRes.value.data) {
        setTargetPreview(previewRes.value.data);
      } else if (previewRes.status === 'rejected') {
        const err = previewRes.reason;
        if ((err as { name?: string })?.name !== 'AbortError') {
          setTargetPreview(null);
        }
      }

      if (historyRes.status === 'fulfilled' && historyRes.value.success) {
        setDeliveries(extractDeliveriesList(historyRes.value.data));
      }

      setIsLoading(false);
    }

    void loadReminderState();

    return () => {
      isCurrent = false;
      controller.abort();
    };
  }, [authed, isAuthLoading, historyLimit, reloadKey]);

  const refreshPreviewAndHistory = useCallback(async () => {
    if (!authed) return;
    const [previewRes, historyRes] = await Promise.allSettled([
      studyReminderService.getReminderTargetPreview(),
      studyReminderService.getReminderHistory(historyLimit),
    ]);

    if (previewRes.status === 'fulfilled' && previewRes.value.success && previewRes.value.data) {
      setTargetPreview(previewRes.value.data);
    }
    if (historyRes.status === 'fulfilled' && historyRes.value.success) {
      setDeliveries(extractDeliveriesList(historyRes.value.data));
    }
  }, [authed, historyLimit]);

  const refreshHistory = useCallback(
    async (limit?: number): Promise<StudyReminderDeliveryV2[]> => {
      if (!authed) return [];
      setIsRefreshingHistory(true);
      try {
        const res = await studyReminderService.getReminderHistory(limit ?? historyLimit);
        if (res.success) {
          const list = extractDeliveriesList(res.data);
          setDeliveries(list);
          return list;
        }
        return [];
      } catch (err: unknown) {
        setError(normalizeStudyReminderError(err, 'Không thể tải lịch sử nhắc nhở học tập.'));
        return [];
      } finally {
        setIsRefreshingHistory(false);
      }
    },
    [authed, historyLimit]
  );

  const saveSettings = useCallback(
    async (
      input: UpdateStudyReminderSettingsInput
    ): Promise<StudyReminderSettings | null> => {
      if (!authed) return null;
      setIsSaving(true);
      setError(null);

      try {
        const res = await studyReminderService.updateReminderSettings(input);
        if (res.success && res.data) {
          setSettings(res.data);
          await refreshPreviewAndHistory();
          return res.data;
        }
        return null;
      } catch (err: unknown) {
        setError(
          normalizeStudyReminderError(err, 'Không thể lưu cài đặt nhắc nhở học tập.')
        );
        return null;
      } finally {
        setIsSaving(false);
      }
    },
    [authed, refreshPreviewAndHistory]
  );

  const sendTestReminder = useCallback(async (): Promise<TestTriggerResultV2 | null> => {
    if (!authed) return null;
    setIsTesting(true);
    setError(null);

    try {
      const res = await studyReminderService.triggerTestReminder();
      if (res.success && res.data) {
        setLastTestResult(res.data);
        await refreshPreviewAndHistory();
        return res.data;
      }
      return null;
    } catch (err: unknown) {
      setError(
        normalizeStudyReminderError(err, 'Không thể gửi nhắc nhở thử nghiệm ngay lúc này.')
      );
      return null;
    } finally {
      setIsTesting(false);
    }
  }, [authed, refreshPreviewAndHistory]);

  return {
    settings,
    targetPreview,
    deliveries,
    lastTestResult,
    isLoading: isAuthLoading ? false : isLoading,
    isSaving,
    isTesting,
    isRefreshingHistory,
    error,
    isAuthenticated: authed,
    isAuthLoading,
    saveSettings,
    sendTestReminder,
    refreshHistory,
    refreshAll,
    clearError,
  };
}
