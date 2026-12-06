'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  Bell,
  BellRing,
  CalendarClock,
  CheckCircle2,
  Clock,
  Flame,
  Info,
  Loader2,
  Mail,
  Send,
  Sparkles,
} from 'lucide-react';
import {
  DEFAULT_STUDY_REMINDER_FORM,
  formatReminderDaysSummary,
  formatVietnamDateTime,
  getReminderChannelLabel,
  getReminderTypeLabel,
  getSafeEnrolledCourseUrl,
  getSkipOrFailureReasonLabel,
  REMINDER_DAY_PRESETS,
  REMINDER_TIME_PRESETS,
  REMINDER_TIME_REGEX,
  ReminderTargetPreview,
  StudyReminderDeliveryV2,
  StudyReminderSettings,
  TestTriggerResultV2,
  UpdateStudyReminderSettingsInput,
  WEEKDAY_OPTIONS,
} from '@/types/study-reminder';
import { StudyReminderTargetPreview } from './study-reminder-target-preview';
import { StudyReminderHistoryList } from './study-reminder-history-list';

export interface StudyReminderSettingsFormProps {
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
  onClose?: () => void;
}

interface DraftEdits {
  isEnabled?: boolean;
  reminderTime?: string;
  daysOfWeek?: number[];
  channelInApp?: boolean;
  channelEmail?: boolean;
  streakAtRiskEnabled?: boolean;
  inactivityDaysThreshold?: number;
}

const INACTIVITY_DAY_OPTIONS = [2, 3, 4, 5, 7, 10, 14] as const;

