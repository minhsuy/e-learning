'use client';

import React, { useState } from 'react';
import { useStudyReminders } from '@/hooks/use-study-reminders';
import { toast } from '@/lib/toast';
import {
  StudyReminderSettingsModal,
  StudyReminderStatusButton,
} from './study-reminder-settings-modal';

export interface StudyReminderQuickTriggerProps {
  variant?: 'toolbar' | 'banner' | 'pill';
}

/**
 * Self-contained Study Reminder trigger pill + settings modal.
 * Strictly guarded by `useStudyReminders()` (`isAuthenticated && user`) so guests
 * render null and fire zero protected requests.
 */
export function StudyReminderQuickTrigger({
  variant = 'pill',
}: StudyReminderQuickTriggerProps) {
  const {
    settings,
    targetPreview,
    deliveries,
    lastTestResult,
    isLoading,
    isSaving,
    isTesting,
    isRefreshingHistory,
    error,
    isAuthenticated,
    saveSettings,
    sendTestReminder,
    refreshHistory,
    clearError,
  } = useStudyReminders();

  const [isModalOpen, setIsModalOpen] = useState(false);

  if (!isAuthenticated) return null;

  const handleOpen = () => {
    clearError();
    setIsModalOpen(true);
  };

  return (
    <>
      <StudyReminderStatusButton
        settings={settings}
        isLoading={isLoading}
        onClick={handleOpen}
        variant={variant}
      />

      <StudyReminderSettingsModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        settings={settings}
        targetPreview={targetPreview}
        deliveries={deliveries}
        lastTestResult={lastTestResult}
        isLoading={isLoading}
        isSaving={isSaving}
        isTesting={isTesting}
        isRefreshingHistory={isRefreshingHistory}
        error={error}
        onSave={saveSettings}
        onTestTrigger={sendTestReminder}
        onRefreshHistory={() => refreshHistory()}
        onSavedSuccess={(saved) => {
          toast.success(
            saved.isEnabled
              ? `Đã bật nhắc nhở học tập lúc ${saved.reminderTime}!`
              : 'Đã tắt lịch nhắc nhở học tập.'
          );
        }}
      />
    </>
  );
}
