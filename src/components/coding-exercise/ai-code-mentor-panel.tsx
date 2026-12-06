'use client';

import React, { useState } from 'react';
import {
  AlertTriangle,
  Check,
  CheckCircle2,
  ChevronRight,
  Code2,
  Compass,
  FileCode2,
  Loader2,
  RotateCcw,
} from 'lucide-react';
import {
  CodingMentorFeedback,
  getSocraticErrorCategoryMeta,
  isAcceptedStatus,
  isMentorEligibleStatus,
  normalizeCodingMentorError,
} from '@/types/coding-exercise';
import { codingExerciseService } from '@/services/coding-exercise.service';
import { useGamification } from '@/contexts/gamification-context';
import { toast } from '@/lib/toast';

export interface AICodeMentorPanelProps {
  exerciseId: string;
  submissionId: string;
  submissionStatus: string;
  initialFeedback?: CodingMentorFeedback | null;
  isLoadingInitial?: boolean;
  onFeedbackLoaded?: (feedback: CodingMentorFeedback) => void;
}

/**
 * Editorial GitHub PR Review / Exercism Mentor Code Review Panel.
 * Supports Mode 1 (`SOCRATIC_DEBUG` with spoiler-guarded `nextStepHint`)
 * and Mode 2 (`CLEAN_CODE_REVIEW` with scorecard, PR review cards & Bonus XP sync).
 */