export function StudyReminderSettingsForm({
  settings,
  targetPreview = null,
  deliveries,
  lastTestResult = null,
  isLoading = false,
  isSaving,
  isTesting,
  isRefreshingHistory = false,
  error,
  onSave,
  onTestTrigger,
  onRefreshHistory,
  onSavedSuccess,
  onClose,
}: StudyReminderSettingsFormProps) {
  const [edits, setEdits] = useState<DraftEdits>({});
  const [localError, setLocalError] = useState<string | null>(null);
  const [savedNotice, setSavedNotice] = useState<string | null>(null);
  const [inlineTestResult, setInlineTestResult] = useState<TestTriggerResultV2 | null>(null);

  const form = useMemo(() => {
    const base = settings ?? DEFAULT_STUDY_REMINDER_FORM;
    return {
      isEnabled: edits.isEnabled ?? base.isEnabled,
      reminderTime: edits.reminderTime ?? base.reminderTime,
      daysOfWeek: edits.daysOfWeek ?? base.daysOfWeek,
      channelInApp: edits.channelInApp ?? base.channelInApp,
      channelEmail: edits.channelEmail ?? base.channelEmail,
      streakAtRiskEnabled: edits.streakAtRiskEnabled ?? base.streakAtRiskEnabled,
      inactivityDaysThreshold:
        edits.inactivityDaysThreshold ?? base.inactivityDaysThreshold,
    };
  }, [settings, edits]);

  const activeTestResult = inlineTestResult ?? lastTestResult;
  const hasChannelConflict = form.isEnabled && !form.channelInApp && !form.channelEmail;
  const hasEmptyDays = form.daysOfWeek.length === 0;
  const hasInvalidTime = !REMINDER_TIME_REGEX.test(form.reminderTime.trim());

  const validationMessage = useMemo(() => {
    if (localError) return localError;
    if (hasChannelConflict) {
      return 'Khi bật nhắc nhở học tập, bạn cần chọn ít nhất 1 kênh nhận (Trong ứng dụng hoặc Email).';
    }
    if (hasEmptyDays) {
      return 'Vui lòng chọn ít nhất 1 ngày trong tuần để nhận nhắc nhở.';
    }
    if (hasInvalidTime) {
      return 'Giờ nhắc nhở phải theo định dạng 24 giờ HH:mm (ví dụ: 20:00).';
    }
    return null;
  }, [localError, hasChannelConflict, hasEmptyDays, hasInvalidTime]);

  const formattedNextRun = formatVietnamDateTime(settings?.nextRunAt);
  const formattedLastReminded = formatVietnamDateTime(settings?.lastRemindedAt);

  const patchDraft = (patch: DraftEdits) => {
    setLocalError(null);
    setSavedNotice(null);
    setEdits((prev) => ({ ...prev, ...patch }));
  };

  const toggleDay = (isoDay: number) => {
    const exists = form.daysOfWeek.includes(isoDay);
    const nextDays = exists
      ? form.daysOfWeek.filter((d) => d !== isoDay)
      : [...form.daysOfWeek, isoDay].sort((a, b) => a - b);
    patchDraft({ daysOfWeek: nextDays });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLocalError(null);
    setSavedNotice(null);

    if (hasChannelConflict) {
      setLocalError(
        'Khi bật nhắc nhở học tập, bạn cần chọn ít nhất 1 kênh nhận (Trong ứng dụng hoặc Email).'
      );
      return;
    }
    if (hasEmptyDays) {
      setLocalError('Vui lòng chọn ít nhất 1 ngày trong tuần để nhận nhắc nhở.');
      return;
    }
    if (hasInvalidTime) {
      setLocalError('Giờ nhắc nhở phải theo định dạng 24 giờ HH:mm (ví dụ: 20:00).');
      return;
    }

    const saved = await onSave({
      isEnabled: form.isEnabled,
      reminderTime: form.reminderTime.trim(),
      daysOfWeek: form.daysOfWeek,
      timezone: 'Asia/Ho_Chi_Minh',
      channelInApp: form.channelInApp,
      channelEmail: form.channelEmail,
      streakAtRiskEnabled: form.streakAtRiskEnabled,
      inactivityDaysThreshold: form.inactivityDaysThreshold,
    });

    if (saved) {
      setEdits({});
      setSavedNotice(
        saved.isEnabled
          ? `Đã lưu lịch nhắc lúc ${saved.reminderTime} (${formatReminderDaysSummary(saved.daysOfWeek)}).`
          : 'Đã tạm tắt nhắc nhở học tập theo lịch.'
      );
      onSavedSuccess?.(saved);
    }
  };

  const handleTriggerTest = async () => {
    setLocalError(null);
    const result = await onTestTrigger();
    if (result) {
      setInlineTestResult(result);
    }
  };

  if (isLoading && !settings) {
    return (
      <div className="space-y-4 animate-pulse py-2">
        <div className="h-20 rounded-2xl bg-[#f3efff] dark:bg-[#251f33]" />
        <div className="h-28 rounded-2xl bg-[#f3efff] dark:bg-[#251f33]" />
        <div className="h-36 rounded-2xl bg-[#f3efff] dark:bg-[#251f33]" />
      </div>
    );
  }

  return (
    <form onSubmit={(e) => void handleSubmit(e)} className="space-y-5">
      {/* 1. Master Switch & Live Next Run Status */}
      <div
        className={`rounded-2xl border p-4 sm:p-5 transition-colors ${
          form.isEnabled
            ? 'bg-gradient-to-r from-indigo-50 via-blue-50/70 to-sky-50 dark:from-indigo-950/50 dark:via-[#211b36] dark:to-sky-950/30 border-indigo-200 dark:border-indigo-800/60'
            : 'bg-[#faf8ff] dark:bg-[#211c2d] border-[#ebe5ff] dark:border-[#342c47]'
        }`}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-start gap-3 min-w-0">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 shadow-2xs ${
                form.isEnabled
                  ? 'bg-[#4F46E5] text-white'
                  : 'bg-slate-200 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
              }`}
            >
              {form.isEnabled ? <BellRing className="w-5 h-5" /> : <Bell className="w-5 h-5" />}
            </div>
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h3 className="text-sm font-extrabold text-[#1c192c] dark:text-[#f4eeff]">
                  Nhắc nhở học tập theo khóa đã ghi danh
                </h3>
                <span
                  className={`px-2 py-0.5 rounded-full text-[10px] font-bold ${
                    form.isEnabled
                      ? 'bg-emerald-100 dark:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300'
                      : 'bg-slate-200/80 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                  }`}
                >
                  {form.isEnabled ? 'Đang bật' : 'Đang tắt'}
                </span>
              </div>
              <p className="text-xs text-[#635a72] dark:text-[#b4a9c7] mt-1 leading-relaxed">
                Hệ thống tự động chọn đúng 1 khóa học bạn đã ghi danh đang cần học tiếp và gửi cùng một liên kết trên mọi kênh. Nếu chưa có khóa đang học dở, hệ thống sẽ tự bỏ qua.
              </p>
            </div>
          </div>

          <button
            type="button"
            role="switch"
            aria-checked={form.isEnabled}
            aria-label="Bật hoặc tắt nhắc nhở học tập theo lịch"
            onClick={() => patchDraft({ isEnabled: !form.isEnabled })}
            className={`relative inline-flex h-7 w-12 shrink-0 items-center rounded-full transition-colors cursor-pointer focus:outline-none focus:ring-2 focus:ring-[#4F46E5] focus:ring-offset-2 dark:focus:ring-offset-[#1d1926] ${
              form.isEnabled ? 'bg-[#4F46E5]' : 'bg-slate-300 dark:bg-slate-700'
            }`}
          >
            <span
              className={`inline-block h-5 w-5 transform rounded-full bg-white shadow-xs transition-transform ${
                form.isEnabled ? 'translate-x-6' : 'translate-x-1'
              }`}
            />
          </button>
        </div>

        <div className="mt-3.5 pt-3 border-t border-indigo-200/60 dark:border-indigo-900/50 flex flex-wrap items-center justify-between gap-2 text-xs">
          <div className="flex items-center gap-1.5 text-[#4b4452] dark:text-[#d1c7e0]">
            <CalendarClock className="w-3.5 h-3.5 text-[#4F46E5] dark:text-[#a5b4fc] shrink-0" />
            {settings?.isEnabled && formattedNextRun ? (
              <span>
                Lần nhắc kế tiếp:{' '}
                <strong className="text-[#1c192c] dark:text-[#f4eeff] tabular-nums">
                  {formattedNextRun}
                </strong>{' '}
                <span className="text-[11px] text-[#635a72] dark:text-[#a9a0b2]">(GMT+7)</span>
              </span>
            ) : form.isEnabled ? (
              <span>
                Nhấn &ldquo;Lưu cài đặt nhắc nhở&rdquo; để kích hoạt và tính lịch nhắc kế tiếp (GMT+7).
              </span>
            ) : (
              <span>Lịch nhắc tự động đang tắt.</span>
            )}
          </div>
          {formattedLastReminded && (
            <span className="text-[11px] text-[#635a72] dark:text-[#a9a0b2] tabular-nums">
              Gửi gần nhất: {formattedLastReminded}
            </span>
          )}
        </div>
      </div>

      {/* 2. Target Enrolled Course Preview */}
      <StudyReminderTargetPreview
        targetPreview={targetPreview}
        isLoading={isLoading}
        onNavigate={onClose}
      />

      {/* Inline Validation or API Error */}
      {(validationMessage || error) && (
        <div
          role="alert"
          className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 p-3.5 flex items-start gap-2.5 text-xs text-rose-800 dark:text-rose-200"
        >
          <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
          <p className="leading-relaxed">{validationMessage || error}</p>
        </div>
      )}

      {/* Save Success Confirmation */}
      {savedNotice && !validationMessage && !error && (
        <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/60 p-3.5 flex items-center gap-2 text-xs font-semibold text-emerald-800 dark:text-emerald-200">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 shrink-0" />
          <span>{savedNotice}</span>
        </div>
      )}

      {/* 3. Schedule Picker (Time & Days of Week) */}
      <div className="rounded-2xl bg-white dark:bg-[#1a1624] border border-[#ece5ff] dark:border-[#2f2742] p-4 sm:p-5 space-y-4">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#4F46E5] dark:text-[#a5b4fc]" />
            <h4 className="text-xs sm:text-sm font-bold text-[#1c192c] dark:text-[#f4eeff]">
              Khung giờ &amp; Ngày nhắc học (Asia/Ho_Chi_Minh)
            </h4>
          </div>
          <span className="text-[11px] font-semibold text-[#4F46E5] dark:text-[#a5b4fc] tabular-nums">
            {form.reminderTime} • {formatReminderDaysSummary(form.daysOfWeek)}
          </span>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-3">
          <label className="flex items-center gap-2 shrink-0">
            <span className="text-xs font-semibold text-[#635a72] dark:text-[#b4a9c7]">
              Giờ nhắc (24h):
            </span>
            <input
              type="time"
              value={form.reminderTime}
              onChange={(e) => patchDraft({ reminderTime: e.target.value })}
              aria-label="Giờ nhắc nhở học tập"
              className="px-3 py-2 rounded-xl bg-[#f8f6ff] dark:bg-[#251f33] border border-[#dfd5ff] dark:border-[#3d3354] text-sm font-bold text-[#1c192c] dark:text-[#f4eeff] tabular-nums focus:outline-none focus:border-[#4F46E5]"
            />
          </label>

          <div className="flex flex-wrap items-center gap-1.5">
            {REMINDER_TIME_PRESETS.map((preset) => {
              const active = form.reminderTime === preset.time;
              return (
                <button
                  key={preset.time}
                  type="button"
                  onClick={() => patchDraft({ reminderTime: preset.time })}
                  className={`px-2.5 py-1.5 rounded-lg text-[11px] font-semibold transition-colors cursor-pointer tabular-nums ${
                    active
                      ? 'bg-[#4F46E5] text-white shadow-2xs'
                      : 'bg-[#f4f1ff] dark:bg-[#262035] text-[#4b4452] dark:text-[#cdc3d4] hover:bg-indigo-100 dark:hover:bg-indigo-950/60'
                  }`}
                >
                  {preset.label}
                </button>
              );
            })}
          </div>
        </div>

        <div className="space-y-2.5 pt-2 border-t border-[#f3eeff] dark:border-[#2a233b]">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#635a72] dark:text-[#b4a9c7]">
              Chọn ngày trong tuần:
            </span>
            <div className="flex flex-wrap items-center gap-1.5">
              {REMINDER_DAY_PRESETS.map((preset) => {
                const isSame =
                  preset.days.length === form.daysOfWeek.length &&
                  preset.days.every((d) => form.daysOfWeek.includes(d));
                return (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => patchDraft({ daysOfWeek: [...preset.days] })}
                    className={`px-2.5 py-1 rounded-md text-[11px] font-semibold transition-colors cursor-pointer ${
                      isSame
                        ? 'bg-indigo-100 dark:bg-indigo-900/60 text-[#4F46E5] dark:text-[#a5b4fc]'
                        : 'text-[#635a72] dark:text-[#a9a0b2] hover:bg-[#f4f1ff] dark:hover:bg-[#262035]'
                    }`}
                  >
                    {preset.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div className="grid grid-cols-7 gap-1.5 sm:gap-2">
            {WEEKDAY_OPTIONS.map((day) => {
              const selected = form.daysOfWeek.includes(day.isoDay);
              return (
                <button
                  key={day.isoDay}
                  type="button"
                  aria-pressed={selected}
                  aria-label={day.fullLabel}
                  onClick={() => toggleDay(day.isoDay)}
                  className={`py-2.5 rounded-xl text-xs font-bold transition-all cursor-pointer border ${
                    selected
                      ? 'bg-[#4F46E5] border-[#4F46E5] text-white shadow-2xs'
                      : 'bg-[#faf8ff] dark:bg-[#231d32] border-[#e7e0ff] dark:border-[#352c4a] text-[#635a72] dark:text-[#b4a9c7] hover:border-[#4F46E5]/50'
                  }`}
                >
                  {day.shortLabel}
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* 4. Delivery Channels */}
      <div className="rounded-2xl bg-white dark:bg-[#1a1624] border border-[#ece5ff] dark:border-[#2f2742] p-4 sm:p-5 space-y-3">
        <h4 className="text-xs sm:text-sm font-bold text-[#1c192c] dark:text-[#f4eeff]">
          Kênh nhận thông báo
        </h4>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label
            className={`flex items-start justify-between gap-3 p-3.5 rounded-xl border cursor-pointer transition-colors ${
              form.channelInApp
                ? 'bg-indigo-50/70 dark:bg-indigo-950/30 border-indigo-300 dark:border-indigo-800'
                : 'bg-[#faf8ff] dark:bg-[#221c30] border-[#ebe5ff] dark:border-[#322947]'
            }`}
          >
            <div className="flex items-start gap-2.5">
              <Bell className="w-4 h-4 text-[#4F46E5] dark:text-[#a5b4fc] shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-bold text-[#1c192c] dark:text-[#f4eeff]">
                  Thông báo trong ứng dụng
                </p>
                <p className="text-[11px] text-[#635a72] dark:text-[#a9a0b2] mt-0.5">
                  Hiển thị realtime trên chuông thông báo &amp; mở thẳng khóa học đã ghi danh.
                </p>
              </div>
            </div>
            <input
              type="checkbox"
              checked={form.channelInApp}
              onChange={(e) => patchDraft({ channelInApp: e.target.checked })}
              className="mt-0.5 h-4 w-4 rounded accent-[#4F46E5] cursor-pointer shrink-0"
            />
          </label>

          <label
            className={`flex items-start justify-between gap-3 p-3.5 rounded-xl border cursor-pointer transition-colors ${
              form.channelEmail
                ? 'bg-indigo-50/70 dark:bg-indigo-950/30 border-indigo-300 dark:border-indigo-800'
                : 'bg-[#faf8ff] dark:bg-[#221c30] border-[#ebe5ff] dark:border-[#322947]'
            }`}
          >
            <div className="flex items-start gap-2.5">
              <Mail className="w-4 h-4 text-[#4F46E5] dark:text-[#a5b4fc] shrink-0 mt-0.5" />
              <div>
                <p className="text-xs font-bold text-[#1c192c] dark:text-[#f4eeff]">
                  Gửi nhắc nhở qua Email
                </p>
                <p className="text-[11px] text-[#635a72] dark:text-[#a9a0b2] mt-0.5">
                  Nhận email nhắc cùng khóa học mục tiêu kèm liên kết học tiếp ngay.
                </p>
              </div>
            </div>
            <input
              type="checkbox"
              checked={form.channelEmail}
              onChange={(e) => patchDraft({ channelEmail: e.target.checked })}
              className="mt-0.5 h-4 w-4 rounded accent-[#4F46E5] cursor-pointer shrink-0"
            />
          </label>
        </div>
      </div>

      {/* 5. Smart Triggers */}
      <div className="rounded-2xl bg-white dark:bg-[#1a1624] border border-[#ece5ff] dark:border-[#2f2742] p-4 sm:p-5 space-y-4">
        <div className="flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[#4F46E5] dark:text-[#a5b4fc]" />
          <h4 className="text-xs sm:text-sm font-bold text-[#1c192c] dark:text-[#f4eeff]">
            Điều kiện nhắc thông minh
          </h4>
        </div>

        <label className="flex items-start justify-between gap-3 cursor-pointer">
          <div className="flex items-start gap-2.5">
            <Flame className="w-4 h-4 text-amber-500 shrink-0 mt-0.5" />
            <div>
              <p className="text-xs font-bold text-[#1c192c] dark:text-[#f4eeff]">
                Bảo vệ chuỗi Streak — nhắc khi bạn có nguy cơ mất chuỗi hôm nay
              </p>
              <p className="text-[11px] text-[#635a72] dark:text-[#a9a0b2] mt-0.5">
                Tự động ưu tiên cảnh báo giữ chuỗi khi hôm qua bạn có học nhưng hôm nay chưa ghi nhận hoạt động.
              </p>
            </div>
          </div>
          <input
            type="checkbox"
            checked={form.streakAtRiskEnabled}
            onChange={(e) => patchDraft({ streakAtRiskEnabled: e.target.checked })}
            className="mt-0.5 h-4 w-4 rounded accent-[#4F46E5] cursor-pointer shrink-0"
          />
        </label>

        <div className="pt-3 border-t border-[#f3eeff] dark:border-[#2a233b] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold text-[#1c192c] dark:text-[#f4eeff]">
              Nhắc quay lại khóa học nếu tạm dừng quá {form.inactivityDaysThreshold} ngày
            </p>
            <p className="text-[11px] text-[#635a72] dark:text-[#a9a0b2] mt-0.5">
              Tính riêng theo hoạt động học thực tế của từng khóa bạn đã ghi danh (2–14 ngày).
            </p>
          </div>
          <select
            aria-label="Số ngày tạm nghỉ trước khi nhắc quay lại"
            value={form.inactivityDaysThreshold}
            onChange={(e) =>
              patchDraft({
                inactivityDaysThreshold: Math.min(14, Math.max(2, Number(e.target.value) || 3)),
              })
            }
            className="px-3 py-2 rounded-xl bg-[#f8f6ff] dark:bg-[#251f33] border border-[#dfd5ff] dark:border-[#3d3354] text-xs font-bold text-[#1c192c] dark:text-[#f4eeff] focus:outline-none focus:border-[#4F46E5] shrink-0 cursor-pointer"
          >
            {INACTIVITY_DAY_OPTIONS.map((days) => (
              <option key={days} value={days}>
                Sau {days} ngày tạm nghỉ
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* 6. Isolated Test Trigger */}
      <div className="rounded-2xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/80 dark:border-indigo-900/60 p-4 space-y-3">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <p className="text-xs font-bold text-[#1c192c] dark:text-[#f4eeff]">
              Kiểm tra nhắc nhở ngay lập tức
            </p>
            <p className="text-[11px] text-[#635a72] dark:text-[#b4a9c7] mt-0.5">
              Chạy thử luồng chọn khóa đã ghi danh và gửi thông báo thử (không ảnh hưởng lịch nhắc định kỳ).
            </p>
          </div>

          <button
            type="button"
            disabled={isTesting}
            onClick={() => void handleTriggerTest()}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-white dark:bg-[#1d1926] border border-[#4F46E5]/40 text-[#4F46E5] dark:text-[#a5b4fc] hover:bg-[#4F46E5] hover:text-white dark:hover:bg-[#4F46E5] dark:hover:text-white disabled:opacity-60 text-xs font-bold transition-colors shadow-2xs shrink-0 cursor-pointer"
          >
            {isTesting ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Đang gửi thử...</span>
              </>
            ) : (
              <>
                <Send className="w-3.5 h-3.5" />
                <span>Gửi nhắc nhở thử ngay</span>
              </>
            )}
          </button>
        </div>

        {activeTestResult && (
          <div
            className={`rounded-xl bg-white dark:bg-[#1d1926] border p-3.5 space-y-2 ${
              activeTestResult.outcome === 'SKIPPED'
                ? 'border-amber-200 dark:border-amber-800/60'
                : 'border-emerald-200 dark:border-emerald-800/60'
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div
                className={`flex items-center gap-1.5 text-xs font-bold ${
                  activeTestResult.outcome === 'SKIPPED'
                    ? 'text-amber-700 dark:text-amber-300'
                    : 'text-emerald-700 dark:text-emerald-300'
                }`}
              >
                {activeTestResult.outcome === 'SKIPPED' ? (
                  <Info className="w-4 h-4 shrink-0" />
                ) : (
                  <CheckCircle2 className="w-4 h-4 shrink-0" />
                )}
                <span>
                  {activeTestResult.outcome === 'SKIPPED'
                    ? `Đã bỏ qua: ${getSkipOrFailureReasonLabel(
                        activeTestResult.skipReason ?? activeTestResult.skipOrFailureReason
                      )}`
                    : `Đã gửi nhắc nhở thử (${getReminderTypeLabel(activeTestResult.reminderType)})`}
                </span>
              </div>
              <div className="flex flex-wrap items-center gap-1.5">
                {activeTestResult.channels.map((ch) => (
                  <span
                    key={`${ch.channel}-${ch.deliveryId ?? ch.status}`}
                    className="px-2 py-0.5 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-[#4F46E5] dark:text-[#a5b4fc] text-[10px] font-bold"
                  >
                    {getReminderChannelLabel(ch.channel)}: {ch.status}
                  </span>
                ))}
              </div>
            </div>

            {(() => {
              const resolvedTestHref = getSafeEnrolledCourseUrl(
                activeTestResult.selectedCourse?.ctaUrl ?? activeTestResult.targetUrl,
                activeTestResult.selectedCourse?.slug ?? activeTestResult.courseSlug
              );
              const resolvedTestTitle =
                activeTestResult.selectedCourse?.title ?? activeTestResult.courseTitle ?? null;
              if (!resolvedTestHref && !resolvedTestTitle) return null;
              return (
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                  <span className="text-[#635a72] dark:text-[#a9a0b2] truncate">
                    Khóa học mục tiêu:{' '}
                    <strong className="text-[#1c192c] dark:text-[#f4eeff]">
                      {resolvedTestTitle || resolvedTestHref}
                    </strong>
                    {typeof activeTestResult.selectedCourse?.progress === 'number'
                      ? ` (${activeTestResult.selectedCourse.progress}%)`
                      : ''}
                  </span>
                  {resolvedTestHref && (
                    <Link
                      href={resolvedTestHref}
                      onClick={onClose}
                      className="inline-flex items-center gap-1 font-bold text-[#4F46E5] dark:text-[#a5b4fc] hover:underline shrink-0"
                    >
                      <span>Mở khóa học</span>
                      <ArrowRight className="w-3.5 h-3.5" />
                    </Link>
                  )}
                </div>
              );
            })()}
          </div>
        )}
      </div>

      {/* 7. Recent Delivery History */}
      <StudyReminderHistoryList
        deliveries={deliveries}
        isRefreshing={isRefreshingHistory}
        onRefresh={onRefreshHistory}
        onNavigate={onClose}
      />

      {/* 8. Form Footer Actions */}
      <div className="flex flex-col-reverse sm:flex-row sm:items-center justify-end gap-2.5 pt-2 border-t border-[#f1ebff] dark:border-[#2f2742]">
        {onClose && (
          <button
            type="button"
            disabled={isSaving}
            onClick={onClose}
            className="px-4 py-2.5 rounded-xl border border-[#e6dffa] dark:border-[#352e43] text-xs font-semibold text-[#4b4452] dark:text-[#cdc3d4] hover:bg-[#f7f1ff] dark:hover:bg-[#221d2d] transition-colors cursor-pointer"
          >
            Đóng
          </button>
        )}

        <button
          type="submit"
          disabled={isSaving || Boolean(validationMessage)}
          className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs sm:text-sm font-bold shadow-sm transition-colors cursor-pointer"
        >
          {isSaving ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              <span>Đang lưu cài đặt...</span>
            </>
          ) : (
            <>
              <CheckCircle2 className="w-4 h-4" />
              <span>Lưu cài đặt nhắc nhở</span>
            </>
          )}
        </button>
      </div>
    </form>
  );
}
