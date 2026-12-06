'use client';

import React, { useState, useEffect, useCallback, useMemo, useRef } from 'react';
import Link from 'next/link';
import {
  AlertCircle,
  AlertTriangle,
  ArrowLeft,
  Award,
  Check,
  CheckCircle2,
  ChevronDown,
  Clock,
  Code2,
  Compass,
  Copy,
  Flame,
  History,
  Loader2,
  Lock,
  Play,
  RotateCcw,
  Send,
  Terminal,
} from 'lucide-react';
import {
  CodingExercise,
  CodingMentorFeedback,
  CodingSubmissionItem,
  CodingTestCase,
  RunCodeResultData,
  filterExercisesByLesson,
  getSubmissionExecutionTimeMs,
  getSubmissionXpAwarded,
  isAcceptedStatus,
  isMentorEligibleStatus,
} from '@/types/coding-exercise';
import { codingExerciseService } from '@/services/coding-exercise.service';
import { useGamification } from '@/contexts/gamification-context';
import { AICodeMentorPanel } from './ai-code-mentor-panel';
import { toast } from '@/lib/toast';
import { AppApiError } from '@/types/api';

export interface StudentCodingViewProps {
  lessonId?: string | null;
  lessonTitle?: string | null;
  courseId?: string;
  courseSlug?: string;
  courseTitle?: string;
  returnLessonId?: string | null;
  initialExerciseId?: string | null;
  preloadedExercises?: CodingExercise[];
  initialSolvedIds?: string[];
  isEnrolled: boolean;
  studioMode?: boolean;
  onCompleted?: () => void;
}

function getExerciseId(ex?: CodingExercise | null): string {
  if (!ex) return '';
  return ex.id || (ex as { _id?: string })._id || '';
}

function getDifficultyMeta(difficulty?: string): { label: string; className: string } {
  const normalized = String(difficulty || 'MEDIUM').toUpperCase();
  if (normalized === 'EASY') {
    return {
      label: 'Dễ',
      className:
        'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/70',
    };
  }
  if (normalized === 'HARD') {
    return {
      label: 'Khó',
      className:
        'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800/70',
    };
  }
  return {
    label: 'Trung bình',
    className:
      'bg-amber-50 dark:bg-amber-950/50 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800/70',
  };
}

function formatTestCaseInput(tc: CodingTestCase): string {
  if (Array.isArray(tc.inputs) && tc.inputs.length > 0) {
    return tc.inputs
      .map((item) => `${item.name} = ${JSON.stringify(item.value)}`)
      .join(', ');
  }
  if (tc.input !== undefined) {
    return JSON.stringify(tc.input);
  }
  return '[]';
}