export function AICodeMentorPanel({
  exerciseId,
  submissionId,
  submissionStatus,
  initialFeedback = null,
  isLoadingInitial = false,
  onFeedbackLoaded,
}: AICodeMentorPanelProps) {
  const { refreshGamification } = useGamification();

  const [generatedFeedback, setGeneratedFeedback] = useState<CodingMentorFeedback | null>(null);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [checkedQuestions, setCheckedQuestions] = useState<Record<number, boolean>>({});
  const [isHintRevealed, setIsHintRevealed] = useState<boolean>(false);

  if (!submissionId || !isMentorEligibleStatus(submissionStatus)) {
    return null;
  }

  const feedback = generatedFeedback ?? initialFeedback;
  const accepted = isAcceptedStatus(submissionStatus);

  const handleRequestMentor = async () => {
    if (!exerciseId || !submissionId || isGenerating) return;
    setIsGenerating(true);
    setError(null);

    try {
      const res = await codingExerciseService.requestAiMentorFeedback(exerciseId, submissionId);
      if (res.success && res.data) {
        const result = res.data;
        setGeneratedFeedback(result);
        onFeedbackLoaded?.(result);

        if (
          result.mode === 'CLEAN_CODE_REVIEW' &&
          result.bonusXp.awarded > 0 &&
          !result.cached
        ) {
          toast.success(`Đã nhận +${result.bonusXp.awarded} XP Tối ưu Clean Code!`, {
            title: 'Đánh giá mã nguồn',
            duration: 5500,
          });
          void refreshGamification({ silent: true });
        }
      } else {
        setError('Không nhận được dữ liệu phân tích mã nguồn. Vui lòng thử lại.');
      }
    } catch (err: unknown) {
      setError(normalizeCodingMentorError(err));
    } finally {
      setIsGenerating(false);
    }
  };

  const toggleQuestionChecked = (index: number) => {
    setCheckedQuestions((prev) => ({
      ...prev,
      [index]: !prev[index],
    }));
  };

  const checkedCount = Object.values(checkedQuestions).filter(Boolean).length;

  return (
    <section
      aria-label="Phân tích và đánh giá mã nguồn"
      className="rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-4"
    >
      {/* 1. Editorial Header & Action Trigger */}
      <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-3">
        <div className="flex items-start gap-2.5 min-w-0">
          <div className="w-8 h-8 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-800/80 text-indigo-600 dark:text-indigo-400 flex items-center justify-center shrink-0 mt-0.5">
            {accepted ? <Code2 className="w-4 h-4" /> : <Compass className="w-4 h-4" />}
          </div>
          <div className="min-w-0">
            <h4 className="text-sm font-semibold text-slate-900 dark:text-slate-100 leading-snug">
              {accepted
                ? 'Đánh giá chất lượng code & Độ phức tạp'
                : 'Phân tích lỗi & Gợi ý hướng giải'}
            </h4>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5 leading-relaxed">
              {accepted
                ? 'Kiểm tra độ phức tạp thuật toán (Big-O), cấu trúc mã nguồn và nhận thưởng tối ưu.'
                : 'Xem phân tích nguyên nhân và các câu hỏi gợi mở từng bước mà không lộ đáp án mẫu.'}
            </p>
          </div>
        </div>

        {!feedback && !isLoadingInitial && (
          <button
            type="button"
            disabled={isGenerating}
            onClick={() => void handleRequestMentor()}
            className={`inline-flex items-center justify-center gap-2 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors shrink-0 disabled:opacity-60 cursor-pointer ${
              accepted
                ? 'bg-slate-900 hover:bg-slate-800 dark:bg-slate-100 dark:hover:bg-white text-white dark:text-slate-900'
                : 'bg-indigo-600 hover:bg-indigo-700 text-white'
            }`}
          >
            {isGenerating ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Đang phân tích mã nguồn...</span>
              </>
            ) : accepted ? (
              <>
                <span>Đánh giá bài làm</span>
                <span className="px-1.5 py-0.5 rounded bg-white/15 dark:bg-slate-900/15 text-[10px] font-medium">
                  +Bonus XP
                </span>
              </>
            ) : (
              <span>Xem gợi ý hướng giải</span>
            )}
          </button>
        )}
      </div>

      {/* 2. Loading Skeleton */}
      {(isGenerating || isLoadingInitial) && !feedback && (
        <div className="space-y-2.5 animate-pulse pt-1">
          <div className="h-14 rounded-lg bg-slate-100 dark:bg-slate-800/80" />
          <div className="h-10 rounded-lg bg-slate-50 dark:bg-slate-800/50" />
          <div className="h-10 rounded-lg bg-slate-50 dark:bg-slate-800/50" />
        </div>
      )}

      {/* 3. Error State */}
      {error && (
        <div
          role="alert"
          className="rounded-lg border border-rose-200 dark:border-rose-900/60 bg-rose-50/70 dark:bg-rose-950/30 p-3 flex flex-col sm:flex-row sm:items-center justify-between gap-3"
        >
          <div className="flex items-start gap-2 text-xs text-rose-800 dark:text-rose-200">
            <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
            <p className="leading-relaxed">{error}</p>
          </div>
          <button
            type="button"
            disabled={isGenerating}
            onClick={() => void handleRequestMentor()}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md border border-rose-300 dark:border-rose-800 bg-white dark:bg-rose-950/50 hover:bg-rose-50 dark:hover:bg-rose-900/40 text-rose-700 dark:text-rose-200 text-xs font-semibold shrink-0 cursor-pointer transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Thử lại</span>
          </button>
        </div>
      )}

      {/* 4. MODE 1 — SOCRATIC DEBUG REVIEW */}
      {feedback && feedback.mode === 'SOCRATIC_DEBUG' && (
        <div className="space-y-4">
          {/* Root-cause callout */}
          <div className="border-l-2 border-amber-500 bg-amber-50/40 dark:bg-amber-950/20 px-3.5 py-2.5 rounded-r-lg space-y-2">
            <div className="flex flex-wrap items-center gap-2">
              <span
                className={`inline-flex items-center px-2 py-0.5 rounded border text-[11px] font-medium ${
                  getSocraticErrorCategoryMeta(feedback.diagnosis.errorCategory).badgeClass
                }`}
              >
                {getSocraticErrorCategoryMeta(feedback.diagnosis.errorCategory).label}
              </span>

              {feedback.diagnosis.suspectedArea && (
                <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded bg-white dark:bg-slate-800 border border-slate-200 dark:border-slate-700 text-slate-700 dark:text-slate-200 font-mono text-xs">
                  <FileCode2 className="w-3 h-3 text-slate-500 shrink-0" />
                  <span>{feedback.diagnosis.suspectedArea.lineRange}</span>
                  {feedback.diagnosis.suspectedArea.construct && (
                    <span className="font-sans text-[11px] text-slate-500 dark:text-slate-400">
                      · {feedback.diagnosis.suspectedArea.construct}
                    </span>
                  )}
                </span>
              )}
            </div>

            <p className="text-xs sm:text-[13px] text-slate-800 dark:text-slate-200 leading-relaxed">
              {feedback.diagnosis.summary}
            </p>
          </div>

          {/* Inline monospace complexity comparison bar */}
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/40 px-3.5 py-2 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs text-slate-700 dark:text-slate-300">
            <span>
              <span className="font-sans font-medium text-slate-500 dark:text-slate-400 mr-1.5">
                Hiện tại:
              </span>
              <span className="text-amber-700 dark:text-amber-300 font-semibold">
                {feedback.complexity.currentTime}
              </span>
              <span className="mx-1.5 text-slate-400">·</span>
              <span>{feedback.complexity.currentSpace}</span>
            </span>
            <span className="text-slate-400" aria-hidden="true">
              →
            </span>
            <span>
              <span className="font-sans font-medium text-slate-500 dark:text-slate-400 mr-1.5">
                Mục tiêu:
              </span>
              <span className="text-indigo-600 dark:text-indigo-400 font-semibold">
                {feedback.complexity.targetTime}
              </span>
              <span className="mx-1.5 text-slate-400">·</span>
              <span className="text-emerald-700 dark:text-emerald-400">
                {feedback.complexity.targetSpace}
              </span>
            </span>
          </div>

          {/* Numbered engineering checklist (01, 02, 03) */}
          <div className="space-y-2">
            <div className="flex items-center justify-between gap-2">
              <h5 className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                Câu hỏi gợi mở tư duy
              </h5>
              <span className="text-[11px] text-slate-400 tabular-nums">
                {checkedCount}/{feedback.socraticQuestions.length} đã tự kiểm tra
              </span>
            </div>

            <div className="divide-y divide-slate-100 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden bg-white dark:bg-slate-900">
              {feedback.socraticQuestions.map((question, idx) => {
                const isChecked = Boolean(checkedQuestions[idx]);
                const stepNumber = String(idx + 1).padStart(2, '0');
                return (
                  <button
                    key={idx}
                    type="button"
                    role="checkbox"
                    aria-checked={isChecked}
                    onClick={() => toggleQuestionChecked(idx)}
                    className={`w-full text-left px-3.5 py-2.5 transition-colors flex items-start gap-3 cursor-pointer ${
                      isChecked
                        ? 'bg-slate-50/80 dark:bg-slate-800/40'
                        : 'hover:bg-slate-50/60 dark:hover:bg-slate-800/30'
                    }`}
                  >
                    <span
                      className={`mt-0.5 w-4 h-4 rounded flex items-center justify-center shrink-0 border transition-colors ${
                        isChecked
                          ? 'bg-emerald-600 border-emerald-600 text-white'
                          : 'bg-white dark:bg-slate-900 border-slate-300 dark:border-slate-600 text-transparent'
                      }`}
                    >
                      <Check className="w-3 h-3" />
                    </span>
                    <span className="font-mono text-[11px] font-semibold text-slate-400 dark:text-slate-500 mt-0.5 shrink-0 tabular-nums">
                      {stepNumber}
                    </span>
                    <span
                      className={`text-xs leading-relaxed ${
                        isChecked
                          ? 'text-slate-400 dark:text-slate-500 line-through'
                          : 'text-slate-700 dark:text-slate-200'
                      }`}
                    >
                      {question}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>

          {/* Spoiler-guarded next-step hint (collapsed by default) */}
          {feedback.nextStepHint && (
            <div className="space-y-2">
              <button
                type="button"
                aria-expanded={isHintRevealed}
                onClick={() => setIsHintRevealed((prev) => !prev)}
                className="inline-flex items-center gap-1.5 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:text-indigo-700 dark:hover:text-indigo-300 transition-colors cursor-pointer"
              >
                <ChevronRight
                  className={`w-3.5 h-3.5 transition-transform ${
                    isHintRevealed ? 'rotate-90' : ''
                  }`}
                />
                <span>Xem gợi ý bước tiếp theo</span>
              </button>

              {isHintRevealed && (
                <div className="border-l-2 border-indigo-600 bg-slate-50 dark:bg-slate-800/60 px-3.5 py-2.5 rounded-r-lg text-xs text-slate-700 dark:text-slate-200 leading-relaxed">
                  {feedback.nextStepHint}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* 5. MODE 2 — CLEAN CODE PR REVIEW SCORECARD */}
      {feedback && feedback.mode === 'CLEAN_CODE_REVIEW' && (
        <div className="space-y-4">
          {/* Compact Horizontal Scorecard Strip */}
          <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/40 p-3.5 space-y-2.5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              {/* Score & thin progress bar */}
              <div className="flex items-center gap-3 min-w-[160px]">
                <div className="flex items-baseline gap-1 font-mono tabular-nums">
                  <span className="text-base font-bold text-slate-900 dark:text-slate-100">
                    {feedback.scorecard.cleanCodeScore}
                  </span>
                  <span className="text-xs text-slate-400">
                    /{feedback.scorecard.maxScore || 10}
                  </span>
                </div>
                <div className="w-24 h-1.5 rounded-full bg-slate-200 dark:bg-slate-700 overflow-hidden">
                  <div
                    className={`h-full rounded-full ${
                      feedback.scorecard.cleanCodeScore >= 8
                        ? 'bg-emerald-600'
                        : 'bg-indigo-600'
                    }`}
                    style={{
                      width: `${Math.min(
                        100,
                        Math.max(
                          0,
                          (feedback.scorecard.cleanCodeScore /
                            (feedback.scorecard.maxScore || 10)) *
                            100
                        )
                      )}%`,
                    }}
                  />
                </div>
                <span className="text-[11px] font-medium text-slate-500 dark:text-slate-400">
                  {feedback.scorecard.isOptimalComplexity
                    ? 'Độ phức tạp tối ưu'
                    : 'Có thể tối ưu thêm'}
                </span>
              </div>

              {/* Big-O monospace tags & understated Bonus XP badge */}
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="px-2 py-0.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono text-xs text-slate-700 dark:text-slate-200">
                  Time: {feedback.scorecard.estimatedTimeComplexity}
                </span>
                <span className="px-2 py-0.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono text-xs text-slate-700 dark:text-slate-200">
                  Space: {feedback.scorecard.estimatedSpaceComplexity}
                </span>
                {feedback.bonusXp.awarded > 0 && (
                  <span className="px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/60 border border-emerald-200 dark:border-emerald-800/70 text-emerald-700 dark:text-emerald-300 text-xs font-semibold tabular-nums">
                    +{feedback.bonusXp.awarded} XP Tối ưu
                  </span>
                )}
              </div>
            </div>

            <p className="text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
              {feedback.scorecard.summary}
            </p>

            {feedback.bonusXp.awarded === 0 && feedback.bonusXp.alreadyClaimed && (
              <p className="text-[11px] text-slate-500 dark:text-slate-400">
                Bạn đã nhận XP thưởng tối ưu cho bài tập này trước đó.
              </p>
            )}
          </div>

          {/* Điểm tốt */}
          {feedback.strengths.length > 0 && (
            <div className="space-y-2">
              <h5 className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                Điểm tốt
              </h5>
              <ul className="space-y-1.5">
                {feedback.strengths.map((item, idx) => (
                  <li
                    key={idx}
                    className="flex items-start gap-2 text-xs text-slate-700 dark:text-slate-300 leading-relaxed"
                  >
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0 mt-0.5" />
                    <span>{item}</span>
                  </li>
                ))}
              </ul>
            </div>
          )}

          {/* PR-style review comment cards */}
          {feedback.refactoringSuggestions.length > 0 && (
            <div className="space-y-2">
              <h5 className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                Đề xuất cải thiện
              </h5>
              <div className="space-y-2">
                {feedback.refactoringSuggestions.map((sugg, idx) => (
                  <div
                    key={idx}
                    className="border border-slate-200 dark:border-slate-800 rounded-lg bg-slate-50/50 dark:bg-slate-800/40 p-3 space-y-1"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <span className="text-xs font-semibold text-slate-900 dark:text-slate-100">
                        {sugg.title}
                      </span>
                      {sugg.lineRange && (
                        <span className="inline-flex items-center gap-1 px-1.5 py-0.5 rounded bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-700 font-mono text-[11px] text-slate-600 dark:text-slate-300">
                          <FileCode2 className="w-3 h-3 text-slate-400" />
                          <span>{sugg.lineRange}</span>
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600 dark:text-slate-300 leading-relaxed">
                      {sugg.detail}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      )}

      {/* 6. Quiet Metadata Footer */}
      {feedback && (
        <div className="pt-2 border-t border-slate-100 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
          {feedback.meta ? (
            <span className="tabular-nums">
              Lượt phân tích hôm nay: {feedback.meta.dailyQuotaUsed}/{feedback.meta.dailyQuotaLimit}
            </span>
          ) : (
            <span />
          )}
          {feedback.cached && (
            <span className="px-1.5 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-500 dark:text-slate-400 text-[11px]">
              Đã lưu
            </span>
          )}
        </div>
      )}
    </section>
  );
}
