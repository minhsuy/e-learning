'use client';

import React from 'react';
import Link from 'next/link';
import {
  CheckCircle2,
  Clock,
  PlayCircle,
  Sparkles,
  Target,
  User,
  ArrowRight,
  Compass,
} from 'lucide-react';
import { DEFAULT_COURSE_THUMBNAIL } from '@/types/course';
import {
  formatPathPriceVnd,
  getLearningLevelLabel,
  HydratedLearningPathStep,
} from '@/types/learning-path';

interface RoadmapStepCardProps {
  step: HydratedLearningPathStep;
  isPreview?: boolean;
}

export function RoadmapStepCard({ step, isPreview = false }: RoadmapStepCardProps) {
  const course = step.course;
  const slug = course?.slug || course?.id || course?._id || step.course_id;
  const thumbnail =
    course?.image &&
    course.image.trim().length > 0 &&
    course.image !== 'null' &&
    course.image !== 'undefined'
      ? course.image
      : DEFAULT_COURSE_THUMBNAIL;

  const isCompleted = step.stepStatus === 'COMPLETED';
  const isInProgress = step.stepStatus === 'IN_PROGRESS';
  const isUpNext = step.stepStatus === 'UP_NEXT';
  const clampedProgress = Math.min(100, Math.max(0, Math.round(step.currentProgress ?? 0)));

  const cardSurfaceClass = isUpNext
    ? 'bg-white dark:bg-[#1d1926] border-[#4F46E5] dark:border-[#818cf8] ring-2 ring-[#4F46E5]/15 dark:ring-[#818cf8]/20 shadow-md'
    : isInProgress
    ? 'bg-white dark:bg-[#1d1926] border-sky-400 dark:border-sky-600 shadow-sm'
    : isCompleted
    ? 'bg-white dark:bg-[#1d1926] border-emerald-200 dark:border-emerald-900/50 shadow-2xs'
    : 'bg-white dark:bg-[#1d1926] border-[#f1ebff] dark:border-[#2f2742] shadow-2xs';

  return (
    <article
      className={`rounded-2xl border p-4 flex flex-col justify-between gap-3.5 transition-all hover:shadow-md ${cardSurfaceClass}`}
    >
      <div className="flex flex-col gap-3">
        {/* Top Row: Step Order + Live Status Badge */}
        <div className="flex items-center justify-between gap-2 flex-wrap">
          <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#f1ebff] dark:bg-[#2b2438] text-[#4F46E5] dark:text-[#a5b4fc] text-[11px] font-bold">
            Bước {step.step_order}
          </span>

          {isCompleted ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/60 text-[11px] font-bold">
              <span>✅ Đã hoàn thành</span>
            </span>
          ) : isInProgress ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-sky-100 dark:bg-sky-950/60 text-sky-800 dark:text-sky-300 border border-sky-200 dark:border-sky-800/60 text-[11px] font-bold tabular-nums">
              <span>🔄 Đang học ({clampedProgress}%)</span>
            </span>
          ) : isUpNext ? (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-950/70 text-[#4F46E5] dark:text-[#a5b4fc] border border-indigo-200 dark:border-indigo-800/60 text-[11px] font-bold">
              <span>🎯 Bước tiếp theo</span>
            </span>
          ) : (
            <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700 text-[11px] font-semibold">
              <span>Chặng tiếp theo</span>
            </span>
          )}
        </div>

        {/* Course Thumbnail & Core Metadata */}
        <div className="flex gap-3">
          <Link
            href={`/courses/${slug}`}
            className="relative w-24 h-16 sm:w-28 sm:h-20 rounded-xl overflow-hidden bg-[#f7f1ff] dark:bg-[#16131e] shrink-0 block"
          >
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img
              src={thumbnail}
              alt={course?.title || 'Khóa học'}
              onError={(e) => {
                (e.target as HTMLImageElement).src = DEFAULT_COURSE_THUMBNAIL;
              }}
              className="w-full h-full object-cover"
            />
          </Link>

          <div className="min-w-0 flex-1 flex flex-col gap-1">
            <div className="flex items-center gap-1.5 flex-wrap">
              {course?.category?.name && (
                <span className="text-[10px] font-bold uppercase tracking-wide text-[#7240b8] dark:text-[#a87ffb] truncate max-w-[150px]">
                  {course.category.name}
                </span>
              )}
              {course?.level && (
                <span className="text-[10px] font-semibold px-1.5 py-0.5 rounded bg-[#f7f1ff] dark:bg-[#2b2438] text-[#4b4452] dark:text-[#cdc3d4]">
                  {getLearningLevelLabel(course.level)}
                </span>
              )}
            </div>

            <Link href={`/courses/${slug}`}>
              <h4 className="text-xs sm:text-sm font-bold text-[#1c192c] dark:text-[#f4eeff] hover:text-[#4F46E5] dark:hover:text-[#a5b4fc] transition-colors line-clamp-2 leading-snug">
                {course?.title || 'Khóa học đề xuất'}
              </h4>
            </Link>

            <div className="flex flex-wrap items-center gap-x-2.5 gap-y-0.5 text-[11px] text-[#635a72] dark:text-[#a9a0b2]">
              {course?.author?.username && (
                <span className="inline-flex items-center gap-1">
                  <User className="w-3 h-3 opacity-75" />
                  <span className="truncate max-w-[120px]">{course.author.username}</span>
                </span>
              )}
              <span className="inline-flex items-center gap-1 tabular-nums">
                <Clock className="w-3 h-3 opacity-75" />
                <span>
                  {isCompleted
                    ? `${step.estimated_hours} giờ`
                    : `${step.remainingEstimatedHours} giờ còn lại`}
                </span>
              </span>
              <span className="font-bold text-[#4F46E5] dark:text-[#a5b4fc] tabular-nums">
                {formatPathPriceVnd(course?.price)}
              </span>
            </div>
          </div>
        </div>

        {/* Live Progress Bar for IN_PROGRESS steps */}
        {isInProgress && (
          <div className="space-y-1">
            <div className="flex items-center justify-between text-[11px]">
              <span className="text-[#635a72] dark:text-[#a9a0b2] font-medium">
                Tiến độ hoàn thành
              </span>
              <span className="font-bold text-sky-600 dark:text-sky-400 tabular-nums">
                {clampedProgress}%
              </span>
            </div>
            <div className="w-full h-1.5 rounded-full bg-sky-100 dark:bg-sky-950/60 overflow-hidden">
              <div
                className="h-full rounded-full bg-sky-500 transition-all duration-300"
                style={{ width: `${clampedProgress}%` }}
              />
            </div>
          </div>
        )}

        {/* Vietnamese AI Pedagogical Explanation */}
        {step.explanation && (
          <div className="rounded-xl bg-[#f8f7ff] dark:bg-[#231d32] border border-[#ebe7ff] dark:border-[#32294a] p-2.5 flex items-start gap-2 text-[11px] text-[#4b4452] dark:text-[#cdc3d4] leading-relaxed">
            <Sparkles className="w-3.5 h-3.5 text-[#4F46E5] dark:text-[#a5b4fc] shrink-0 mt-0.5" />
            <p>{step.explanation}</p>
          </div>
        )}
      </div>

      {/* Footer CTA */}
      {!isPreview && (
        <div className="pt-2.5 border-t border-[#f7f1ff] dark:border-[#2b2438]">
          {isCompleted ? (
            <Link
              href={`/courses/${slug}`}
              className="w-full py-2 px-3 rounded-xl bg-emerald-50 dark:bg-emerald-950/40 hover:bg-emerald-100 dark:hover:bg-emerald-950/70 text-emerald-700 dark:text-emerald-300 text-xs font-bold transition-colors flex items-center justify-center gap-1.5"
            >
              <CheckCircle2 className="w-3.5 h-3.5" />
              <span>Ôn tập khóa học</span>
            </Link>
          ) : isInProgress ? (
            <Link
              href={`/courses/${slug}`}
              className="w-full py-2 px-3 rounded-xl bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold transition-colors flex items-center justify-center gap-1.5 shadow-2xs"
            >
              <PlayCircle className="w-3.5 h-3.5" />
              <span>Tiếp tục học</span>
            </Link>
          ) : isUpNext ? (
            <Link
              href={`/courses/${slug}`}
              className="w-full py-2 px-3 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-bold transition-colors flex items-center justify-center gap-1.5 shadow-xs"
            >
              <Target className="w-3.5 h-3.5" />
              <span>Bắt đầu học ngay</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </Link>
          ) : (
            <Link
              href={`/courses/${slug}`}
              className="w-full py-2 px-3 rounded-xl bg-[#f7f1ff] dark:bg-[#2b2438] hover:bg-[#ebe5ff] dark:hover:bg-[#352c4a] text-[#4F46E5] dark:text-[#a5b4fc] text-xs font-semibold transition-colors flex items-center justify-center gap-1.5"
            >
              <Compass className="w-3.5 h-3.5" />
              <span>Xem khóa học</span>
            </Link>
          )}
        </div>
      )}
    </article>
  );
}
