'use client';

import React from 'react';
import Link from 'next/link';
import { DEFAULT_COURSE_FALLBACK_IMAGE } from '@/components/course/course-card';

export interface ContinueLearningCourseItem {
  id: string;
  slug: string;
  title: string;
  thumbnail: string;
  categoryName?: string;
  progressPercent: number;
  completedLessons: number;
  totalLessons: number;
  isCompleted: boolean;
  nextLessonTitle?: string;
  learnUrl: string;
}

interface HomeContinueLearningStripProps {
  isAuthenticated: boolean;
  isAuthLoading: boolean;
  isLoadingEnrollments: boolean;
  enrollmentsError: string | null;
  onRetryEnrollments?: () => void;
  items: ContinueLearningCourseItem[];
  totalEnrolledCount: number;
}

/**
 * Section 3: Continue Learning Strip (authenticated) / Onboarding Callout Strip (guest).
 * Strictly real enrollments from GET /api/enrollments/my + GET /api/progress/course/:id.
 * Zero mock courses or fake progress.
 */
export function HomeContinueLearningStrip({
  isAuthenticated,
  isAuthLoading,
  isLoadingEnrollments,
  enrollmentsError,
  onRetryEnrollments,
  items,
  totalEnrolledCount,
}: HomeContinueLearningStripProps) {
  // 1. Loading Skeleton (auth resolving or fetching real enrollments)
  if (isAuthLoading || (isAuthenticated && isLoadingEnrollments)) {
    return (
      <section
        aria-label="Đang tải tiến độ học tập"
        className="bg-white dark:bg-[#1d1926] border border-[#E2E8F0] dark:border-[#2f2742] rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 animate-pulse"
      >
        <div className="flex items-center gap-4 flex-1">
          <div className="w-12 h-12 rounded-xl bg-[#EEF2FF] dark:bg-[#282136] shrink-0" />
          <div className="flex flex-col gap-2 flex-1">
            <div className="h-3 w-36 rounded bg-[#F1F5F9] dark:bg-[#282136]" />
            <div className="h-4 w-64 max-w-full rounded bg-[#E2E8F0] dark:bg-[#342a47]" />
          </div>
        </div>
        <div className="h-10 w-36 rounded-lg bg-[#EEF2FF] dark:bg-[#282136]" />
      </section>
    );
  }

  // 2. Guest (Unauthenticated) -> Stitch Logged-Out Onboarding Callout Strip
  if (!isAuthenticated) {
    return (
      <section
        aria-label="Bắt đầu hành trình học tập"
        className="bg-white dark:bg-[#1d1926] border border-[#E2E8F0] dark:border-[#2f2742] rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-[0_1px_2px_rgba(15,23,42,0.02)]"
      >
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-[#EEF2FF] dark:bg-indigo-950/60 text-[#4F46E5] dark:text-[#a5b4fc] flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[24px]">rocket_launch</span>
          </div>
          <div className="flex flex-col gap-1">
            <h2 className="text-[16px] font-semibold text-[#0F172A] dark:text-[#f4eeff]">
              Bắt đầu hành trình lập trình ngay hôm nay
            </h2>
            <p className="text-[13px] text-[#475569] dark:text-[#b4a9c7]">
              Tạo tài khoản miễn phí để lưu tiến độ học tập, thực hành lập trình trực tiếp và nhận chứng chỉ hoàn thành.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 shrink-0">
          <Link
            href="/login"
            className="inline-flex items-center justify-center px-4 py-2.5 rounded-lg border border-[#E2E8F0] dark:border-[#352e43] bg-white dark:bg-[#221d2d] hover:bg-[#F8FAFC] dark:hover:bg-[#2b2438] text-[#0F172A] dark:text-[#f4eeff] text-[13px] font-semibold transition-colors"
          >
            Đăng nhập
          </Link>
          <Link
            href="/register"
            className="inline-flex items-center justify-center gap-1.5 px-5 py-2.5 rounded-lg bg-[#4F46E5] hover:bg-[#4338CA] text-white text-[13px] font-semibold shadow-xs transition-colors"
          >
            <span>Tạo tài khoản miễn phí</span>
            <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
          </Link>
        </div>
      </section>
    );
  }

  // 3. Local Error State (Non-blocking)
  if (enrollmentsError) {
    return (
      <section
        aria-label="Tiếp tục học"
        className="bg-white dark:bg-[#1d1926] border border-[#E2E8F0] dark:border-[#2f2742] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4 shadow-2xs"
      >
        <div className="flex items-center gap-3">
          <span className="material-symbols-outlined text-amber-500 text-[22px]">info</span>
          <div>
            <p className="text-sm font-semibold text-[#0F172A] dark:text-[#f4eeff]">
              Chưa tải được danh sách khóa học đang học
            </p>
            <p className="text-xs text-[#475569] dark:text-[#b4a9c7]">{enrollmentsError}</p>
          </div>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          {onRetryEnrollments && (
            <button
              type="button"
              onClick={onRetryEnrollments}
              className="px-3.5 py-2 rounded-lg bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-semibold cursor-pointer transition-colors"
            >
              Thử lại
            </button>
          )}
          <Link
            href="/my-courses"
            className="px-3.5 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#352e43] text-xs font-semibold text-[#0F172A] dark:text-[#f4eeff]"
          >
            Khóa học của tôi
          </Link>
        </div>
      </section>
    );
  }

  // 4. Authenticated with 0 enrollments -> Clean Empty CTA Strip
  if (items.length === 0) {
    return (
      <section
        aria-label="Tiếp tục học"
        className="bg-white dark:bg-[#1d1926] border border-[#E2E8F0] dark:border-[#2f2742] rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-[0_1px_2px_rgba(15,23,42,0.02)]"
      >
        <div className="flex items-center gap-4">
          <div className="w-12 h-12 rounded-xl bg-[#EEF2FF] dark:bg-indigo-950/60 text-[#4F46E5] dark:text-[#a5b4fc] flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[24px]">school</span>
          </div>
          <div className="flex flex-col gap-0.5">
            <h2 className="text-[15px] font-semibold text-[#0F172A] dark:text-[#f4eeff]">
              Bạn chưa ghi danh khóa học nào
            </h2>
            <p className="text-[13px] text-[#475569] dark:text-[#b4a9c7]">
              Chọn khóa học đầu tiên hoặc khởi tạo lộ trình AI để bắt đầu theo dõi tiến độ học tập.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2.5 shrink-0">
          <Link
            href="/roadmap"
            className="px-4 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#352e43] text-[#0F172A] dark:text-[#f4eeff] hover:bg-[#F8FAFC] dark:hover:bg-[#251f33] text-xs font-semibold transition-colors"
          >
            Tạo lộ trình AI
          </Link>
          <Link
            href="/courses"
            className="px-4 py-2 rounded-lg bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-semibold transition-colors shadow-xs"
          >
            Khám phá khóa học
          </Link>
        </div>
      </section>
    );
  }

  // 5. Authenticated with real enrollments -> Stitch Active Track Strip + Optional Secondary Cards
  const primary = items[0];
  const secondaryItems = items.slice(1, 3);

  return (
    <section aria-label="Tiếp tục học" className="flex flex-col gap-3.5">
      {/* Primary Active Course Horizontal Strip */}
      <div className="bg-white dark:bg-[#1d1926] border border-[#E2E8F0] dark:border-[#2f2742] rounded-xl p-5 flex flex-col md:flex-row md:items-center justify-between gap-4 shadow-[0_1px_2px_rgba(15,23,42,0.02)]">
        <div className="flex items-center gap-4 min-w-0">
          <div className="w-12 h-12 rounded-xl bg-[#EEF2FF] dark:bg-indigo-950/60 text-[#4F46E5] dark:text-[#a5b4fc] flex items-center justify-center shrink-0">
            <span className="material-symbols-outlined text-[24px]">play_lesson</span>
          </div>
          <div className="flex flex-col gap-0.5 min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#4F46E5] dark:text-[#a5b4fc]">
                {primary.isCompleted ? 'Đã hoàn thành gần đây' : 'Đang học gần đây'}
              </span>
              {primary.categoryName && (
                <>
                  <span className="text-[#CBD5E1] dark:text-[#4b4452]">•</span>
                  <span className="text-[12px] text-[#475569] dark:text-[#b4a9c7] truncate">
                    {primary.categoryName}
                  </span>
                </>
              )}
            </div>
            <Link href={primary.learnUrl}>
              <h2 className="text-[16px] font-semibold text-[#0F172A] dark:text-[#f4eeff] hover:text-[#4F46E5] dark:hover:text-[#a5b4fc] transition-colors truncate">
                {primary.title}
              </h2>
            </Link>
            {primary.nextLessonTitle && !primary.isCompleted && (
              <p className="text-[12px] text-[#64748B] dark:text-[#a9a0b2] truncate">
                Bài tiếp theo: {primary.nextLessonTitle}
              </p>
            )}
          </div>
        </div>

        <div className="flex flex-col sm:flex-row sm:items-center gap-4 md:gap-5 shrink-0">
          <div className="flex flex-col gap-1.5 min-w-[180px]">
            <div className="flex items-center justify-between text-[12px]">
              <span className="text-[#475569] dark:text-[#b4a9c7] tabular-nums">
                {primary.totalLessons > 0
                  ? `Tiến độ: ${primary.completedLessons}/${primary.totalLessons} bài`
                  : 'Tiến độ học'}
              </span>
              <span className="font-semibold text-[#4F46E5] dark:text-[#a5b4fc] tabular-nums">
                {primary.progressPercent}%
              </span>
            </div>
            <div className="w-full h-2 rounded-full bg-[#F1F5F9] dark:bg-[#282136] overflow-hidden">
              <div
                className={`h-full rounded-full transition-all duration-500 ${
                  primary.isCompleted ? 'bg-emerald-600' : 'bg-[#4F46E5]'
                }`}
                style={{ width: `${primary.progressPercent}%` }}
              />
            </div>
          </div>

          <Link
            href={primary.learnUrl}
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-lg bg-[#4F46E5] hover:bg-[#4338CA] text-white text-[13px] font-semibold transition-colors shrink-0 shadow-xs"
          >
            <span className="material-symbols-outlined text-[18px]">
              {primary.isCompleted ? 'replay' : 'play_arrow'}
            </span>
            <span>{primary.isCompleted ? 'Xem lại' : 'Tiếp tục học'}</span>
          </Link>
        </div>
      </div>

      {/* Additional Enrolled Courses Compact Strip (when learner has >1 real course) */}
      {secondaryItems.length > 0 && (
        <div className="flex flex-col gap-2">
          <div className="flex items-center justify-between px-0.5">
            <span className="text-xs font-semibold text-[#64748B] dark:text-[#a9a0b2]">
              Khóa học khác của bạn ({totalEnrolledCount} khóa)
            </span>
            <Link
              href="/my-courses"
              className="text-xs font-semibold text-[#4F46E5] dark:text-[#a5b4fc] hover:underline inline-flex items-center gap-0.5"
            >
              <span>Xem tất cả</span>
              <span className="material-symbols-outlined text-[15px]">chevron_right</span>
            </Link>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3.5">
            {secondaryItems.map((course) => (
              <Link
                key={course.id}
                href={course.learnUrl}
                className="group bg-white dark:bg-[#1d1926] border border-[#E2E8F0] dark:border-[#2f2742] hover:border-[#4F46E5]/50 rounded-xl p-3.5 flex items-center gap-3.5 transition-all hover:shadow-xs"
              >
                <div className="w-20 h-14 rounded-lg overflow-hidden bg-[#F1F5F9] dark:bg-[#221d2d] shrink-0">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    src={course.thumbnail}
                    alt={course.title}
                    onError={(e) => {
                      const img = e.currentTarget;
                      if (img.src !== DEFAULT_COURSE_FALLBACK_IMAGE) {
                        img.src = DEFAULT_COURSE_FALLBACK_IMAGE;
                      }
                    }}
                    className="w-full h-full object-cover group-hover:scale-105 transition-transform duration-300"
                  />
                </div>
                <div className="flex-1 min-w-0 flex flex-col gap-1.5">
                  <h3 className="text-[13px] font-semibold text-[#0F172A] dark:text-[#f4eeff] group-hover:text-[#4F46E5] dark:group-hover:text-[#a5b4fc] truncate transition-colors">
                    {course.title}
                  </h3>
                  <div className="flex items-center gap-2">
                    <div className="flex-1 h-1.5 rounded-full bg-[#F1F5F9] dark:bg-[#282136] overflow-hidden">
                      <div
                        className={`h-full rounded-full ${
                          course.isCompleted ? 'bg-emerald-600' : 'bg-[#4F46E5]'
                        }`}
                        style={{ width: `${course.progressPercent}%` }}
                      />
                    </div>
                    <span className="text-[11px] font-semibold text-[#4F46E5] dark:text-[#a5b4fc] tabular-nums shrink-0">
                      {course.progressPercent}%
                    </span>
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