export function StudentCodingView({
  lessonId,
  lessonTitle,
  courseSlug,
  courseTitle,
  returnLessonId,
  initialExerciseId,
  preloadedExercises,
  initialSolvedIds,
  isEnrolled,
  studioMode = false,
  onCompleted,
}: StudentCodingViewProps) {
  const { xpSummary, streak, applyStreakUpdate, refreshGamification } = useGamification();
  const textareaRef = useRef<HTMLTextAreaElement | null>(null);
  const gutterRef = useRef<HTMLDivElement | null>(null);
  const selectorRef = useRef<HTMLDivElement | null>(null);

  const hasPreloaded = Array.isArray(preloadedExercises);
  const scopedPreloadedExercises = useMemo(() => {
    if (!hasPreloaded) return [];
    const list = preloadedExercises ?? [];
    return lessonId ? filterExercisesByLesson(list, lessonId) : list;
  }, [hasPreloaded, preloadedExercises, lessonId]);

  // Exercise data states
  const [exercises, setExercises] = useState<CodingExercise[]>(scopedPreloadedExercises);
  const [selectedExerciseId, setSelectedExerciseId] = useState<string | null>(() => {
    if (
      initialExerciseId &&
      scopedPreloadedExercises.some((ex) => getExerciseId(ex) === initialExerciseId)
    ) {
      return initialExerciseId;
    }
    if (scopedPreloadedExercises.length > 0) {
      return getExerciseId(scopedPreloadedExercises[0]);
    }
    return null;
  });
  const [detailMap, setDetailMap] = useState<Record<string, CodingExercise>>({});
  const [solvedExerciseIds, setSolvedExerciseIds] = useState<Set<string>>(
    () => new Set(initialSolvedIds ?? [])
  );
  const [isLoading, setIsLoading] = useState<boolean>(!hasPreloaded);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Student code per exercise: exerciseId -> string
  const [codeMap, setCodeMap] = useState<Record<string, string>>({});

  // Execution states
  const [isRunning, setIsRunning] = useState<boolean>(false);
  const [isSubmitting, setIsSubmitting] = useState<boolean>(false);
  const [runResult, setRunResult] = useState<RunCodeResultData | null>(null);
  const [submissionResult, setSubmissionResult] = useState<CodingSubmissionItem | null>(null);

  // AI Mentor cached feedback per submissionId
  const [mentorFeedbackMap, setMentorFeedbackMap] = useState<
    Record<string, CodingMentorFeedback | null>
  >({});
  const [inspectingSubmissionId, setInspectingSubmissionId] = useState<string | null>(null);

  // Pane tab states
  const [leftTab, setLeftTab] = useState<'problem' | 'history'>('problem');
  const [consoleTab, setConsoleTab] = useState<'results' | 'review'>('results');
  const [isSelectorOpen, setIsSelectorOpen] = useState<boolean>(false);
  const [copiedExampleIdx, setCopiedExampleIdx] = useState<number | null>(null);

  // History states
  const [submissions, setSubmissions] = useState<CodingSubmissionItem[]>([]);
  const [isLoadingHistory, setIsLoadingHistory] = useState<boolean>(false);

  // Sync preloaded exercises and reset lesson-scoped state when lessonId or preloaded list changes
  useEffect(() => {
    if (!hasPreloaded) return;
    let cancelled = false;
    void (async () => {
      await Promise.resolve();
      if (cancelled) return;
      const list = scopedPreloadedExercises;
      setExercises(list);
      setIsLoading(false);
      setRunResult(null);
      setSubmissionResult(null);
      setSubmissions([]);
      setConsoleTab('results');
      setCodeMap({});
      setDetailMap({});
      setMentorFeedbackMap({});
      if (initialExerciseId && list.some((ex) => getExerciseId(ex) === initialExerciseId)) {
        setSelectedExerciseId(initialExerciseId);
      } else if (list.length > 0) {
        setSelectedExerciseId(getExerciseId(list[0]));
      } else {
        setSelectedExerciseId(null);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [hasPreloaded, scopedPreloadedExercises, initialExerciseId, lessonId]);

  useEffect(() => {
    if (!initialSolvedIds) return;
    let cancelled = false;
    void (async () => {
      await Promise.resolve();
      if (cancelled) return;
      setSolvedExerciseIds(new Set(initialSolvedIds));
    })();
    return () => {
      cancelled = true;
    };
  }, [initialSolvedIds]);

  // Close selector dropdown when clicking outside
  useEffect(() => {
    if (!isSelectorOpen) return;
    const handleOutsideClick = (event: MouseEvent) => {
      if (selectorRef.current && !selectorRef.current.contains(event.target as Node)) {
        setIsSelectorOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setIsSelectorOpen(false);
    };
    document.addEventListener('mousedown', handleOutsideClick);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleOutsideClick);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isSelectorOpen]);

  // Load exercises by lessonId when not preloaded
  const loadExercises = useCallback(async () => {
    if (hasPreloaded || !lessonId) return;
    setIsLoading(true);
    setErrorMessage(null);
    try {
      const [listRes, progressRes] = await Promise.allSettled([
        codingExerciseService.getPublicExercisesByLesson(lessonId),
        isEnrolled ? codingExerciseService.getLessonCodingProgress(lessonId) : Promise.resolve(null),
      ]);

      if (listRes.status === 'rejected') {
        throw listRes.reason;
      }

      const rawList = (listRes.value.data || []).map((ex) => ({
        ...ex,
        lessonId: ex.lessonId ?? ex.lesson?.id ?? lessonId,
      }));
      const list = filterExercisesByLesson(rawList, lessonId);
      setExercises(list);

      if (
        progressRes.status === 'fulfilled' &&
        progressRes.value &&
        progressRes.value.data?.exercises
      ) {
        const solved = new Set<string>();
        for (const item of progressRes.value.data.exercises) {
          if (item.completed && item.exerciseId) solved.add(item.exerciseId);
        }
        setSolvedExerciseIds(solved);
      }

      if (list.length > 0) {
        const preferred =
          initialExerciseId && list.some((ex) => getExerciseId(ex) === initialExerciseId)
            ? initialExerciseId
            : getExerciseId(list[0]);
        setSelectedExerciseId(preferred);
      } else {
        setSelectedExerciseId(null);
      }
    } catch (err: unknown) {
      const msg =
        err instanceof AppApiError ? err.message : 'Không thể tải bài tập lập trình.';
      setErrorMessage(msg);
    } finally {
      setIsLoading(false);
    }
  }, [hasPreloaded, lessonId, isEnrolled, initialExerciseId]);

  useEffect(() => {
    if (hasPreloaded) return;
    let cancelled = false;
    void (async () => {
      await Promise.resolve();
      if (cancelled) return;
      setRunResult(null);
      setSubmissionResult(null);
      await loadExercises();
    })();
    return () => {
      cancelled = true;
    };
  }, [hasPreloaded, loadExercises]);

  // Load detailed exercise (starterCode, testCases, executionContract, timeLimit, description)
  useEffect(() => {
    if (!selectedExerciseId) return;
    if (detailMap[selectedExerciseId]) return;

    let isMounted = true;
    void (async () => {
      try {
        const res = await codingExerciseService.getExerciseDetail(selectedExerciseId);
        if (res.data && isMounted) {
          const detail = res.data;
          setDetailMap((prev) => ({ ...prev, [selectedExerciseId]: detail }));
          setCodeMap((prev) => {
            const sc =
              detail.starterCode ||
              detail.currentRevision?.starterCode ||
              detail.activeRevision?.starterCode ||
              '';
            if (prev[selectedExerciseId] === undefined && sc) {
              return { ...prev, [selectedExerciseId]: sc };
            }
            return prev;
          });
        }
      } catch {
        // Non-fatal, fallback to summary info
      }
    })();

    return () => {
      isMounted = false;
    };
  }, [selectedExerciseId, detailMap]);

  // Selected exercise & index
  const currentExercise = useMemo(() => {
    if (!selectedExerciseId) return exercises[0] || null;
    return (
      detailMap[selectedExerciseId] ||
      exercises.find((ex) => getExerciseId(ex) === selectedExerciseId) ||
      exercises[0] ||
      null
    );
  }, [exercises, selectedExerciseId, detailMap]);

  const currentExerciseId = getExerciseId(currentExercise);
  const currentExerciseIndex = useMemo(() => {
    const idx = exercises.findIndex((ex) => getExerciseId(ex) === currentExerciseId);
    return idx >= 0 ? idx : 0;
  }, [exercises, currentExerciseId]);

  const starterCode =
    currentExercise?.starterCode ||
    currentExercise?.currentRevision?.starterCode ||
    currentExercise?.activeRevision?.starterCode ||
    '';

  const currentCode = currentExerciseId ? (codeMap[currentExerciseId] ?? starterCode) : '';

  // Load submission history for selected exercise (runs immediately so tab count is accurate)
  const loadHistory = useCallback(
    async (exerciseId: string) => {
      if (!exerciseId || !isEnrolled) return;
      setIsLoadingHistory(true);
      try {
        const res = await codingExerciseService.getSubmissionHistory(exerciseId, { limit: 20 });
        const rawData = res.data;
        let items: CodingSubmissionItem[] = [];
        if (Array.isArray(rawData)) {
          items = rawData;
        } else if (
          rawData &&
          Array.isArray((rawData as { items?: CodingSubmissionItem[] }).items)
        ) {
          items = (rawData as { items: CodingSubmissionItem[] }).items;
        }
        setSubmissions(items);

        // Mark solved locally if any past submission is accepted
        if (items.some((s) => isAcceptedStatus(s.status))) {
          setSolvedExerciseIds((prev) => {
            if (prev.has(exerciseId)) return prev;
            const next = new Set(prev);
            next.add(exerciseId);
            return next;
          });
        }
      } catch {
        // Non-fatal
      } finally {
        setIsLoadingHistory(false);
      }
    },
    [isEnrolled]
  );

  useEffect(() => {
    if (!currentExerciseId) return;
    let cancelled = false;
    void (async () => {
      await Promise.resolve();
      if (cancelled) return;
      await loadHistory(currentExerciseId);
    })();
    return () => {
      cancelled = true;
    };
  }, [currentExerciseId, loadHistory]);

  // Switch selected exercise cleanly — resets code to starterCode, execution outputs, history & console tab
  const handleSelectExercise = (exId: string) => {
    const target =
      detailMap[exId] || exercises.find((ex) => getExerciseId(ex) === exId) || null;
    const targetStarter =
      target?.starterCode ||
      target?.currentRevision?.starterCode ||
      target?.activeRevision?.starterCode ||
      '';
    setSelectedExerciseId(exId);
    setCodeMap((prev) => ({
      ...prev,
      [exId]: targetStarter,
    }));
    setRunResult(null);
    setSubmissionResult(null);
    setSubmissions([]);
    setConsoleTab('results');
    setIsSelectorOpen(false);
  };

  // Code change handler
  const handleCodeChange = (newCode: string) => {
    if (!currentExerciseId) return;
    setCodeMap((prev) => ({
      ...prev,
      [currentExerciseId]: newCode,
    }));
  };

  // Synchronize line-number gutter vertical scroll with textarea
  const handleEditorScroll = (e: React.UIEvent<HTMLTextAreaElement>) => {
    if (gutterRef.current) {
      gutterRef.current.scrollTop = e.currentTarget.scrollTop;
    }
  };

  // Support Tab 2-space indentation inside code textarea
  const handleEditorKeyDown = (e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Tab') {
      e.preventDefault();
      const el = e.currentTarget;
      const start = el.selectionStart;
      const end = el.selectionEnd;
      const nextCode = currentCode.slice(0, start) + '  ' + currentCode.slice(end);
      handleCodeChange(nextCode);
      requestAnimationFrame(() => {
        if (textareaRef.current) {
          textareaRef.current.selectionStart = start + 2;
          textareaRef.current.selectionEnd = start + 2;
        }
      });
    }
  };

  // Reset code handler
  const handleResetCode = () => {
    if (!currentExercise || !currentExerciseId) return;
    const confirmed = window.confirm(
      'Bạn có chắc chắn muốn khôi phục mã nguồn về code mẫu ban đầu? Mọi chỉnh sửa hiện tại sẽ bị xóa.'
    );
    if (!confirmed) return;
    setCodeMap((prev) => ({
      ...prev,
      [currentExerciseId]: starterCode,
    }));
    toast.info('Đã khôi phục mã nguồn về code mẫu ban đầu.');
  };

  // Copy example test case input/output
  const handleCopyExample = async (tc: CodingTestCase, idx: number) => {
    const text = `Input: ${formatTestCaseInput(tc)}\nExpected: ${JSON.stringify(tc.expectedOutput)}`;
    try {
      await navigator.clipboard.writeText(text);
      setCopiedExampleIdx(idx);
      toast.info('Đã sao chép ví dụ vào bộ nhớ tạm.');
      setTimeout(() => {
        setCopiedExampleIdx((prev) => (prev === idx ? null : prev));
      }, 1800);
    } catch {
      toast.error('Không thể sao chép tự động. Vui lòng sao chép thủ công.');
    }
  };

  // Restrict language strictly to the exercise's supported runtime
  const exerciseLanguage = (
    currentExercise?.programmingLanguage ||
    currentExercise?.language ||
    currentExercise?.currentRevision?.language ||
    'javascript'
  ).trim();
  const normalizedLang = exerciseLanguage.toLowerCase();
  const isSupportedLanguage = ['javascript', 'js', 'typescript', 'ts', 'python', 'py'].includes(
    normalizedLang
  );

  // Inspect a past submission from History (fetches detail + cached mentor feedback in parallel)
  const handleInspectSubmission = async (sub: CodingSubmissionItem) => {
    const subId = sub.id || sub._id;
    if (!currentExerciseId || !subId) return;

    setInspectingSubmissionId(subId);
    try {
      const [detailRes, mentorRes] = await Promise.allSettled([
        codingExerciseService.getSubmissionDetail(currentExerciseId, subId),
        codingExerciseService.getAiMentorFeedback(currentExerciseId, subId),
      ]);

      const detail =
        detailRes.status === 'fulfilled' && detailRes.value.data ? detailRes.value.data : sub;

      setRunResult(null);
      setSubmissionResult(detail);
      if (typeof detail.sourceCode === 'string' && detail.sourceCode.length > 0) {
        setCodeMap((prev) => ({
          ...prev,
          [currentExerciseId]: detail.sourceCode!,
        }));
      }

      let hasCachedMentor = false;
      if (mentorRes.status === 'fulfilled' && mentorRes.value.success) {
        const cachedFeedback = mentorRes.value.data ?? null;
        hasCachedMentor = Boolean(cachedFeedback);
        setMentorFeedbackMap((prev) => ({
          ...prev,
          [subId]: cachedFeedback,
        }));
      }

      setConsoleTab(hasCachedMentor ? 'review' : 'results');
    } catch (err: unknown) {
      const msg =
        err instanceof AppApiError ? err.message : 'Không thể tải chi tiết bài nộp.';
      toast.error(msg);
    } finally {
      setInspectingSubmissionId(null);
    }
  };

  // Run Code (Practice ephemeral run against public tests)
  const handleRunCode = async () => {
    if (!currentExerciseId) return;
    if (!isEnrolled) {
      toast.warning('Vui lòng ghi danh khóa học để chạy thử mã nguồn.');
      return;
    }
    if (!isSupportedLanguage) {
      toast.error(
        `Ngôn ngữ ${exerciseLanguage} hiện chưa hỗ trợ thực thi trên môi trường Sandbox.`
      );
      return;
    }

    setIsRunning(true);
    setRunResult(null);
    setSubmissionResult(null);
    setConsoleTab('results');

    try {
      const res = await codingExerciseService.runCode(currentExerciseId, {
        sourceCode: currentCode,
      });
      setRunResult(res.data);
      if (isAcceptedStatus(res.data.status)) {
        toast.success(
          `Chạy thử thành công: vượt qua ${res.data.passedTests}/${res.data.totalTests} test case công khai.`
        );
      } else if (res.data.status === 'WRONG_ANSWER' || res.data.status === 'FAILED') {
        toast.warning(
          `Chạy thử chưa đạt: ${res.data.passedTests}/${res.data.totalTests} test case vượt qua.`
        );
      } else {
        toast.error('Mã nguồn gặp lỗi trong quá trình thực thi.');
      }
    } catch (err: unknown) {
      const msg = err instanceof AppApiError ? err.message : 'Lỗi khi thực thi mã nguồn.';
      toast.error(msg);
    } finally {
      setIsRunning(false);
    }
  };

  // Submit Code (Official graded submission via E2B)
  const handleSubmitCode = async () => {
    if (!currentExerciseId) return;
    if (!isEnrolled) {
      toast.warning('Vui lòng ghi danh khóa học để nộp bài tập.');
      return;
    }
    if (!isSupportedLanguage) {
      toast.error(
        `Ngôn ngữ ${exerciseLanguage} hiện chưa hỗ trợ chấm điểm trên môi trường Sandbox.`
      );
      return;
    }

    setIsSubmitting(true);
    setRunResult(null);
    setSubmissionResult(null);
    setConsoleTab('results');

    try {
      const res = await codingExerciseService.submitCode(currentExerciseId, {
        sourceCode: currentCode,
      });
      setSubmissionResult(res.data);
      const accepted = isAcceptedStatus(res.data.status);
      const totalXp = getSubmissionXpAwarded(res.data);

      if (accepted) {
        setSolvedExerciseIds((prev) => {
          const next = new Set(prev);
          next.add(currentExerciseId);
          return next;
        });
        toast.success(
          `Hoàn thành bài tập (${res.data.score}/${res.data.maxScore} điểm)${totalXp > 0 ? ` • +${totalXp} XP` : ''
          }`
        );
        if (res.data.streak) {
          applyStreakUpdate(res.data.streak);
        } else {
          void refreshGamification({ silent: true });
        }
        onCompleted?.();
      } else {
        if (res.data.streak) {
          applyStreakUpdate(res.data.streak);
        }
        toast.warning(
          `Bài nộp chưa đạt: ${res.data.passedTests}/${res.data.totalTests} test case vượt qua (${res.data.score}/${res.data.maxScore} điểm).`
        );
      }
      // Refresh history in background
      void loadHistory(currentExerciseId);
    } catch (err: unknown) {
      const msg = err instanceof AppApiError ? err.message : 'Lỗi nộp bài tập.';
      toast.error(msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  // Derived values
  const lines = currentCode.split('\n');
  const activeStatus = runResult?.status || submissionResult?.status || '';
  const activeAccepted = isAcceptedStatus(activeStatus);
  const activeExecTimeMs = runResult
    ? getSubmissionExecutionTimeMs(runResult)
    : getSubmissionExecutionTimeMs(submissionResult);
  const activeXpAwarded = getSubmissionXpAwarded(submissionResult);
  const diagnosticError =
    runResult?.compilationError ||
    runResult?.infrastructureError ||
    runResult?.errorMessage ||
    submissionResult?.compilationError ||
    submissionResult?.infrastructureError ||
    submissionResult?.errorMessage ||
    null;

  const activeSubmissionId = submissionResult?.id || submissionResult?._id || '';
  const isMentorEligible = Boolean(
    submissionResult && activeSubmissionId && isMentorEligibleStatus(submissionResult.status)
  );
  const activeMentorFeedback = activeSubmissionId
    ? (mentorFeedbackMap[activeSubmissionId] ?? null)
    : null;

  const publicTestCases = useMemo(
    () => (currentExercise?.testCases || []).filter((tc: CodingTestCase) => !tc.isHidden),
    [currentExercise]
  );

  const executionContract =
    currentExercise?.currentRevision?.executionContract ||
    currentExercise?.activeRevision?.executionContract ||
    null;

  const timeLimitMs =
    currentExercise?.currentRevision?.timeLimit ||
    currentExercise?.activeRevision?.timeLimit ||
    2000;

  const backHref = courseSlug
    ? `/learn/${courseSlug}${returnLessonId ? `?lesson=${encodeURIComponent(returnLessonId)}` : ''
    }`
    : '/my-courses';

  const currentDifficulty = getDifficultyMeta(currentExercise?.difficulty);
  const isCurrentSolved = Boolean(currentExerciseId && solvedExerciseIds.has(currentExerciseId));

  if (isLoading) {
    return (
      <div
        className={`${studioMode ? 'h-screen' : 'py-16'
          } w-full flex flex-col items-center justify-center gap-3 bg-white dark:bg-slate-950 animate-pulse`}
      >
        <div className="w-10 h-10 rounded-xl bg-slate-200 dark:bg-slate-800" />
        <span className="text-xs text-slate-500 dark:text-slate-400">
          Đang tải không gian thực hành lập trình...
        </span>
      </div>
    );
  }

  if (errorMessage) {
    return (
      <div
        className={`${studioMode ? 'min-h-screen flex items-center justify-center p-6 bg-slate-50 dark:bg-slate-950' : ''
          }`}
      >
        <div className="max-w-md w-full p-6 text-center rounded-xl border border-rose-200 dark:border-rose-900 bg-white dark:bg-slate-900 space-y-3">
          <AlertCircle className="w-7 h-7 text-rose-500 mx-auto" />
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Không thể tải bài tập lập trình
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">{errorMessage}</p>
          <div className="flex items-center justify-center gap-2 pt-1">
            {courseSlug && (
              <Link
                href={backHref}
                className="px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                Quay lại bài học
              </Link>
            )}
            <button
              type="button"
              onClick={() => void loadExercises()}
              className="px-3.5 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold cursor-pointer"
            >
              Thử lại
            </button>
          </div>
        </div>
      </div>
    );
  }

  if (exercises.length === 0 || !currentExercise) {
    return (
      <div
        className={`${studioMode ? 'min-h-screen flex items-center justify-center p-6 bg-slate-50 dark:bg-slate-950' : 'py-14'
          }`}
      >
        <div className="max-w-md w-full text-center rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 flex flex-col items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
            <Code2 className="w-6 h-6" />
          </div>
          <h3 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Bài học này hiện chưa có bài tập lập trình
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
            {lessonTitle
              ? `Bài học "${lessonTitle}" hiện chưa có bài tập thực hành code. Bạn có thể quay lại bài học để tiếp tục theo dõi bài giảng.`
              : 'Bài học này hiện chưa có bài tập thực hành code. Bạn có thể quay lại lớp học để tiếp tục theo dõi bài giảng.'}
          </p>
          {courseSlug && (
            <Link
              href={backHref}
              className="mt-1 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Quay lại bài học</span>
            </Link>
          )}
        </div>
      </div>
    );
  }

  return (
    <div
      className={
        studioMode
          ? 'h-screen w-full flex flex-col overflow-hidden bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100'
          : 'rounded-2xl border border-slate-200 dark:border-slate-800 flex flex-col overflow-hidden bg-white dark:bg-slate-900 min-h-[760px]'
      }
    >
      {/* 1. COMPACT TOP STUDIO TOOLBAR (h-14) */}
      <header className="h-14 shrink-0 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-3 sm:px-4 flex items-center justify-between gap-2 z-20">
        {/* Left: Back Link + Course Title + Exercise Selector */}
        <div className="flex items-center gap-2.5 min-w-0">
          {courseSlug && (
            <Link
              href={backHref}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Quay lại bài học</span>
            </Link>
          )}

          {(courseTitle || lessonTitle) && (
            <>
              <span className="h-4 w-px bg-slate-200 dark:bg-slate-700 hidden md:block shrink-0" />
              <div className="hidden md:flex items-center gap-1.5 min-w-0 text-xs">
                {courseTitle && (
                  <span
                    className="max-w-[140px] xl:max-w-[180px] truncate font-medium text-slate-500 dark:text-slate-400"
                    title={courseTitle}
                  >
                    {courseTitle}
                  </span>
                )}
                {courseTitle && lessonTitle && (
                  <span className="text-slate-300 dark:text-slate-600 shrink-0">/</span>
                )}
                {lessonTitle && (
                  <span
                    className="max-w-[160px] xl:max-w-[220px] truncate font-medium text-slate-700 dark:text-slate-200"
                    title={lessonTitle}
                  >
                    {lessonTitle}
                  </span>
                )}
              </div>
            </>
          )}

          <span className="h-4 w-px bg-slate-200 dark:bg-slate-700 hidden sm:block shrink-0" />

          {/* Exercise Title / Scoped Lesson Exercise Selector */}
          {exercises.length === 1 ? (
            <div className="inline-flex items-center gap-2 max-w-[210px] sm:max-w-[320px] px-2.5 py-1.5 rounded-lg bg-slate-50/80 dark:bg-slate-800/50 text-xs min-w-0">
              {isCurrentSolved && (
                <CheckCircle2
                  className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0"
                  aria-label="Đã hoàn thành"
                />
              )}
              <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                {currentExercise.title}
              </span>
              <span
                className={`hidden sm:inline-flex px-1.5 py-0.5 rounded border text-[10px] font-medium shrink-0 ${currentDifficulty.className}`}
              >
                {currentDifficulty.label}
              </span>
            </div>
          ) : (
            <div ref={selectorRef} className="relative min-w-0">
              <button
                type="button"
                onClick={() => setIsSelectorOpen((prev) => !prev)}
                aria-expanded={isSelectorOpen}
                className="inline-flex items-center gap-2 max-w-[210px] sm:max-w-[320px] px-2.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50/80 dark:bg-slate-800/70 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs transition-colors cursor-pointer"
              >
                {isCurrentSolved && (
                  <CheckCircle2
                    className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0"
                    aria-label="Đã hoàn thành"
                  />
                )}
                <span className="font-semibold text-slate-900 dark:text-slate-100 truncate">
                  {currentExerciseIndex + 1}. {currentExercise.title}
                </span>
                <span
                  className={`hidden sm:inline-flex px-1.5 py-0.5 rounded border text-[10px] font-medium shrink-0 ${currentDifficulty.className}`}
                >
                  {currentDifficulty.label}
                </span>
                <ChevronDown
                  className={`w-3.5 h-3.5 text-slate-400 shrink-0 transition-transform ${
                    isSelectorOpen ? 'rotate-180' : ''
                  }`}
                />
              </button>

              {isSelectorOpen && (
                <div
                  role="listbox"
                  aria-label="Bài tập lập trình của bài học"
                  className="absolute left-0 mt-1.5 w-80 max-w-[90vw] rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-900 shadow-lg py-1.5 z-50 max-h-80 overflow-y-auto"
                >
                  <div className="px-3 py-1.5 border-b border-slate-100 dark:border-slate-800 flex items-center justify-between text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    <span>Bài tập trong bài học ({exercises.length})</span>
                    <span className="tabular-nums">
                      {exercises.filter((ex) => solvedExerciseIds.has(getExerciseId(ex))).length}/
                      {exercises.length} hoàn thành
                    </span>
                  </div>
                  {exercises.map((ex, idx) => {
                    const exId = getExerciseId(ex);
                    const isSelected = exId === currentExerciseId;
                    const isSolved = solvedExerciseIds.has(exId);
                    const diff = getDifficultyMeta(ex.difficulty);
                    return (
                      <button
                        key={exId || idx}
                        type="button"
                        role="option"
                        aria-selected={isSelected}
                        onClick={() => handleSelectExercise(exId)}
                        className={`w-full text-left px-3 py-2 flex items-center justify-between gap-2 text-xs transition-colors cursor-pointer ${
                          isSelected
                            ? 'bg-indigo-50/80 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300'
                            : 'text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800/70'
                        }`}
                      >
                        <div className="flex items-center gap-2 min-w-0">
                          {isSolved ? (
                            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400 shrink-0" />
                          ) : (
                            <span className="w-3.5 text-center font-mono text-[11px] text-slate-400 shrink-0">
                              {idx + 1}
                            </span>
                          )}
                          <span className="font-medium truncate">{ex.title}</span>
                        </div>
                        <span
                          className={`px-1.5 py-0.5 rounded border text-[10px] font-medium shrink-0 ${diff.className}`}
                        >
                          {diff.label}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Right: Compact XP / Streak Pill + Chạy thử + Nộp bài */}
        <div className="flex items-center gap-2 shrink-0">
          {(xpSummary || streak) && (
            <div className="hidden lg:inline-flex items-center gap-2.5 px-2.5 py-1 rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/60 text-xs font-medium text-slate-600 dark:text-slate-300 tabular-nums">
              {streak && (
                <span className="inline-flex items-center gap-1" title="Chuỗi ngày học liên tiếp">
                  <Flame className="w-3.5 h-3.5 text-amber-500" />
                  <span>{streak.currentStreak} ngày</span>
                </span>
              )}
              {streak && xpSummary && (
                <span className="h-3 w-px bg-slate-200 dark:bg-slate-700" />
              )}
              {xpSummary && (
                <span className="inline-flex items-center gap-1" title="Tổng điểm kinh nghiệm">
                  <Award className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
                  <span>{xpSummary.xpTotal.toLocaleString('vi-VN')} XP</span>
                </span>
              )}
            </div>
          )}

          <button
            type="button"
            onClick={() => void handleRunCode()}
            disabled={isRunning || isSubmitting || !isSupportedLanguage}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-800 hover:bg-slate-50 dark:hover:bg-slate-700 text-slate-700 dark:text-slate-200 transition-colors disabled:opacity-50 cursor-pointer"
          >
            {isRunning ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span className="hidden sm:inline">Đang chạy...</span>
              </>
            ) : (
              <>
                <Play className="w-3.5 h-3.5" />
                <span>Chạy thử</span>
              </>
            )}
          </button>

          <button
            type="button"
            onClick={() => void handleSubmitCode()}
            disabled={isRunning || isSubmitting || !isSupportedLanguage}
            className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-semibold bg-indigo-600 hover:bg-indigo-700 text-white transition-colors disabled:opacity-50 cursor-pointer"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
                <span>Đang chấm...</span>
              </>
            ) : (
              <>
                <Send className="w-3.5 h-3.5" />
                <span>Nộp bài</span>
              </>
            )}
          </button>
        </div>
      </header>

      {/* 2. RESPONSIVE SPLIT-PANE IDE WORKSPACE */}
      <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-y-auto lg:overflow-hidden">
        {/* LEFT PANE (~43% on lg+): Đề bài & Lịch sử nộp */}
        <aside className="lg:w-[43%] lg:min-w-[380px] lg:max-w-[600px] lg:border-r border-b lg:border-b-0 border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col min-h-0">
          {/* Underline Tabs */}
          <div className="h-11 shrink-0 px-4 border-b border-slate-200 dark:border-slate-800 flex items-center gap-5">
            <button
              type="button"
              onClick={() => setLeftTab('problem')}
              className={`h-full inline-flex items-center gap-1.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${leftTab === 'problem'
                  ? 'border-indigo-600 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400'
                  : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
            >
              <Code2 className="w-3.5 h-3.5" />
              <span>Đề bài</span>
            </button>

            <button
              type="button"
              onClick={() => setLeftTab('history')}
              className={`h-full inline-flex items-center gap-1.5 text-xs font-semibold border-b-2 transition-colors cursor-pointer ${leftTab === 'history'
                  ? 'border-indigo-600 text-indigo-600 dark:border-indigo-400 dark:text-indigo-400'
                  : 'border-transparent text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200'
                }`}
            >
              <History className="w-3.5 h-3.5" />
              <span>Lịch sử nộp ({submissions.length})</span>
            </button>
          </div>

          {/* Left Pane Scrollable Content */}
          <div className="flex-1 overflow-y-auto p-5 space-y-5">
            {leftTab === 'problem' ? (
              <>
                {/* Title & Metadata Badges */}
                <div className="space-y-2.5">
                  <h1 className="text-lg font-bold text-slate-900 dark:text-slate-100 leading-snug">
                    {currentExercise.title}
                  </h1>
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span
                      className={`inline-flex items-center px-2 py-0.5 rounded border text-[11px] font-medium ${currentDifficulty.className}`}
                    >
                      {currentDifficulty.label}
                    </span>
                    <span className="inline-flex items-center px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 font-mono text-[11px] uppercase">
                      {exerciseLanguage}
                    </span>
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-mono text-[11px] tabular-nums">
                      <Clock className="w-3 h-3 text-slate-400" />
                      <span>{timeLimitMs}ms</span>
                    </span>
                    {isCurrentSolved && (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/70 text-[11px] font-medium">
                        <CheckCircle2 className="w-3 h-3" />
                        <span>Đã hoàn thành</span>
                      </span>
                    )}
                  </div>
                </div>

                {/* Problem Description */}
                {currentExercise.description && (
                  <div className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
                    {currentExercise.description}
                  </div>
                )}

                {/* Execution Contract / Signature Notes */}
                {executionContract && (
                  <div className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/40 p-3.5 space-y-2">
                    <div className="text-[11px] font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      Đầu vào / Đầu ra yêu cầu
                    </div>
                    <div className="font-mono text-xs text-slate-800 dark:text-slate-200 overflow-x-auto">
                      <span className="text-indigo-600 dark:text-indigo-400 font-semibold">
                        {executionContract.functionName || executionContract.entrypoint || 'solve'}
                      </span>
                      (
                      {(executionContract.parameters || [])
                        .map((p) => `${p.name}: ${p.type}`)
                        .join(', ')}
                      )
                      {executionContract.returnType ? (
                        <span className="text-slate-500 dark:text-slate-400">
                          {' '}
                          → {executionContract.returnType}
                        </span>
                      ) : null}
                    </div>
                  </div>
                )}

                {/* Public Test Case Example Blocks with 1-Click Copy */}
                {publicTestCases.length > 0 && (
                  <div className="space-y-3 pt-1">
                    <h2 className="text-xs font-semibold uppercase tracking-wide text-slate-500 dark:text-slate-400">
                      Ví dụ mẫu
                    </h2>
                    <div className="space-y-3">
                      {publicTestCases.map((tc, idx) => {
                        const isCopied = copiedExampleIdx === idx;
                        return (
                          <div
                            key={tc.id || tc._id || idx}
                            className="rounded-lg border border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-800/40 overflow-hidden"
                          >
                            <div className="px-3.5 py-2 border-b border-slate-200/80 dark:border-slate-800 flex items-center justify-between">
                              <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                                Ví dụ {idx + 1}
                              </span>
                              <button
                                type="button"
                                onClick={() => void handleCopyExample(tc, idx)}
                                className="inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-medium text-slate-500 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100 hover:bg-slate-200/60 dark:hover:bg-slate-700/60 transition-colors cursor-pointer"
                              >
                                {isCopied ? (
                                  <>
                                    <Check className="w-3 h-3 text-emerald-600" />
                                    <span className="text-emerald-600">Đã sao chép</span>
                                  </>
                                ) : (
                                  <>
                                    <Copy className="w-3 h-3" />
                                    <span>Sao chép</span>
                                  </>
                                )}
                              </button>
                            </div>
                            <div className="p-3.5 space-y-1.5 font-mono text-xs">
                              <div>
                                <span className="text-slate-500 dark:text-slate-400">Đầu vào: </span>
                                <span className="text-slate-900 dark:text-slate-100 break-all">
                                  {formatTestCaseInput(tc)}
                                </span>
                              </div>
                              <div>
                                <span className="text-slate-500 dark:text-slate-400">Kỳ vọng: </span>
                                <span className="text-emerald-700 dark:text-emerald-400 font-semibold break-all">
                                  {JSON.stringify(tc.expectedOutput)}
                                </span>
                              </div>
                              {tc.explanation && (
                                <p className="font-sans text-[11px] text-slate-500 dark:text-slate-400 pt-1">
                                  Giải thích: {tc.explanation}
                                </p>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </>
            ) : (
              /* SUBMISSION HISTORY TAB */
              <div className="space-y-3">
                <div className="flex items-center justify-between gap-2">
                  <p className="text-xs text-slate-500 dark:text-slate-400">
                    Chọn một lần nộp để khôi phục mã nguồn, kết quả chấm và nhận xét đã lưu.
                  </p>
                  <button
                    type="button"
                    onClick={() => void loadHistory(currentExerciseId)}
                    disabled={isLoadingHistory}
                    className="inline-flex items-center gap-1 text-xs font-medium text-indigo-600 dark:text-indigo-400 hover:underline shrink-0 cursor-pointer"
                  >
                    <RotateCcw className={`w-3 h-3 ${isLoadingHistory ? 'animate-spin' : ''}`} />
                    <span>Làm mới</span>
                  </button>
                </div>

                {isLoadingHistory ? (
                  <div className="space-y-2 animate-pulse py-2">
                    <div className="h-14 rounded-lg bg-slate-100 dark:bg-slate-800" />
                    <div className="h-14 rounded-lg bg-slate-100 dark:bg-slate-800" />
                  </div>
                ) : submissions.length === 0 ? (
                  <div className="py-10 text-center text-xs text-slate-500 dark:text-slate-400 border border-dashed border-slate-200 dark:border-slate-800 rounded-lg">
                    Chưa có lần nộp bài nào cho bài tập này.
                  </div>
                ) : (
                  <div className="divide-y divide-slate-200 dark:divide-slate-800 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
                    {submissions.map((sub, idx) => {
                      const subId = sub.id || sub._id || `sub-${idx}`;
                      const subAccepted = isAcceptedStatus(sub.status);
                      const subExecMs = getSubmissionExecutionTimeMs(sub);
                      const isInspecting = inspectingSubmissionId === subId;
                      const isActiveRow = activeSubmissionId === subId;

                      return (
                        <button
                          key={subId}
                          type="button"
                          disabled={Boolean(inspectingSubmissionId)}
                          onClick={() => void handleInspectSubmission(sub)}
                          className={`w-full text-left p-3 flex flex-col gap-1.5 text-xs transition-colors cursor-pointer disabled:opacity-60 ${isActiveRow
                              ? 'bg-indigo-50/70 dark:bg-indigo-950/30'
                              : 'hover:bg-slate-50 dark:hover:bg-slate-800/60'
                            }`}
                        >
                          <div className="flex items-center justify-between gap-2">
                            <span
                              className={`inline-flex items-center gap-1 px-2 py-0.5 rounded text-[11px] font-semibold ${subAccepted
                                  ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300'
                                  : 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300'
                                }`}
                            >
                              {subAccepted ? (
                                <CheckCircle2 className="w-3 h-3" />
                              ) : (
                                <AlertCircle className="w-3 h-3" />
                              )}
                              <span>{sub.status}</span>
                            </span>

                            <span className="text-[11px] font-medium text-indigo-600 dark:text-indigo-400 inline-flex items-center gap-1">
                              {isInspecting && <Loader2 className="w-3 h-3 animate-spin" />}
                              <span>{isInspecting ? 'Đang mở...' : 'Mở bài nộp'}</span>
                            </span>
                          </div>

                          <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                            <span>
                              Điểm: <strong className="text-slate-800 dark:text-slate-200">{sub.score}/{sub.maxScore || 100}</strong> ·{' '}
                              {sub.passedTests}/{sub.totalTests} tests
                            </span>
                            <span className="inline-flex items-center gap-2">
                              {subExecMs > 0 && <span>{subExecMs} ms</span>}
                              <span>{new Date(sub.createdAt).toLocaleString('vi-VN')}</span>
                            </span>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            )}
          </div>
        </aside>

        {/* RIGHT PANE (~57% on lg+): Vertical Split Code Editor + Output & Review Console */}
        <main className="flex-1 min-w-0 min-h-0 flex flex-col bg-slate-50 dark:bg-slate-950">
          {/* UPPER: CODE EDITOR */}
          <div className="flex-1 min-h-[280px] flex flex-col bg-[#0f172a] overflow-hidden">
            {!isSupportedLanguage && (
              <div className="px-4 py-2 bg-amber-950/80 border-b border-amber-800/70 text-xs text-amber-200 flex items-center gap-2">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0 text-amber-400" />
                <span>
                  Hệ thống Sandbox hiện hỗ trợ thực thi JavaScript, TypeScript và Python.
                </span>
              </div>
            )}

            {/* Editor Sub-Bar */}
            <div className="h-10 shrink-0 px-3.5 bg-[#1e293b] border-b border-slate-700/80 flex items-center justify-between gap-2 text-slate-300">
              <div className="flex items-center gap-2">
                <Terminal className="w-3.5 h-3.5 text-indigo-400" />
                <span className="px-2 py-0.5 rounded bg-slate-800 border border-slate-700 font-mono text-[11px] font-semibold uppercase text-slate-200">
                  {exerciseLanguage}
                </span>
                <span className="text-[11px] text-slate-400 hidden sm:inline tabular-nums">
                  {lines.length} dòng · Tab = 2 dấu cách
                </span>
              </div>

              <button
                type="button"
                onClick={handleResetCode}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded text-[11px] font-medium text-slate-300 hover:text-white hover:bg-slate-700/80 transition-colors cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Khôi phục code mẫu</span>
              </button>
            </div>

            {/* Synchronized Line-Number Gutter + Textarea */}
            <div className="relative flex-1 min-h-0 flex overflow-hidden">
              <div
                ref={gutterRef}
                aria-hidden="true"
                className="w-12 shrink-0 select-none bg-[#0b1120] py-3 pr-2.5 text-right text-slate-500 font-mono text-xs leading-6 border-r border-slate-800 overflow-hidden tabular-nums"
              >
                {lines.map((_, idx) => (
                  <div key={idx}>{idx + 1}</div>
                ))}
              </div>
              <textarea
                ref={textareaRef}
                value={currentCode}
                onChange={(e) => handleCodeChange(e.target.value)}
                onKeyDown={handleEditorKeyDown}
                onScroll={handleEditorScroll}
                spellCheck={false}
                wrap="off"
                aria-label="Trình soạn thảo mã nguồn"
                className="flex-1 w-full h-full bg-transparent p-3 font-mono text-xs leading-6 text-slate-100 outline-hidden resize-none overflow-auto whitespace-pre"
                placeholder="Viết mã giải của bạn tại đây..."
              />
            </div>
          </div>

          {/* LOWER: OUTPUT & REVIEW CONSOLE */}
          <section className="h-[44%] min-h-[270px] border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-col">
            {/* Segmented Tab Bar */}
            <div className="h-11 shrink-0 px-3.5 border-b border-slate-200 dark:border-slate-800 bg-slate-50/80 dark:bg-slate-900 flex items-center justify-between gap-2">
              <div
                role="tablist"
                aria-label="Bảng điều khiển kết quả và đánh giá"
                className="inline-flex p-0.5 rounded-lg bg-slate-200/75 dark:bg-slate-800"
              >
                <button
                  type="button"
                  role="tab"
                  aria-selected={consoleTab === 'results'}
                  onClick={() => setConsoleTab('results')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${consoleTab === 'results'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-2xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                >
                  <Terminal className="w-3.5 h-3.5" />
                  <span>Kết quả kiểm thử</span>
                </button>

                <button
                  type="button"
                  role="tab"
                  aria-selected={consoleTab === 'review'}
                  onClick={() => setConsoleTab('review')}
                  className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${consoleTab === 'review'
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-2xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
                    }`}
                >
                  <Compass className="w-3.5 h-3.5" />
                  <span>Gợi ý &amp; Đánh giá</span>
                  {isMentorEligible && (
                    <span
                      className={`w-1.5 h-1.5 rounded-full ${activeMentorFeedback ? 'bg-emerald-500' : 'bg-indigo-600'
                        }`}
                      aria-label="Có gợi ý hoặc đánh giá khả dụng"
                    />
                  )}
                </button>
              </div>

              {(runResult || submissionResult) && (
                <div className="hidden sm:flex items-center gap-2 text-xs tabular-nums">
                  <span
                    className={`font-semibold ${activeAccepted
                        ? 'text-emerald-600 dark:text-emerald-400'
                        : 'text-rose-600 dark:text-rose-400'
                      }`}
                  >
                    {runResult
                      ? `Chạy thử: ${runResult.passedTests}/${runResult.totalTests}`
                      : `${activeStatus} (${submissionResult?.passedTests}/${submissionResult?.totalTests})`}
                  </span>
                  {activeExecTimeMs > 0 && (
                    <span className="text-slate-400">· {activeExecTimeMs} ms</span>
                  )}
                </div>
              )}
            </div>

            {/* Console Scrollable Body */}
            <div className="flex-1 overflow-y-auto p-4">
              {consoleTab === 'results' ? (
                isRunning || isSubmitting ? (
                  <div className="h-full min-h-[160px] flex flex-col items-center justify-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                    <Loader2 className="w-5 h-5 animate-spin text-indigo-600" />
                    <span>
                      {isSubmitting
                        ? 'Đang chấm điểm bài nộp trên Sandbox...'
                        : 'Đang chạy thử với các test case công khai...'}
                    </span>
                  </div>
                ) : runResult || submissionResult ? (
                  <div className="space-y-3.5">
                    {/* Summary Row */}
                    <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100 dark:border-slate-800">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-semibold ${activeAccepted
                              ? 'bg-emerald-50 dark:bg-emerald-950/60 text-emerald-700 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800/70'
                              : 'bg-rose-50 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800/70'
                            }`}
                        >
                          {activeAccepted ? (
                            <CheckCircle2 className="w-3.5 h-3.5" />
                          ) : (
                            <AlertCircle className="w-3.5 h-3.5" />
                          )}
                          <span>
                            {runResult ? `Chạy thử • ${activeStatus}` : `Chấm điểm • ${activeStatus}`}
                          </span>
                        </span>

                        <span className="text-xs font-medium text-slate-700 dark:text-slate-200 tabular-nums">
                          {runResult
                            ? `Đạt ${runResult.passedTests}/${runResult.totalTests} test công khai`
                            : `Điểm: ${submissionResult?.score}/${submissionResult?.maxScore || 100} (${submissionResult?.passedTests}/${submissionResult?.totalTests} tests)`}
                        </span>
                      </div>

                      <div className="flex items-center gap-3 text-xs text-slate-500 dark:text-slate-400 tabular-nums">
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          <span>{activeExecTimeMs} ms</span>
                        </span>
                        {activeXpAwarded > 0 && (
                          <span className="inline-flex items-center gap-1 font-semibold text-emerald-700 dark:text-emerald-400">
                            <Award className="w-3.5 h-3.5" />
                            <span>+{activeXpAwarded} XP</span>
                          </span>
                        )}
                      </div>
                    </div>

                    {/* Diagnostic Error Banner */}
                    {diagnosticError && (
                      <div className="p-3 rounded-lg bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900 font-mono text-xs text-rose-700 dark:text-rose-300 leading-relaxed whitespace-pre-wrap">
                        {diagnosticError}
                      </div>
                    )}

                    {/* Test Case Diffs & Hidden Privacy Rows */}
                    <div className="space-y-2">
                      {(runResult?.results || submissionResult?.results || []).map((r, idx) => {
                        const testPassed = isAcceptedStatus(r.status);
                        return (
                          <div
                            key={r.testCaseId || idx}
                            className={`p-3 rounded-lg border text-xs font-mono ${testPassed
                                ? 'bg-emerald-50/40 dark:bg-emerald-950/15 border-emerald-200/80 dark:border-emerald-900/50'
                                : 'bg-rose-50/40 dark:bg-rose-950/15 border-rose-200/80 dark:border-rose-900/50'
                              }`}
                          >
                            <div className="flex items-center justify-between gap-2">
                              <div className="flex flex-wrap items-center gap-2">
                                {testPassed ? (
                                  <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 dark:text-emerald-400" />
                                ) : (
                                  <AlertCircle className="w-3.5 h-3.5 text-rose-600 dark:text-rose-400" />
                                )}
                                <span className="font-semibold text-slate-900 dark:text-slate-100">
                                  Test #{idx + 1}
                                </span>
                                <span
                                  className={`text-[10px] uppercase font-semibold px-1.5 py-0.5 rounded ${testPassed
                                      ? 'bg-emerald-100 dark:bg-emerald-900/50 text-emerald-700 dark:text-emerald-300'
                                      : 'bg-rose-100 dark:bg-rose-900/50 text-rose-700 dark:text-rose-300'
                                    }`}
                                >
                                  {r.status}
                                </span>
                                {r.isHidden && (
                                  <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 font-sans text-[11px]">
                                    <Lock className="w-3 h-3" />
                                    <span>Test case ẩn — dữ liệu đầu vào/đầu ra được bảo mật</span>
                                  </span>
                                )}
                              </div>
                              {r.executionTimeMs !== undefined && (
                                <span className="text-[11px] text-slate-500 tabular-nums shrink-0">
                                  {r.executionTimeMs} ms
                                </span>
                              )}
                            </div>

                            {!r.isHidden && (
                              <div className="mt-2 pt-2 border-t border-slate-200/70 dark:border-slate-800 space-y-1 text-[11px] text-slate-700 dark:text-slate-300">
                                {r.actualOutput !== undefined && (
                                  <div>
                                    <span className="text-slate-500">Thực tế: </span>
                                    <span className="font-semibold">
                                      {JSON.stringify(r.actualOutput)}
                                    </span>
                                  </div>
                                )}
                                {r.expectedOutput !== undefined && (
                                  <div>
                                    <span className="text-slate-500">Kỳ vọng: </span>
                                    <span className="text-emerald-700 dark:text-emerald-400 font-semibold">
                                      {JSON.stringify(r.expectedOutput)}
                                    </span>
                                  </div>
                                )}
                                {r.stdout && (
                                  <div>
                                    <span className="text-slate-500">Stdout: </span>
                                    <pre className="inline text-slate-600 dark:text-slate-400">
                                      {r.stdout}
                                    </pre>
                                  </div>
                                )}
                                {r.errorMessage && (
                                  <div className="text-rose-600 dark:text-rose-400 font-sans">
                                    {r.errorMessage}
                                  </div>
                                )}
                              </div>
                            )}
                          </div>
                        );
                      })}
                    </div>

                    {/* Prompt to switch to Review tab after a graded submission */}
                    {isMentorEligible && (
                      <div className="pt-1 flex justify-end">
                        <button
                          type="button"
                          onClick={() => setConsoleTab('review')}
                          className="inline-flex items-center gap-1.5 text-xs font-semibold text-indigo-600 dark:text-indigo-400 hover:underline cursor-pointer"
                        >
                          <Compass className="w-3.5 h-3.5" />
                          <span>
                            {activeAccepted
                              ? 'Đánh giá chất lượng code & Big-O →'
                              : 'Xem phân tích lỗi & gợi ý hướng giải →'}
                          </span>
                        </button>
                      </div>
                    )}
                  </div>
                ) : (
                  <div className="h-full min-h-[160px] flex flex-col items-center justify-center text-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                    <Terminal className="w-5 h-5 text-slate-400" />
                    <p className="font-medium text-slate-600 dark:text-slate-300">
                      Chưa có kết quả thực thi
                    </p>
                    <p className="max-w-sm text-[11px]">
                      Nhấn <strong>Chạy thử</strong> để kiểm tra với test case công khai hoặc{' '}
                      <strong>Nộp bài</strong> để chấm điểm chính thức trên toàn bộ bộ test.
                    </p>
                  </div>
                )
              ) : isMentorEligible ? (
                <AICodeMentorPanel
                  key={activeSubmissionId}
                  exerciseId={currentExerciseId}
                  submissionId={activeSubmissionId}
                  submissionStatus={submissionResult!.status}
                  initialFeedback={activeMentorFeedback}
                  onFeedbackLoaded={(fb) => {
                    setMentorFeedbackMap((prev) => ({
                      ...prev,
                      [activeSubmissionId]: fb,
                    }));
                  }}
                />
              ) : (
                <div className="h-full min-h-[160px] flex flex-col items-center justify-center text-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
                  <Compass className="w-5 h-5 text-slate-400" />
                  <p className="font-medium text-slate-600 dark:text-slate-300">
                    Nộp bài để xem phân tích lỗi hoặc đánh giá code
                  </p>
                  <p className="max-w-md text-[11px] leading-relaxed">
                    Sau khi nhấn <strong>Nộp bài</strong> (hoặc chọn một lần nộp trong tab{' '}
                    <strong>Lịch sử nộp</strong>), bạn có thể xem gợi ý hướng giải từng bước hoặc
                    đánh giá Clean Code &amp; độ phức tạp Big-O tại đây.
                  </p>
                </div>
              )}
            </div>
          </section>
        </main>
      </div>
    </div>
  );
}
