'use client';

import React, { useEffect } from 'react';
import { Bell, BellRing, X } from 'lucide-react';
import {
  formatReminderDaysSummary,
  ReminderTargetPreview,
  StudyReminderDeliveryV2,
  StudyReminderSettings,
  TestTriggerResultV2,
  UpdateStudyReminderSettingsInput,
} from '@/types/study-reminder';
import { StudyReminderSettingsForm } from './study-reminder-settings-form';

export interface StudyReminderSettingsModalProps {
  isOpen: boolean;
  onClose: () => void;
  settings: StudyReminderSettings | null;
  targetPreview?: ReminderTargetPreview | null;
  deliveries: StudyReminderDeliveryV2[];
  lastTestResult?: TestTriggerResultV2 | null;
  isLoading?: boolean;
  isSaving: boolean;
  isTesting: boolean;
  isRefreshingHistory?: boolean;
  error: string | null;
  onSave: (
    input: UpdateStudyReminderSettingsInput
  ) => Promise<StudyReminderSettings | null>;
  onTestTrigger: () => Promise<TestTriggerResultV2 | null>;
  onRefreshHistory?: () => Promise<unknown>;
  onSavedSuccess?: (saved: StudyReminderSettings) => void;
}

export function StudyReminderSettingsModal({
  isOpen,
  onClose,
  settings,
  targetPreview = null,
  deliveries,
  lastTestResult,
  isLoading,
  isSaving,
  isTesting,
  isRefreshingHistory,
  error,
  onSave,
  onTestTrigger,
  onRefreshHistory,
  onSavedSuccess,
}: StudyReminderSettingsModalProps) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape' && !isSaving) {
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, isSaving, onClose]);

  if (!isOpen) return null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Cài đặt nhắc nhở học tập"
      onClick={() => !isSaving && onClose()}
    >
      <div
        className="w-full max-w-2xl max-h-[90vh] flex flex-col rounded-2xl bg-white dark:bg-[#1d1926] border border-[#ece5ff] dark:border-[#352e43] shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Sticky Modal Header */}
        <div className="bg-gradient-to-r from-[#4F46E5] via-[#6366F1] to-[#3B82F6] px-5 sm:px-6 py-4 text-white flex items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-9 h-9 rounded-xl bg-white/20 backdrop-blur-sm flex items-center justify-center shrink-0">
              <BellRing className="w-5 h-5 text-white" />
            </div>
            <div className="min-w-0">
              <h2 className="text-base sm:text-lg font-extrabold tracking-tight truncate">
                Nhắc nhở học tập
              </h2>
              <p className="text-[11px] sm:text-xs text-indigo-100 truncate">
                Nhắc đúng khóa học bạn đã ghi danh &amp; bảo vệ chuỗi Streak mỗi ngày
              </p>
            </div>
          </div>

          <button
            type="button"
            disabled={isSaving}
            onClick={onClose}
            aria-label="Đóng cửa sổ cài đặt nhắc nhở học tập"
            className="p-2 rounded-xl bg-white/15 hover:bg-white/25 text-white transition-colors cursor-pointer shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Modal Body */}
        <div className="p-5 sm:p-6 overflow-y-auto">
          <StudyReminderSettingsForm
            settings={settings}
            targetPreview={targetPreview}
            deliveries={deliveries}
            lastTestResult={lastTestResult}
            isLoading={isLoading}
            isSaving={isSaving}
            isTesting={isTesting}
            isRefreshingHistory={isRefreshingHistory}
            error={error}
            onSave={onSave}
            onTestTrigger={onTestTrigger}
            onRefreshHistory={onRefreshHistory}
            onSavedSuccess={onSavedSuccess}
            onClose={onClose}
          />
        </div>
      </div>
    </div>
  );
}

export interface StudyReminderStatusButtonProps {
  settings: StudyReminderSettings | null;
  isLoading?: boolean;
  onClick: () => void;
  variant?: 'toolbar' | 'banner' | 'pill';
}

/**
 * Compact status button/pill used in `/my-courses` header and Study Reminder settings triggers.
 */
export function StudyReminderStatusButton({
  settings,
  isLoading = false,
  onClick,
  variant = 'toolbar',
}: StudyReminderStatusButtonProps) {
  const isEnabled = Boolean(settings?.isEnabled);
  const label = isLoading
    ? 'Đang tải nhắc nhở...'
    : isEnabled && settings?.reminderTime
    ? `Nhắc lúc ${settings.reminderTime}`
    : 'Chưa bật nhắc nhở';

  const daysHint =
    isEnabled && settings?.daysOfWeek?.length
      ? formatReminderDaysSummary(settings.daysOfWeek)
      : null;

  if (variant === 'banner') {
    return (
      <button
        type="button"
        onClick={onClick}
        className="px-4 py-3 rounded-xl bg-white/15 hover:bg-white/25 border border-white/20 text-white text-xs font-bold transition-colors inline-flex items-center gap-1.5 cursor-pointer"
      >
        {isEnabled ? (
          <BellRing className="w-4 h-4 text-[#a7f3d0]" />
        ) : (
          <Bell className="w-4 h-4 text-white/90" />
        )}
        <span>{isEnabled ? `${label}${daysHint ? ` (${daysHint})` : ''}` : 'Nhắc nhở học tập'}</span>
      </button>
    );
  }

  if (variant === 'pill') {
    return (
      <button
        type="button"
        onClick={onClick}
        className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[11px] font-bold transition-colors cursor-pointer border ${
          isEnabled
            ? 'bg-indigo-50 dark:bg-indigo-950/50 border-indigo-200 dark:border-indigo-800/70 text-[#4F46E5] dark:text-[#a5b4fc] hover:bg-indigo-100 dark:hover:bg-indigo-900/60'
            : 'bg-[#f8f6ff] dark:bg-[#251f33] border-[#e6dffa] dark:border-[#362e49] text-[#635a72] dark:text-[#b4a9c7] hover:border-[#4F46E5]/50 hover:text-[#4F46E5]'
        }`}
      >
        {isEnabled ? (
          <BellRing className="w-3.5 h-3.5 text-[#4F46E5] dark:text-[#a5b4fc]" />
        ) : (
          <Bell className="w-3.5 h-3.5" />
        )}
        <span className="tabular-nums">{label}</span>
      </button>
    );
  }

  return (
    <button
      type="button"
      onClick={onClick}
      className={`px-3.5 py-2.5 rounded-xl border text-xs font-semibold transition-colors inline-flex items-center gap-1.5 cursor-pointer ${
        isEnabled
          ? 'bg-indigo-50 dark:bg-indigo-950/50 border-indigo-200 dark:border-indigo-800/70 text-[#4F46E5] dark:text-[#a5b4fc] hover:bg-indigo-100 dark:hover:bg-indigo-900/60'
          : 'border-[#e6dffa] dark:border-[#352e43] text-[#4b4452] dark:text-[#cdc3d4] hover:bg-[#f7f1ff] dark:hover:bg-[#221d2d]'
      }`}
    >
      {isEnabled ? (
        <BellRing className="w-3.5 h-3.5 text-[#4F46E5] dark:text-[#a5b4fc]" />
      ) : (
        <Bell className="w-3.5 h-3.5" />
      )}
      <span>Nhắc nhở học tập</span>
      <span
        className={`px-2 py-0.5 rounded-full text-[10px] font-bold tabular-nums ${
          isEnabled
            ? 'bg-[#4F46E5] text-white'
            : 'bg-slate-200/80 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
        }`}
      >
        {label}
      </span>
    </button>
  );
}
