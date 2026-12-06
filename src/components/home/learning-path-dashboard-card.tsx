'use client';

import React from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  ArrowRight,
  Compass,
  PlayCircle,
  RefreshCw,
  Sparkles,
} from 'lucide-react';
import { useLearningPath } from '@/hooks/use-learning-path';
import { getLearningLevelLabel, SavedLearningPath } from '@/types/learning-path';

interface LearningPathDashboardCardProps {
  /** Optional override for SSR/unit testing. */
  overrideState?: {
    isAuthenticated: boolean;
    isLoading: boolean;
    activePath: SavedLearningPath | null;
    error: string | null;
  };
}

/**
 * Compact, non-intrusive Learning Path summary banner for Home Dashboard (`/`).
 * Only fires GET /api/learning-paths/me when authenticated; renders null for guests.
 */
export function LearningPathDashboardCard({
  overrideState,
}: LearningPathDashboardCardProps) {
  const hook = useLearningPath();

  const isAuthenticated = overrideState ? overrideState.isAuthenticated : hook.isAuthenticated;
  const isLoading = overrideState ? overrideState.isLoading : hook.isLoading;
  const activePath = overrideState ? overrideState.activePath : hook.activePath;
  const error = overrideState ? overrideState.error : hook.error;

  // Never render or fire protected calls for unauthenticated visitors
  if (!isAuthenticated) return null;

  if (isLoading) {
    return (
      <div className="rounded-2xl bg-white dark:bg-[#1d1926] border border-[#f1ebff] dark:border-[#2f2742] p-5 shadow-xs animate-pulse flex items-center justify-between gap-4">
        <div className="space-y-2 flex-1">
          <div className="h-4 w-44 rounded bg-[#ebe5ff] dark:bg-[#2b2438]" />
          <div className="h-3 w-72 rounded bg-[#f7f1ff] dark:bg-[#221d2d]" />
        </div>
        <div className="h-9 w-36 rounded-xl bg-[#ebe5ff] dark:bg-[#2b2438]" />
      </div>
    );
  }

  if (error) {
    return (
      <div className="rounded-2xl bg-white dark:bg-[#1d1926] border border-[#f1ebff] dark:border-[#2f2742] p-4 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-2.5 text-xs text-[#635a72] dark:text-[#a9a0b2]">
          <AlertTriangle className="w-4 h-4 text-amber-500 shrink-0" />
          <span>{error}</span>
        </div>
        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={() => void hook.refetch()}
            className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#f7f1ff] dark:bg-[#2b2438] text-[#4F46E5] dark:text-[#a5b4fc] text-xs font-semibold cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Thử lại</span>
          </button>
          <Link
            href="/roadmap"
            className="px-3 py-1.5 rounded-lg bg-[#4F46E5] text-white text-xs font-bold"
          >
            Mở Lộ trình
          </Link>
        </div>
      </div>
    );
  }

  // Authenticated with NO saved path yet -> Clean Indigo/Electric Blue invitation banner
  if (!activePath) {
    return (
      <section
        aria-label="Tạo lộ trình học AI"
        className="rounded-2xl bg-gradient-to-r from-indigo-50 via-white to-sky-50 dark:from-[#211b36] dark:via-[#1d1926] dark:to-[#172033] border border-indigo-200/80 dark:border-indigo-900/50 p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div className="flex items-start gap-3.5">
          <div className="w-11 h-11 rounded-2xl bg-[#4F46E5] text-white flex items-center justify-center shrink-0 shadow-xs">
            <Sparkles className="w-5 h-5" />
          </div>
          <div>
            <h2 className="text-sm sm:text-base font-bold text-[#1c192c] dark:text-[#f4eeff]">
              Tạo lộ trình học cá nhân hóa với AI
            </h2>
            <p className="text-xs text-[#635a72] dark:text-[#b4a9c7] mt-0.5 max-w-xl">
              Thiết lập mục tiêu nghề nghiệp, trình độ và số giờ học mỗi tuần để AI sắp xếp chuỗi khóa học bài bản dành riêng cho bạn.
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2 shrink-0">
          <Link
            href="/roadmap"
            className="inline-flex items-center justify-center gap-1.5 px-4 py-2.5 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-bold shadow-xs transition-colors shrink-0"
          >
            <span>Khởi tạo lộ trình ngay</span>
            <ArrowRight className="w-4 h-4" />
          </Link>
        </div>
      </section>
    );
  }

  // Authenticated WITH active saved path -> Compact progress & quick-resume card
  const roundedProgress = Math.min(
    100,
    Math.max(0, Math.round(activePath.overallProgressPercent ?? 0))
  );
  const focusStep =
    activePath.steps.find((s) => s.stepStatus === 'IN_PROGRESS') ||
    activePath.steps.find((s) => s.stepStatus === 'UP_NEXT') ||
    null;
  const focusSlug = focusStep?.course?.slug || focusStep?.course?.id || focusStep?.course_id;

  return (
    <section
      aria-label="Lộ trình học tập hiện tại"
      className="rounded-2xl bg-white dark:bg-[#1d1926] border border-indigo-200/80 dark:border-indigo-900/50 p-5 shadow-xs space-y-4"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-start gap-3 min-w-0">
          <div className="w-10 h-10 rounded-xl bg-indigo-100 dark:bg-indigo-950/60 text-[#4F46E5] dark:text-[#a5b4fc] flex items-center justify-center shrink-0">
            <Compass className="w-5 h-5" />
          </div>
          <div className="min-w-0">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wider text-[#4F46E5] dark:text-[#a5b4fc]">
                Lộ trình học AI của bạn
              </span>
              <span className="px-2 py-0.5 rounded-full bg-[#f7f1ff] dark:bg-[#2b2438] text-[#635a72] dark:text-[#cdc3d4] text-[10px] font-semibold">
                {getLearningLevelLabel(activePath.current_level)}
              </span>
            </div>
            <h2 className="text-sm sm:text-base font-bold text-[#1c192c] dark:text-[#f4eeff] truncate mt-0.5">
              {activePath.target_goal || 'Lộ trình học cá nhân hóa'}
            </h2>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <Link
            href="/roadmap"
            className="text-xs font-bold text-[#4F46E5] dark:text-[#a5b4fc] hover:underline inline-flex items-center gap-1 shrink-0"
          >
            <span>Xem toàn bộ lộ trình</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>
      </div>

      {/* Progress Bar & Stats */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between text-xs">
          <span className="text-[#635a72] dark:text-[#a9a0b2] tabular-nums">
            Hoàn thành{' '}
            <strong className="text-[#1c192c] dark:text-[#f4eeff]">
              {activePath.completedCoursesCount}/{activePath.total_courses} khóa
            </strong>{' '}
            • Còn {activePath.remainingHours} giờ (~{activePath.remainingWeeks} tuần)
          </span>
          <span className="font-extrabold text-[#4F46E5] dark:text-[#a5b4fc] tabular-nums">
            {roundedProgress}%
          </span>
        </div>
        <div className="w-full h-2 rounded-full bg-indigo-100 dark:bg-[#2b2438] overflow-hidden">
          <div
            className="h-full rounded-full bg-[#4F46E5] transition-all duration-500"
            style={{ width: `${roundedProgress}%` }}
          />
        </div>
      </div>

      {/* Quick Resume Next / Current Step */}
      {focusStep && focusSlug && (
        <div className="rounded-xl bg-[#f8f7ff] dark:bg-[#231d32] border border-[#ebe7ff] dark:border-[#32294a] p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="min-w-0">
            <p className="text-[11px] font-bold text-[#4F46E5] dark:text-[#a5b4fc]">
              {focusStep.stepStatus === 'IN_PROGRESS'
                ? `🔄 Đang học Bước ${focusStep.step_order} (${Math.round(focusStep.currentProgress)}%)`
                : `🎯 Bước tiếp theo (Bước ${focusStep.step_order})`}
            </p>
            <p className="text-xs font-bold text-[#1c192c] dark:text-[#f4eeff] truncate mt-0.5">
              {focusStep.course.title}
            </p>
          </div>
          <Link
            href={`/courses/${focusSlug}`}
            className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-bold transition-colors shrink-0"
          >
            <PlayCircle className="w-3.5 h-3.5" />
            <span>
              {focusStep.stepStatus === 'IN_PROGRESS' ? 'Tiếp tục học' : 'Bắt đầu ngay'}
            </span>
          </Link>
        </div>
      )}
    </section>
  );
}
