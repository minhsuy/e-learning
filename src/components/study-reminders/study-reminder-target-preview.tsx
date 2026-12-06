'use client';

import React from 'react';
import Link from 'next/link';
import { ArrowRight, BookOpen, Compass, Info } from 'lucide-react';
import {
  getReminderTypeLabel,
  getSafeEnrolledCourseUrl,
  getSelectionTierLabel,
  getSkipOrFailureReasonLabel,
  ReminderTargetPreview,
} from '@/types/study-reminder';

export interface StudyReminderTargetPreviewProps {
  targetPreview: ReminderTargetPreview | null;
  isLoading?: boolean;
  onNavigate?: () => void;
}

/**
 * Renders `GET /api/study-reminders/preview-target` for Study Reminder V2.
 * Strictly grounded in real enrolled courses (`/courses/:slug`) — zero `/roadmap` links.
 */
export function StudyReminderTargetPreview({
  targetPreview,
  isLoading = false,
  onNavigate,
}: StudyReminderTargetPreviewProps) {
  if (isLoading && !targetPreview) {
    return (
      <div className="rounded-2xl bg-white dark:bg-[#1a1624] border border-[#ece5ff] dark:border-[#2f2742] p-4 sm:p-5 animate-pulse space-y-3">
        <div className="h-4 w-48 rounded bg-[#ebe5ff] dark:bg-[#2b2438]" />
        <div className="h-20 rounded-xl bg-[#f4f1ff] dark:bg-[#231d32]" />
      </div>
    );
  }

  if (!targetPreview) return null;

  const course = targetPreview.selectedCourse;
  const explanation =
    targetPreview.selectionExplanation || course?.selectionReason || null;
  const courseHref = course
    ? getSafeEnrolledCourseUrl(course.ctaUrl, course.slug) || '/my-courses'
    : '/my-courses';
  const clampedProgress = course
    ? Math.min(100, Math.max(0, Math.round(course.progress ?? 0)))
    : 0;
  const hasValidImage = Boolean(
    course?.image &&
      course.image.trim() &&
      course.image !== 'null' &&
      course.image !== 'undefined'
  );

  return (
    <div className="rounded-2xl bg-white dark:bg-[#1a1624] border border-[#ece5ff] dark:border-[#2f2742] p-4 sm:p-5 space-y-3">
      <div className="flex items-center justify-between gap-2">
        <div className="flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-[#4F46E5] dark:text-[#a5b4fc]" />
          <h4 className="text-xs sm:text-sm font-bold text-[#1c192c] dark:text-[#f4eeff]">
            Khóa học mục tiêu tiếp theo
          </h4>
        </div>
        {targetPreview.hasEligibleCourse && (
          <span className="text-[11px] font-semibold text-[#635a72] dark:text-[#a9a0b2] tabular-nums">
            {targetPreview.eligibleCourseCount} khóa đủ điều kiện
          </span>
        )}
      </div>

      {targetPreview.hasEligibleCourse && course ? (
        <div className="rounded-xl bg-[#f8f6ff] dark:bg-[#231d32] border border-[#e7e0ff] dark:border-[#342b49] p-3.5 space-y-3">
          <div className="flex flex-col sm:flex-row sm:items-center gap-3.5">
            {/* Course Thumbnail */}
            <div className="w-full sm:w-28 h-20 sm:h-16 rounded-lg overflow-hidden bg-indigo-100/70 dark:bg-[#2c2440] shrink-0 flex items-center justify-center border border-[#e6dffa] dark:border-[#3a3150]">
              {hasValidImage ? (
                /* eslint-disable-next-line @next/next/no-img-element */
                <img
                  src={course.image}
                  alt={course.title}
                  className="w-full h-full object-cover"
                />
              ) : (
                <BookOpen className="w-6 h-6 text-[#4F46E5] dark:text-[#a5b4fc]" />
              )}
            </div>

            {/* Course Details */}
            <div className="flex-1 min-w-0 space-y-1.5">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-950/70 text-[#4F46E5] dark:text-[#a5b4fc] text-[10px] font-bold">
                  {getSelectionTierLabel(course.selectionTier, clampedProgress)}
                </span>
                {targetPreview.projectedTriggerType && (
                  <span className="px-2 py-0.5 rounded-full bg-white dark:bg-[#1d1926] border border-[#e6dffa] dark:border-[#3a3150] text-[#4b4452] dark:text-[#d1c7e0] text-[10px] font-semibold">
                    {getReminderTypeLabel(targetPreview.projectedTriggerType)}
                  </span>
                )}
              </div>

              <p className="text-xs sm:text-sm font-bold text-[#1c192c] dark:text-[#f4eeff] truncate">
                {course.title}
              </p>

              {/* Progress Bar */}
              <div className="flex items-center gap-2">
                <div className="flex-1 h-1.5 rounded-full bg-indigo-100 dark:bg-[#312847] overflow-hidden">
                  <div
                    className="h-full rounded-full bg-[#4F46E5] transition-all duration-300"
                    style={{ width: `${clampedProgress}%` }}
                  />
                </div>
                <span className="text-[11px] font-bold text-[#4F46E5] dark:text-[#a5b4fc] tabular-nums shrink-0">
                  {clampedProgress}%
                </span>
              </div>
            </div>

            <Link
              href={courseHref}
              onClick={onNavigate}
              className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-bold transition-colors shrink-0"
            >
              <span>Vào học ngay</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          </div>

          {explanation && (
            <p className="text-[11px] text-[#635a72] dark:text-[#b4a9c7] leading-relaxed border-t border-[#eae3ff] dark:border-[#342b49] pt-2">
              {explanation}
            </p>
          )}

          {targetPreview.wouldSkipReason && (
            <p className="text-[11px] text-amber-700 dark:text-amber-300 font-semibold">
              Trạng thái hôm nay: {getSkipOrFailureReasonLabel(targetPreview.wouldSkipReason)}
            </p>
          )}
        </div>
      ) : (
        <div className="rounded-xl bg-amber-50/70 dark:bg-amber-950/25 border border-amber-200/80 dark:border-amber-800/50 p-4 space-y-3">
          <div className="flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-200">
            <Info className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <p className="font-bold">Chưa có khóa học đã ghi danh nào đang học dở</p>
              <p className="text-[11px] leading-relaxed opacity-90">
                Nhắc nhở học tập V2 chỉ chọn các khóa học bạn đã ghi danh và chưa hoàn thành (tiến độ dưới 100%, chưa cấp chứng chỉ). Hệ thống sẽ tự bỏ qua cho đến khi bạn ghi danh khóa học mới.
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2 pl-6">
            <Link
              href="/courses"
              onClick={onNavigate}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-bold transition-colors"
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Khám phá khóa học</span>
            </Link>
            <Link
              href="/my-courses"
              onClick={onNavigate}
              className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-white dark:bg-[#1d1926] border border-amber-300/70 dark:border-amber-800/60 text-xs font-semibold text-[#1c192c] dark:text-[#f4eeff] hover:bg-amber-50 dark:hover:bg-[#262035] transition-colors"
            >
              <span>Xem Khóa học của tôi</span>
            </Link>
          </div>
        </div>
      )}
    </div>
  );
}
