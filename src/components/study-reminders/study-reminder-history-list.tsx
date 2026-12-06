'use client';

import React from 'react';
import Link from 'next/link';
import { History, RefreshCw } from 'lucide-react';
import {
  formatVietnamDateTime,
  getDeliveryStatusDisplay,
  getReminderChannelLabel,
  getReminderTypeLabel,
  getSafeEnrolledCourseUrl,
  StudyReminderDeliveryV2,
} from '@/types/study-reminder';

export interface StudyReminderHistoryListProps {
  deliveries: StudyReminderDeliveryV2[];
  isRefreshing?: boolean;
  onRefresh?: () => Promise<unknown>;
  onNavigate?: () => void;
}

/**
 * Renders `GET /api/study-reminders/history` audit entries for Study Reminder V2.
 * Clickable links strictly point to enrolled `/courses/:slug` routes.
 */
export function StudyReminderHistoryList({
  deliveries,
  isRefreshing = false,
  onRefresh,
  onNavigate,
}: StudyReminderHistoryListProps) {
  return (
    <div className="rounded-2xl bg-white dark:bg-[#1a1624] border border-[#ece5ff] dark:border-[#2f2742] p-4 sm:p-5 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <History className="w-4 h-4 text-[#4F46E5] dark:text-[#a5b4fc]" />
          <h4 className="text-xs sm:text-sm font-bold text-[#1c192c] dark:text-[#f4eeff]">
            Lịch sử gửi gần đây
          </h4>
        </div>
        {onRefresh && (
          <button
            type="button"
            disabled={isRefreshing}
            onClick={() => void onRefresh()}
            className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#4F46E5] dark:text-[#a5b4fc] hover:underline disabled:opacity-50 cursor-pointer"
          >
            <RefreshCw className={`w-3 h-3 ${isRefreshing ? 'animate-spin' : ''}`} />
            <span>Làm mới</span>
          </button>
        )}
      </div>

      {deliveries.length === 0 ? (
        <p className="text-xs text-[#635a72] dark:text-[#a9a0b2] py-2">
          Chưa có lịch sử nhắc nhở nào. Hãy bật lịch nhắc hoặc nhấn &ldquo;Gửi nhắc nhở thử ngay&rdquo; để xem nhật ký tại đây.
        </p>
      ) : (
        <ul className="divide-y divide-[#f3eeff] dark:divide-[#2a233b] max-h-60 overflow-y-auto pr-1">
          {deliveries.slice(0, 15).map((delivery) => {
            const statusDisplay = getDeliveryStatusDisplay(delivery);
            const timeLabel = formatVietnamDateTime(
              delivery.sentAt || delivery.claimedAt || delivery.createdAt
            );
            const courseObj = delivery.selectedCourse ?? delivery.course ?? null;
            const courseUrl = getSafeEnrolledCourseUrl(
              delivery.metadata?.targetUrl,
              courseObj?.slug ?? delivery.metadata?.courseSlug
            );
            const courseTitle =
              courseObj?.title ||
              (typeof delivery.metadata?.courseTitle === 'string'
                ? delivery.metadata.courseTitle
                : null);

            return (
              <li
                key={delivery.id}
                className="py-2.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs"
              >
                <div className="min-w-0 space-y-0.5">
                  <div className="flex flex-wrap items-center gap-1.5">
                    <span className="font-bold text-[#1c192c] dark:text-[#f4eeff]">
                      {getReminderTypeLabel(delivery.reminderType)}
                    </span>
                    <span className="px-1.5 py-0.5 rounded bg-[#f4f1ff] dark:bg-[#29223a] text-[#635a72] dark:text-[#cdc3d4] text-[10px] font-semibold">
                      {getReminderChannelLabel(delivery.channel)}
                    </span>
                    <span
                      className={`px-2 py-0.5 rounded-full border text-[10px] font-bold ${statusDisplay.badgeClass}`}
                    >
                      {statusDisplay.label}
                    </span>
                  </div>

                  {courseTitle && (
                    <p className="text-[11px] font-medium text-[#4b4452] dark:text-[#cdc3d4] truncate">
                      Khóa học: {courseTitle}
                    </p>
                  )}

                  <div className="flex flex-wrap items-center gap-2 text-[11px] text-[#635a72] dark:text-[#a9a0b2]">
                    {timeLabel && <span className="tabular-nums">{timeLabel}</span>}
                    {statusDisplay.detail && (
                      <span className="font-medium text-[#4b4452] dark:text-[#cdc3d4]">
                        • {statusDisplay.detail}
                      </span>
                    )}
                  </div>
                </div>

                {courseUrl && (
                  <Link
                    href={courseUrl}
                    onClick={onNavigate}
                    className="text-[11px] font-bold text-[#4F46E5] dark:text-[#a5b4fc] hover:underline shrink-0"
                  >
                    Mở khóa học →
                  </Link>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </div>
  );
}
