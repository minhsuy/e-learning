'use client';

import React, { useMemo, useState } from 'react';
import Link from 'next/link';
import {
  AlertTriangle,
  Check,
  Loader2,
  Play,
  Sparkles,
  Trash2,
  X,
} from 'lucide-react';
import {
  formatPathPriceVnd,
  getLearningLevelLabel,
  HydratedLearningPathStep,
  SavedLearningPath,
} from '@/types/learning-path';
import { RoadmapStepCard } from './roadmap-step-card';

interface StageGroup {
  stageIndex: number;
  stageLabel: string;
  steps: HydratedLearningPathStep[];
  completedCount: number;
  progressPercent: number;
  estimatedHours: number;
  estimatedWeeks: number;
  status: 'completed' | 'active' | 'upcoming';
}

interface RoadmapActiveTimelineProps {
  path: SavedLearningPath;
  isDeleting: boolean;
  onCreateNew: () => void;
  onDelete: (pathId: string) => Promise<boolean>;
}

export function RoadmapActiveTimeline({
  path,
  isDeleting,
  onCreateNew,
  onDelete,
}: RoadmapActiveTimelineProps) {
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  const stageGroups = useMemo<StageGroup[]>(() => {
    const map = new Map<number, { label: string; steps: HydratedLearningPathStep[] }>();
    const sortedSteps = [...(path.steps || [])].sort((a, b) => a.step_order - b.step_order);

    for (const step of sortedSteps) {
      const idx = step.stage_index || 1;
      const existing = map.get(idx);
      if (existing) {
        existing.steps.push(step);
      } else {
        map.set(idx, {
          label: step.stage_label || `Giai đoạn ${idx}`,
          steps: [step],
        });
      }
    }

    const milestoneMap = new Map(
      (path.milestones || []).map((m) => [m.stage_index, m])
    );

    return Array.from(map.entries())
      .sort(([a], [b]) => a - b)
      .map(([stageIndex, group]) => {
        const milestone = milestoneMap.get(stageIndex);
        const completedCount = group.steps.filter((s) => s.stepStatus === 'COMPLETED').length;
        const hasActive = group.steps.some(
          (s) => s.stepStatus === 'IN_PROGRESS' || s.stepStatus === 'UP_NEXT'
        );
        const progressPercent =
          group.steps.length > 0
            ? Math.round(
                group.steps.reduce(
                  (sum, s) => sum + (s.stepStatus === 'COMPLETED' ? 100 : s.currentProgress || 0),
                  0
                ) / group.steps.length
              )
            : 0;

        const status: StageGroup['status'] =
          completedCount === group.steps.length && group.steps.length > 0
            ? 'completed'
            : hasActive
            ? 'active'
            : 'upcoming';

        return {
          stageIndex,
          stageLabel: milestone?.stage_label || group.label,
          steps: group.steps,
          completedCount,
          progressPercent,
          estimatedHours:
            milestone?.estimated_hours ??
            group.steps.reduce((sum, s) => sum + (s.estimated_hours || 0), 0),
          estimatedWeeks:
            milestone?.estimated_weeks ??
            Math.max(
              0.5,
              Math.round(
                (group.steps.reduce((sum, s) => sum + (s.estimated_hours || 0), 0) /
                  Math.max(1, path.weekly_hours)) *
                  10
              ) / 10
            ),
          status,
        };
      });
  }, [path]);

  const inProgressCount = path.steps.filter((s) => s.stepStatus === 'IN_PROGRESS').length;
  const focusStep =
    path.steps.find((s) => s.stepStatus === 'IN_PROGRESS') ||
    path.steps.find((s) => s.stepStatus === 'UP_NEXT') ||
    path.steps[0] ||
    null;
  const focusSlug =
    focusStep?.course?.slug || focusStep?.course?.id || focusStep?.course_id || '';
  const roundedOverall = Math.min(100, Math.max(0, Math.round(path.overallProgressPercent ?? 0)));

  const handleConfirmDelete = async () => {
    const ok = await onDelete(path.id);
    if (ok) {
      setConfirmDeleteOpen(false);
    }
  };

  return (
    <div className="flex flex-col gap-8">
      {/* 1. STATS OVERVIEW CARDS (5 metrics matching existing /roadmap design) */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        {/* Overall Progress */}
        <div className="p-4 rounded-xl bg-white dark:bg-[#1d1926] border border-[#f1ebff] dark:border-[#2f2742] shadow-xs flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs text-[#635a72] dark:text-[#a9a0b2] font-medium">
              Tổng tiến độ
            </span>
            <span className="p-1.5 rounded-lg bg-[#ebe5ff] dark:bg-[#2b2438] text-[#4F46E5] dark:text-[#a5b4fc]">
              <span className="material-symbols-outlined text-[18px]">donut_large</span>
            </span>
          </div>
          <div className="flex items-baseline gap-1">
            <span className="text-2xl font-black text-[#4F46E5] dark:text-[#a5b4fc] tabular-nums">
              {roundedOverall}%
            </span>
          </div>
          <div className="w-full h-1.5 rounded-full bg-[#ebe5ff] dark:bg-[#2b2438] overflow-hidden mt-0.5">
            <div
              className="h-full rounded-full bg-[#4F46E5] transition-all duration-500"
              style={{ width: `${roundedOverall}%` }}
            />
          </div>
        </div>

        {/* Completed Courses */}
        <div className="p-4 rounded-xl bg-white dark:bg-[#1d1926] border border-[#f1ebff] dark:border-[#2f2742] shadow-xs flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs text-[#635a72] dark:text-[#a9a0b2] font-medium">
              Đã hoàn thành
            </span>
            <span className="p-1.5 rounded-lg bg-[#00855b]/15 text-[#00855b] dark:text-emerald-400">
              <span className="material-symbols-outlined text-[18px]">check_circle</span>
            </span>
          </div>
          <div className="flex items-baseline gap-1 tabular-nums">
            <span className="text-2xl font-black text-[#1c192c] dark:text-[#f4eeff]">
              {path.completedCoursesCount}
            </span>
            <span className="text-xs text-[#635a72] dark:text-[#a9a0b2]">
              / {path.total_courses} khóa
            </span>
          </div>
          <span className="text-[11px] text-[#00855b] dark:text-emerald-400 font-semibold">
            Đồng bộ tiến độ thực tế
          </span>
        </div>

        {/* In Progress */}
        <div className="p-4 rounded-xl bg-white dark:bg-[#1d1926] border border-[#f1ebff] dark:border-[#2f2742] shadow-xs flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs text-[#635a72] dark:text-[#a9a0b2] font-medium">
              Đang theo học
            </span>
            <span className="p-1.5 rounded-lg bg-sky-100 dark:bg-sky-950/50 text-sky-600 dark:text-sky-400">
              <span className="material-symbols-outlined text-[18px]">pending</span>
            </span>
          </div>
          <div className="flex items-baseline gap-1 tabular-nums">
            <span className="text-2xl font-black text-[#1c192c] dark:text-[#f4eeff]">
              {inProgressCount}
            </span>
            <span className="text-xs text-[#635a72] dark:text-[#a9a0b2]">khóa</span>
          </div>
          <span className="text-[11px] text-sky-600 dark:text-sky-400 font-semibold">
            Đang học tích cực
          </span>
        </div>

        {/* Remaining Study Time */}
        <div className="p-4 rounded-xl bg-white dark:bg-[#1d1926] border border-[#f1ebff] dark:border-[#2f2742] shadow-xs flex flex-col gap-2">
          <div className="flex items-center justify-between">
            <span className="text-xs text-[#635a72] dark:text-[#a9a0b2] font-medium">
              Thời lượng còn lại
            </span>
            <span className="p-1.5 rounded-lg bg-[#ebe5ff] dark:bg-[#2b2438] text-[#7240b8] dark:text-[#a87ffb]">
              <span className="material-symbols-outlined text-[18px]">timelapse</span>
            </span>
          </div>
          <div className="flex items-baseline gap-1 tabular-nums">
            <span className="text-2xl font-black text-[#1c192c] dark:text-[#f4eeff]">
              {path.remainingHours}
            </span>
            <span className="text-xs text-[#635a72] dark:text-[#a9a0b2]">giờ</span>
          </div>
          <span className="text-[11px] text-[#7240b8] dark:text-[#a87ffb] font-semibold tabular-nums">
            ~{path.remainingWeeks} tuần nữa
          </span>
        </div>

        {/* Weekly Pace */}
        <div className="p-4 rounded-xl bg-white dark:bg-[#1d1926] border border-[#f1ebff] dark:border-[#2f2742] shadow-xs flex flex-col gap-2 col-span-2 sm:col-span-1">
          <div className="flex items-center justify-between">
            <span className="text-xs text-[#635a72] dark:text-[#a9a0b2] font-medium">
              Nhịp độ mục tiêu
            </span>
            <span className="p-1.5 rounded-lg bg-amber-100 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300">
              <span className="material-symbols-outlined text-[18px]">schedule</span>
            </span>
          </div>
          <div className="flex items-baseline gap-1 tabular-nums">
            <span className="text-2xl font-black text-[#1c192c] dark:text-[#f4eeff]">
              {path.weekly_hours}
            </span>
            <span className="text-xs text-[#635a72] dark:text-[#a9a0b2]">giờ/tuần</span>
          </div>
          <span className="text-[11px] text-amber-700 dark:text-amber-300 font-semibold tabular-nums">
            Học phí ước tính: {formatPathPriceVnd(path.total_estimated_price)}
          </span>
        </div>
      </div>

      {/* 2. ACTIVE TRACK BANNER */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#4F46E5] via-[#6366F1] to-[#7240b8] p-6 md:p-8 text-white shadow-md">
        <div className="absolute -right-8 -bottom-8 w-60 h-60 rounded-full bg-white/10 blur-2xl pointer-events-none" />
        <div className="relative z-10 flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex flex-col gap-2.5 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="inline-flex items-center gap-1 px-3 py-1 rounded-full bg-white/20 backdrop-blur-md text-xs font-bold text-white">
                <Sparkles className="w-3.5 h-3.5" />
                Lộ trình học AI đang hoạt động
              </span>
              <span className="px-3 py-1 rounded-full bg-emerald-400/20 text-[#a7f3d0] text-xs font-bold">
                {getLearningLevelLabel(path.current_level)}
              </span>
              <span className="px-3 py-1 rounded-full bg-white/15 text-white text-xs font-semibold tabular-nums">
                {path.completedCoursesCount}/{path.total_courses} khóa • Còn {path.remainingHours} giờ (~{path.remainingWeeks} tuần)
              </span>
            </div>

            <h2 className="text-xl sm:text-2xl md:text-3xl font-extrabold tracking-tight text-white">
              {path.target_goal || 'Lộ trình học cá nhân hóa theo hồ sơ năng lực của bạn'}
            </h2>

            {(path.preferred_category_names.length > 0 || path.preferred_topics.length > 0) && (
              <div className="flex flex-wrap items-center gap-1.5 mt-0.5">
                {path.preferred_category_names.map((cat) => (
                  <span
                    key={cat}
                    className="px-2.5 py-0.5 rounded-md bg-white/15 text-white text-[11px] font-semibold"
                  >
                    {cat}
                  </span>
                ))}
                {path.preferred_topics.map((topic) => (
                  <span
                    key={topic}
                    className="px-2.5 py-0.5 rounded-md bg-black/15 text-indigo-100 text-[11px] font-medium"
                  >
                    #{topic}
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="shrink-0 flex flex-wrap items-center gap-2.5">
            {focusStep && focusSlug && (
              <Link
                href={`/courses/${focusSlug}`}
                className="px-5 py-3 rounded-xl bg-white text-[#4F46E5] font-bold text-xs md:text-sm hover:bg-indigo-50 transition-all inline-flex items-center gap-2 shadow-sm"
              >
                <Play className="w-4 h-4 fill-current" />
                <span>
                  {focusStep.stepStatus === 'IN_PROGRESS'
                    ? `Tiếp tục Bước ${focusStep.step_order}`
                    : `Bắt đầu Bước ${focusStep.step_order}`}
                </span>
              </Link>
            )}

            <button
              type="button"
              onClick={onCreateNew}
              className="px-4 py-3 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-bold transition-colors cursor-pointer"
            >
              Tạo lộ trình mới
            </button>

            <button
              type="button"
              onClick={() => setConfirmDeleteOpen(true)}
              aria-label="Xóa lộ trình hiện tại"
              className="p-3 rounded-xl bg-rose-500/20 hover:bg-rose-500/35 text-white border border-white/20 transition-colors cursor-pointer"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* 3. STAGE-GROUPED VERTICAL TIMELINE / STEPPER */}
      <div className="flex flex-col gap-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[#4F46E5] dark:text-[#a5b4fc] text-[24px]">
              timeline
            </span>
            <h2 className="text-lg md:text-xl font-bold text-[#1c192c] dark:text-[#f4eeff]">
              Hành trình {stageGroups.length} Giai đoạn ({path.total_courses} khóa học)
            </h2>
          </div>
          <span className="text-xs text-[#635a72] dark:text-[#a9a0b2]">
            Tiến độ từng khóa học được đồng bộ trực tiếp từ hồ sơ học tập của bạn
          </span>
        </div>

        <div className="relative pl-6 md:pl-10 space-y-8 before:absolute before:left-3 md:before:left-5 before:top-4 before:bottom-4 before:w-0.5 before:bg-[#e6dffa] dark:before:bg-[#2f2742]">
          {stageGroups.map((stage) => {
            const isCompleted = stage.status === 'completed';
            const isActive = stage.status === 'active';

            return (
              <div key={stage.stageIndex} className="relative group">
                {/* Timeline Node Badge */}
                <div
                  className={`absolute -left-6 md:-left-10 top-4 w-6 h-6 md:w-8 md:h-8 rounded-full flex items-center justify-center font-bold text-xs shadow-xs ${
                    isCompleted
                      ? 'bg-[#00855b] text-white ring-4 ring-[#00855b]/20'
                      : isActive
                      ? 'bg-[#4F46E5] text-white ring-4 ring-[#4F46E5]/20'
                      : 'bg-[#ebe5ff] dark:bg-[#2b2438] text-[#7c7483] dark:text-[#a9a0b2] ring-2 ring-white dark:ring-[#17141f]'
                  }`}
                >
                  {isCompleted ? (
                    <Check className="w-4 h-4" />
                  ) : (
                    <span>{stage.stageIndex}</span>
                  )}
                </div>

                {/* Stage Container */}
                <div
                  className={`rounded-2xl p-5 md:p-6 transition-all border ${
                    isActive
                      ? 'bg-white dark:bg-[#1d1926] border-[#4F46E5]/50 dark:border-[#818cf8]/50 shadow-sm'
                      : 'bg-white dark:bg-[#1d1926] border-[#f1ebff] dark:border-[#2f2742] shadow-2xs'
                  }`}
                >
                  {/* Stage Header */}
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#f7f1ff] dark:border-[#2b2438]">
                    <div className="flex flex-col gap-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span
                          className={`px-2.5 py-0.5 rounded-full text-[10px] font-bold uppercase tracking-wider ${
                            isCompleted
                              ? 'bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300'
                              : isActive
                              ? 'bg-indigo-100 dark:bg-indigo-950/60 text-[#4F46E5] dark:text-[#a5b4fc]'
                              : 'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300'
                          }`}
                        >
                          {isCompleted
                            ? 'Đã hoàn thành giai đoạn'
                            : isActive
                            ? 'Giai đoạn hiện tại'
                            : 'Giai đoạn kế tiếp'}
                        </span>
                        <span className="text-xs text-[#635a72] dark:text-[#a9a0b2] tabular-nums">
                          {stage.completedCount}/{stage.steps.length} khóa • {stage.estimatedHours} giờ (~{stage.estimatedWeeks} tuần)
                        </span>
                      </div>
                      <h3 className="text-base md:text-lg font-bold text-[#1c192c] dark:text-[#f4eeff]">
                        {stage.stageLabel}
                      </h3>
                    </div>

                    {/* Stage Progress Bar */}
                    <div className="flex sm:flex-col items-center sm:items-end justify-between gap-1.5 shrink-0">
                      <span className="text-xs font-bold text-[#4F46E5] dark:text-[#a5b4fc] tabular-nums">
                        {stage.progressPercent}% hoàn thành
                      </span>
                      <div className="w-28 h-2 rounded-full bg-[#ebe5ff] dark:bg-[#2b2438] overflow-hidden">
                        <div
                          className={`h-full rounded-full transition-all duration-300 ${
                            isCompleted ? 'bg-[#00855b]' : 'bg-[#4F46E5]'
                          }`}
                          style={{ width: `${stage.progressPercent}%` }}
                        />
                      </div>
                    </div>
                  </div>

                  {/* Step Cards Grid */}
                  <div className="grid grid-cols-1 lg:grid-cols-2 gap-4 pt-4">
                    {stage.steps.map((step) => (
                      <RoadmapStepCard
                        key={step.id || `${step.step_order}-${step.course_id}`}
                        step={step}
                      />
                    ))}
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Delete Confirmation Modal */}
      {confirmDeleteOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
          role="dialog"
          aria-modal="true"
          aria-label="Xác nhận xóa lộ trình học tập"
          onClick={() => !isDeleting && setConfirmDeleteOpen(false)}
        >
          <div
            className="w-full max-w-md rounded-2xl bg-white dark:bg-[#1d1926] border border-[#f1ebff] dark:border-[#352e43] p-6 shadow-2xl space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-3">
                <span className="w-10 h-10 rounded-xl bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0">
                  <AlertTriangle className="w-5 h-5" />
                </span>
                <div>
                  <h3 className="text-base font-bold text-[#1c192c] dark:text-[#f4eeff]">
                    Xóa lộ trình học tập này?
                  </h3>
                  <p className="text-xs text-[#635a72] dark:text-[#a9a0b2]">
                    Thao tác này không ảnh hưởng đến các khóa học bạn đã đăng ký.
                  </p>
                </div>
              </div>
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setConfirmDeleteOpen(false)}
                className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100 dark:hover:bg-slate-800 cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <p className="text-xs text-[#4b4452] dark:text-[#cdc3d4] leading-relaxed">
              Lộ trình <strong>{path.target_goal || 'cá nhân hóa'}</strong> sẽ bị xóa khỏi hồ sơ của bạn. Bạn luôn có thể dùng AI để tạo lại lộ trình mới bất cứ lúc nào.
            </p>

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => setConfirmDeleteOpen(false)}
                className="px-4 py-2 rounded-xl border border-[#e6dffa] dark:border-[#352e43] text-xs font-semibold text-[#4b4452] dark:text-[#cdc3d4] cursor-pointer"
              >
                Hủy bỏ
              </button>
              <button
                type="button"
                disabled={isDeleting}
                onClick={() => void handleConfirmDelete()}
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-60 text-white text-xs font-bold cursor-pointer"
              >
                {isDeleting ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Đang xóa...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-3.5 h-3.5" />
                    <span>Xác nhận xóa</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
