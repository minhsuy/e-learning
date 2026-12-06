'use client';

import React, { useEffect, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  Clock,
  Info,
  Layers,
  Loader2,
  Plus,
  RefreshCw,
  Save,
  Sparkles,
  Target,
  Wand2,
  X,
} from 'lucide-react';
import { AutoPathFromHistoryOptions } from '@/hooks/use-learning-path';
import { categoryService } from '@/services/category.service';
import {
  formatPathPriceVnd,
  GenerateLearningPathInput,
  getLearningLevelLabel,
  LearningLevel,
  LearningPathPreview,
  LearningPathProfileContext,
  SavedLearningPath,
} from '@/types/learning-path';
import { RoadmapStepCard } from './roadmap-step-card';

const GOAL_PRESETS = [
  {
    label: 'Fullstack Web Developer (React & Node.js)',
    goal: 'Trở thành Fullstack Web Developer chuyên nghiệp với React, Next.js và Node.js',
    topics: ['React', 'Node.js', 'TypeScript'],
  },
  {
    label: 'Kỹ sư AI & Machine Learning',
    goal: 'Trở thành Kỹ sư AI & Machine Learning ứng dụng thực tế với Python và Deep Learning',
    topics: ['Python', 'Machine Learning', 'AI'],
  },
  {
    label: 'Khoa học Dữ liệu với Python',
    goal: 'Làm chủ Phân tích Dữ liệu và Khoa học Dữ liệu với Python, SQL và trực quan hóa',
    topics: ['Python', 'SQL', 'Data Science'],
  },
  {
    label: 'Thiết kế UI/UX & Sản phẩm số',
    goal: 'Trở thành Product Designer chuyên thiết kế giao diện UI/UX hiện đại với Figma',
    topics: ['UI/UX', 'Figma', 'Design System'],
  },
];

const FALLBACK_CATEGORIES = [
  'Lập trình web',
  'Trí tuệ nhân tạo (AI)',
  'Khoa học dữ liệu',
  'Thiết kế UI/UX & Sản phẩm số',
  'Lập trình di động',
  'DevOps & Cloud',
];

const POPULAR_TOPICS = [
  'React',
  'Next.js',
  'TypeScript',
  'Node.js',
  'Python',
  'Machine Learning',
  'SQL',
  'Docker',
  'Figma',
  'Java',
];

const LEVEL_OPTIONS: Array<{
  value: LearningLevel;
  title: string;
  desc: string;
}> = [
  {
    value: 'BEGINNER',
    title: 'Người mới bắt đầu',
    desc: 'Bắt đầu từ kiến thức nền tảng vững chắc, từng bước dễ hiểu.',
  },
  {
    value: 'INTERMEDIATE',
    title: 'Đã có nền tảng',
    desc: 'Đã biết cơ bản, tập trung vào dự án thực tế & kỹ thuật nâng cao.',
  },
  {
    value: 'ADVANCED',
    title: 'Nâng cao chuyên sâu',
    desc: 'Tối ưu kiến trúc hệ thống, hiệu năng và chuyên môn sâu.',
  },
];

const MAX_COURSE_PRESETS = [4, 6, 8, 10];
const WEEKLY_HOURS_PRESETS = [4, 6, 10, 15, 20];

interface RoadmapGeneratorWizardProps {
  existingPath?: SavedLearningPath | null;
  profileContext?: LearningPathProfileContext | null;
  previewPath: LearningPathPreview | null;
  isGenerating: boolean;
  isSaving: boolean;
  error: string | null;
  /** Optional initial step for SSR/unit tests. */
  initialStep?: 1 | 2 | 3;
  onGeneratePreview: (input: GenerateLearningPathInput) => Promise<LearningPathPreview | null>;
  onGenerateAutoFromHistory?: (
    options?: AutoPathFromHistoryOptions
  ) => Promise<LearningPathPreview | null>;
  onConfirmAndSave: (
    input: GenerateLearningPathInput,
    preview: LearningPathPreview
  ) => Promise<SavedLearningPath | null>;
  onClearPreview: () => void;
  onCancel?: () => void;
}

export function RoadmapGeneratorWizard({
  existingPath = null,
  profileContext = null,
  previewPath,
  isGenerating,
  isSaving,
  error,
  initialStep,
  onGeneratePreview,
  onGenerateAutoFromHistory,
  onConfirmAndSave,
  onClearPreview,
  onCancel,
}: RoadmapGeneratorWizardProps) {
  const [wizardStep, setWizardStep] = useState<1 | 2 | 3>(
    initialStep ?? (previewPath ? 3 : 1)
  );
  const [isAutoHistoryPreview, setIsAutoHistoryPreview] = useState<boolean>(false);

  const [targetGoal, setTargetGoal] = useState<string>(existingPath?.target_goal || '');
  const [selectedCategories, setSelectedCategories] = useState<string[]>(
    existingPath?.preferred_category_names || []
  );
  const [selectedTopics, setSelectedTopics] = useState<string[]>(
    existingPath?.preferred_topics || []
  );
  const [customTopicInput, setCustomTopicInput] = useState('');

  // Auto-detect level from profileContext unless the learner manually overrides it
  const [manualLevel, setManualLevel] = useState<LearningLevel | null>(null);
  const currentLevel: LearningLevel =
    manualLevel ??
    profileContext?.recommendedStartLevel ??
    existingPath?.current_level ??
    'BEGINNER';

  const [weeklyHours, setWeeklyHours] = useState<number>(existingPath?.weekly_hours || 6);
  const [maxCourses, setMaxCourses] = useState<number>(
    existingPath?.total_courses && existingPath.total_courses >= 2 && existingPath.total_courses <= 15
      ? existingPath.total_courses
      : 6
  );

  const [availableCategories, setAvailableCategories] = useState<string[]>(FALLBACK_CATEGORIES);
  const [localValidationError, setLocalValidationError] = useState<string | null>(null);

  // Load live public category names for chips (non-blocking)
  useEffect(() => {
    let active = true;
    categoryService
      .getCategories({ page: 1, limit: 20 })
      .then((res) => {
        if (!active || !res.success) return;
        const cats = (res.data?.categories || [])
          .map((c) => c.name?.trim())
          .filter((name): name is string => Boolean(name));
        if (cats.length > 0) {
          setAvailableCategories(Array.from(new Set(cats)));
        }
      })
      .catch(() => {
        // Fallback categories already loaded
      });
    return () => {
      active = false;
    };
  }, []);

  const toggleCategory = (cat: string) => {
    setLocalValidationError(null);
    setSelectedCategories((prev) => {
      if (prev.includes(cat)) return prev.filter((c) => c !== cat);
      if (prev.length >= 10) return prev;
      return [...prev, cat];
    });
  };

  const toggleTopic = (topic: string) => {
    setLocalValidationError(null);
    setSelectedTopics((prev) => {
      if (prev.includes(topic)) return prev.filter((t) => t !== topic);
      if (prev.length >= 10) return prev;
      return [...prev, topic];
    });
  };

  const handleAddCustomTopic = () => {
    const clean = customTopicInput.trim().slice(0, 100);
    if (!clean) return;
    if (!selectedTopics.includes(clean) && selectedTopics.length < 10) {
      setSelectedTopics((prev) => [...prev, clean]);
    }
    setCustomTopicInput('');
    setLocalValidationError(null);
  };

  const applyPreset = (preset: (typeof GOAL_PRESETS)[number]) => {
    setTargetGoal(preset.goal);
    setSelectedTopics((prev) => Array.from(new Set([...preset.topics, ...prev])).slice(0, 10));
    setLocalValidationError(null);
  };

  const buildCustomPayload = (): GenerateLearningPathInput => ({
    target_goal: targetGoal.trim() ? targetGoal.trim().slice(0, 300) : null,
    preferred_category_names: selectedCategories,
    preferred_topics: selectedTopics,
    current_level: currentLevel,
    weekly_hours: Math.min(60, Math.max(1, Number(weeklyHours) || 6)),
    max_courses: Math.min(15, Math.max(2, Math.round(Number(maxCourses) || 6))),
  });

  const handleAutoPathFromHistory = async () => {
    if (!onGenerateAutoFromHistory) return;
    setLocalValidationError(null);
    setIsAutoHistoryPreview(true);
    const res = await onGenerateAutoFromHistory({
      weekly_hours: Math.min(60, Math.max(1, Number(weeklyHours) || 6)),
      max_courses: Math.min(15, Math.max(2, Math.round(Number(maxCourses) || 6))),
    });
    if (res) {
      setWizardStep(3);
    }
  };

  const handleTriggerPreview = async () => {
    setLocalValidationError(null);
    setIsAutoHistoryPreview(false);
    const payload = buildCustomPayload();
    const res = await onGeneratePreview(payload);
    if (res) {
      setWizardStep(3);
    }
  };

  const handleSavePreview = async () => {
    if (!previewPath) return;
    const isProfileGuided =
      isAutoHistoryPreview ||
      previewPath.strategy_used === 'profile_guided_path' ||
      !previewPath.target_goal;

    const saveInput: GenerateLearningPathInput = isProfileGuided
      ? {
          target_goal: null,
          preferred_category_names: previewPath.preferred_category_names || [],
          preferred_topics: previewPath.preferred_topics || [],
          current_level: previewPath.current_level || currentLevel,
          weekly_hours: previewPath.weekly_hours || weeklyHours,
          max_courses: Math.min(15, Math.max(2, Math.round(Number(maxCourses) || 6))),
        }
      : buildCustomPayload();

    await onConfirmAndSave(saveInput, previewPath);
  };

  const isPreviewAutoGuided = Boolean(
    previewPath &&
      (previewPath.strategy_used === 'profile_guided_path' || !previewPath.target_goal)
  );

  return (
    <section
      aria-label="Trình tạo lộ trình học AI"
      className="rounded-2xl bg-white dark:bg-[#1d1926] border border-[#f1ebff] dark:border-[#2f2742] shadow-sm overflow-hidden"
    >
      {/* Wizard Top Banner */}
      <div className="bg-gradient-to-r from-[#4F46E5] via-[#6366F1] to-[#7240b8] p-5 sm:p-6 text-white">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-start gap-3">
            <div className="w-11 h-11 rounded-2xl bg-white/15 backdrop-blur-md flex items-center justify-center shrink-0">
              <Sparkles className="w-5 h-5 text-white" />
            </div>
            <div>
              <h2 className="text-lg sm:text-xl font-extrabold tracking-tight">
                {existingPath
                  ? 'Thiết kế lộ trình học AI mới'
                  : 'Xây dựng lộ trình học cá nhân hóa với AI'}
              </h2>
              <p className="text-xs sm:text-sm text-white/90 mt-0.5">
                AI phân tích mục tiêu nghề nghiệp, lịch sử học tập và quỹ thời gian để sắp xếp thứ tự khóa học tối ưu nhất cho bạn.
              </p>
            </div>
          </div>

          {onCancel && (
            <button
              type="button"
              onClick={() => {
                onClearPreview();
                onCancel();
              }}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-white/15 hover:bg-white/25 text-white text-xs font-semibold shrink-0 cursor-pointer self-start sm:self-center"
            >
              <X className="w-4 h-4" />
              <span>Quay lại lộ trình hiện tại</span>
            </button>
          )}
        </div>

        {/* 3-Step Indicator */}
        <div className="grid grid-cols-3 gap-2 mt-5">
          {[
            { num: 1 as const, label: '1. Mục tiêu & Chủ đề' },
            { num: 2 as const, label: '2. Trình độ & Thời gian' },
            { num: 3 as const, label: '3. Xem trước & Lưu' },
          ].map((item) => {
            const active = wizardStep === item.num;
            const passed = wizardStep > item.num;
            return (
              <button
                key={item.num}
                type="button"
                disabled={item.num === 3 && !previewPath}
                onClick={() => {
                  if (item.num < 3 || previewPath) setWizardStep(item.num);
                }}
                className={`px-3 py-2 rounded-xl text-left text-xs font-bold transition-all flex items-center gap-2 ${
                  active
                    ? 'bg-white text-[#4F46E5] shadow-xs'
                    : passed
                    ? 'bg-white/20 text-white hover:bg-white/30 cursor-pointer'
                    : 'bg-white/10 text-white/75 disabled:opacity-60'
                }`}
              >
                <span
                  className={`w-5 h-5 rounded-full flex items-center justify-center text-[10px] shrink-0 ${
                    active
                      ? 'bg-[#4F46E5] text-white'
                      : passed
                      ? 'bg-emerald-400 text-emerald-950'
                      : 'bg-white/20 text-white'
                  }`}
                >
                  {passed ? <Check className="w-3 h-3" /> : item.num}
                </span>
                <span className="truncate">{item.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Error Alert */}
      {(error || localValidationError) && (
        <div className="mx-5 sm:mx-6 mt-5 rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-start gap-2.5 text-xs text-rose-800 dark:text-rose-200">
            <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
            <div>
              <p className="font-bold">Không thể xử lý yêu cầu lộ trình AI</p>
              <p className="mt-0.5">{localValidationError || error}</p>
            </div>
          </div>
          {error && (
            <button
              type="button"
              disabled={isGenerating}
              onClick={() =>
                void (isAutoHistoryPreview
                  ? handleAutoPathFromHistory()
                  : handleTriggerPreview())
              }
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold shrink-0 cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              <span>Thử lại</span>
            </button>
          )}
        </div>
      )}

      {/* Wizard Content Body */}
      <div className="p-5 sm:p-6">
        {/* STEP 1: Quick 1-Click History Card + Goal & Topics */}
        {wizardStep === 1 && (
          <div className="space-y-6">
            {/* Feature A — 1-Click Auto Path From Learning History */}
            {profileContext?.hasLearningHistory ? (
              <div className="rounded-2xl bg-gradient-to-r from-indigo-50 via-blue-50/70 to-sky-50 dark:from-indigo-950/50 dark:via-[#211b36] dark:to-sky-950/30 border border-indigo-200 dark:border-indigo-800/60 p-4 sm:p-5 flex flex-col lg:flex-row lg:items-center justify-between gap-4 shadow-2xs">
                <div className="flex items-start gap-3.5 min-w-0">
                  <div className="w-10 h-10 rounded-xl bg-[#4F46E5] text-white flex items-center justify-center shrink-0 shadow-xs">
                    <Wand2 className="w-5 h-5" />
                  </div>
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="text-xs sm:text-sm font-extrabold text-[#1c192c] dark:text-[#f4eeff]">
                        Tạo nhanh 1 chạm từ lịch sử học tập của bạn
                      </span>
                      <span className="px-2 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-900/60 text-[#4F46E5] dark:text-[#a5b4fc] text-[10px] font-bold tabular-nums">
                        {profileContext.completedCoursesCount} đã hoàn thành •{' '}
                        {profileContext.inProgressCoursesCount} đang học
                      </span>
                    </div>

                    <p className="text-xs text-[#4b4452] dark:text-[#cdc3d4] leading-relaxed">
                      {profileContext.detectionReason}
                    </p>

                    {profileContext.topCategories.length > 0 && (
                      <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                        <span className="text-[11px] font-semibold text-[#635a72] dark:text-[#a9a0b2]">
                          Chủ đề nổi bật:
                        </span>
                        {profileContext.topCategories.map((cat) => (
                          <span
                            key={cat}
                            className="px-2 py-0.5 rounded-md bg-white/80 dark:bg-[#17141f] border border-indigo-200/80 dark:border-indigo-800/60 text-[#4F46E5] dark:text-[#a5b4fc] text-[11px] font-semibold"
                          >
                            {cat}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={isGenerating || !onGenerateAutoFromHistory}
                  onClick={() => void handleAutoPathFromHistory()}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] disabled:opacity-60 text-white text-xs sm:text-sm font-bold shadow-sm transition-all shrink-0 cursor-pointer whitespace-nowrap"
                >
                  {isGenerating && isAutoHistoryPreview ? (
                    <>
                      <Loader2 className="w-4 h-4 animate-spin" />
                      <span>AI đang phân tích lịch sử...</span>
                    </>
                  ) : (
                    <span>✨ AI tự đề xuất theo lịch sử học của tôi</span>
                  )}
                </button>
              </div>
            ) : profileContext && !profileContext.hasLearningHistory ? (
              <div className="rounded-2xl bg-slate-50 dark:bg-[#17141f] border border-slate-200/80 dark:border-[#2f2742] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div className="flex items-start gap-2.5 text-xs text-[#635a72] dark:text-[#a9a0b2]">
                  <Info className="w-4 h-4 text-slate-400 shrink-0 mt-0.5" />
                  <div>
                    <p className="font-bold text-[#4b4452] dark:text-[#cdc3d4]">
                      Gợi ý tự động từ lịch sử học tập chưa được mở khóa
                    </p>
                    <p className="mt-0.5">
                      Hãy đăng ký, hoàn thành hoặc đánh giá ít nhất 1 khóa học để mở khóa nút tạo lộ trình 1 chạm theo lịch sử. Hiện tại bạn có thể nhập mục tiêu bên dưới để AI xây dựng lộ trình ngay!
                    </p>
                  </div>
                </div>
                <button
                  type="button"
                  disabled
                  className="px-3.5 py-2 rounded-xl bg-slate-200/80 dark:bg-[#2b2438] text-slate-500 dark:text-slate-400 text-xs font-semibold cursor-not-allowed shrink-0"
                >
                  ✨ AI tự đề xuất theo lịch sử học của tôi
                </button>
              </div>
            ) : null}

            {/* Manual Goal Input & Presets */}
            <div>
              <div className="flex items-center justify-between mb-1.5">
                <label
                  htmlFor="roadmap-target-goal"
                  className="text-xs sm:text-sm font-bold text-[#1c192c] dark:text-[#f4eeff]"
                >
                  Hoặc nhập mục tiêu nghề nghiệp / kỹ năng bạn muốn chinh phục
                </label>
                <span className="text-[11px] text-[#7c7483] tabular-nums">
                  {targetGoal.length}/300
                </span>
              </div>
              <textarea
                id="roadmap-target-goal"
                rows={3}
                maxLength={300}
                value={targetGoal}
                onChange={(e) => {
                  setTargetGoal(e.target.value);
                  setLocalValidationError(null);
                }}
                placeholder="Ví dụ: Trở thành Fullstack React & Node.js Developer trong 6 tháng tới..."
                className="w-full p-3.5 rounded-xl border border-[#e6dffa] dark:border-[#352e43] bg-[#fdfbff] dark:bg-[#17141f] text-xs sm:text-sm text-[#1c192c] dark:text-[#f4eeff] focus:outline-none focus:ring-2 focus:ring-[#4F46E5]"
              />

              {/* Career Goal Presets */}
              <div className="mt-3">
                <p className="text-[11px] font-semibold text-[#635a72] dark:text-[#a9a0b2] mb-2">
                  Hoặc chọn nhanh một mục tiêu phổ biến:
                </p>
                <div className="flex flex-wrap gap-2">
                  {GOAL_PRESETS.map((preset) => (
                    <button
                      key={preset.label}
                      type="button"
                      onClick={() => applyPreset(preset)}
                      className="px-3 py-1.5 rounded-full text-xs font-semibold border border-[#e5daf7] dark:border-[#352e43] bg-[#f8f5ff] dark:bg-[#251f33] text-[#4F46E5] dark:text-[#a5b4fc] hover:bg-[#ebe5ff] dark:hover:bg-[#312845] transition-colors cursor-pointer"
                    >
                      {preset.label}
                    </button>
                  ))}
                </div>
              </div>
            </div>

            {/* Optional Categories */}
            <div>
              <p className="text-xs sm:text-sm font-bold text-[#1c192c] dark:text-[#f4eeff] mb-2">
                Chuyên ngành ưu tiên (tuỳ chọn, tối đa 10)
              </p>
              <div className="flex flex-wrap gap-2">
                {availableCategories.map((cat) => {
                  const selected = selectedCategories.includes(cat);
                  return (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => toggleCategory(cat)}
                      className={`px-3 py-1.5 rounded-xl text-xs font-semibold border transition-all cursor-pointer ${
                        selected
                          ? 'bg-[#4F46E5] text-white border-[#4F46E5] shadow-2xs'
                          : 'bg-white dark:bg-[#17141f] text-[#4b4452] dark:text-[#cdc3d4] border-[#e6dffa] dark:border-[#352e43] hover:border-[#4F46E5]'
                      }`}
                    >
                      {cat}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Optional Technology Topics */}
            <div>
              <p className="text-xs sm:text-sm font-bold text-[#1c192c] dark:text-[#f4eeff] mb-2">
                Chủ đề / Công nghệ quan tâm (tuỳ chọn, tối đa 10)
              </p>
              <div className="flex flex-wrap gap-1.5 mb-2.5">
                {POPULAR_TOPICS.map((topic) => {
                  const selected = selectedTopics.includes(topic);
                  return (
                    <button
                      key={topic}
                      type="button"
                      onClick={() => toggleTopic(topic)}
                      className={`px-2.5 py-1 rounded-lg text-xs font-semibold border transition-all cursor-pointer ${
                        selected
                          ? 'bg-[#7240b8] text-white border-[#7240b8]'
                          : 'bg-[#f8f7ff] dark:bg-[#17141f] text-[#4b4452] dark:text-[#cdc3d4] border-[#e6dffa] dark:border-[#352e43] hover:border-[#7240b8]'
                      }`}
                    >
                      #{topic}
                    </button>
                  );
                })}
              </div>

              {/* Custom topic input */}
              <div className="flex items-center gap-2 max-w-md">
                <input
                  type="text"
                  maxLength={100}
                  value={customTopicInput}
                  onChange={(e) => setCustomTopicInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddCustomTopic();
                    }
                  }}
                  placeholder="Thêm công nghệ khác (VD: Spring Boot, AWS...)"
                  className="flex-1 h-9 px-3 rounded-xl border border-[#e6dffa] dark:border-[#352e43] bg-[#fdfbff] dark:bg-[#17141f] text-xs"
                />
                <button
                  type="button"
                  onClick={handleAddCustomTopic}
                  className="h-9 px-3 rounded-xl border border-[#e6dffa] dark:border-[#352e43] bg-[#f7f1ff] dark:bg-[#2b2438] text-[#4F46E5] dark:text-[#a5b4fc] text-xs font-bold inline-flex items-center gap-1 cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" />
                  <span>Thêm</span>
                </button>
              </div>

              {selectedTopics.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-2.5">
                  {selectedTopics.map((topic) => (
                    <span
                      key={topic}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950/60 text-[#4F46E5] dark:text-[#a5b4fc] text-[11px] font-bold"
                    >
                      <span>{topic}</span>
                      <button
                        type="button"
                        onClick={() => toggleTopic(topic)}
                        aria-label={`Xóa chủ đề ${topic}`}
                        className="hover:text-rose-600 cursor-pointer"
                      >
                        <X className="w-3 h-3" />
                      </button>
                    </span>
                  ))}
                </div>
              )}
            </div>

            <div className="pt-4 border-t border-[#f1ebff] dark:border-[#2f2742] flex justify-end">
              <button
                type="button"
                onClick={() => setWizardStep(2)}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs sm:text-sm font-bold shadow-xs cursor-pointer"
              >
                <span>Tiếp tục: Trình độ &amp; Thời gian</span>
                <ArrowRight className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}

        {/* STEP 2: Trình độ (Auto-Detected) & Quỹ thời gian */}
        {wizardStep === 2 && (
          <div className="space-y-6">
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <p className="text-xs sm:text-sm font-bold text-[#1c192c] dark:text-[#f4eeff]">
                  Trình độ xuất phát của bạn
                </p>
                {profileContext?.recommendedStartLevel && (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-950/60 text-[#4F46E5] dark:text-[#a5b4fc] text-[11px] font-bold">
                    <Sparkles className="w-3 h-3" />
                    <span>AI gợi ý từ lịch sử</span>
                  </span>
                )}
              </div>

              {/* Feature B — Detection Reason Explanation Banner */}
              {profileContext?.detectionReason && (
                <div className="mb-3 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/30 border border-indigo-200/80 dark:border-indigo-800/50 px-3.5 py-2.5 flex items-start gap-2 text-xs text-indigo-950 dark:text-indigo-200">
                  <Sparkles className="w-4 h-4 text-[#4F46E5] dark:text-[#a5b4fc] shrink-0 mt-0.5" />
                  <p>{profileContext.detectionReason}</p>
                </div>
              )}

              <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                {LEVEL_OPTIONS.map((opt) => {
                  const selected = currentLevel === opt.value;
                  const isAiSuggested = profileContext?.recommendedStartLevel === opt.value;
                  return (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setManualLevel(opt.value)}
                      className={`p-4 rounded-xl border text-left transition-all cursor-pointer ${
                        selected
                          ? 'bg-indigo-50/70 dark:bg-indigo-950/40 border-[#4F46E5] ring-2 ring-[#4F46E5]/15'
                          : 'bg-[#fdfbff] dark:bg-[#17141f] border-[#e6dffa] dark:border-[#352e43] hover:border-[#4F46E5]/60'
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs sm:text-sm font-bold text-[#1c192c] dark:text-[#f4eeff]">
                          {opt.title}
                        </span>
                        {selected && <Check className="w-4 h-4 text-[#4F46E5] shrink-0" />}
                      </div>
                      {isAiSuggested && (
                        <span className="inline-flex items-center gap-1 mt-1.5 px-2 py-0.5 rounded-full bg-[#4F46E5]/10 text-[#4F46E5] dark:text-[#a5b4fc] text-[10px] font-bold">
                          AI gợi ý từ lịch sử
                        </span>
                      )}
                      <p className="text-[11px] text-[#635a72] dark:text-[#a9a0b2] mt-1.5 leading-relaxed">
                        {opt.desc}
                      </p>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              {/* Weekly Hours */}
              <div className="p-4 rounded-xl bg-[#fdfbff] dark:bg-[#17141f] border border-[#e6dffa] dark:border-[#352e43] space-y-3">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="roadmap-weekly-hours"
                    className="text-xs font-bold text-[#1c192c] dark:text-[#f4eeff]"
                  >
                    Quỹ thời gian học mỗi tuần
                  </label>
                  <span className="px-2.5 py-0.5 rounded-full bg-indigo-100 dark:bg-indigo-950/60 text-[#4F46E5] dark:text-[#a5b4fc] text-xs font-extrabold tabular-nums">
                    {weeklyHours} giờ / tuần
                  </span>
                </div>
                <input
                  id="roadmap-weekly-hours"
                  type="range"
                  min={1}
                  max={60}
                  step={1}
                  value={weeklyHours}
                  onChange={(e) => setWeeklyHours(Number(e.target.value))}
                  className="w-full accent-[#4F46E5]"
                />
                <div className="flex flex-wrap gap-1.5">
                  {WEEKLY_HOURS_PRESETS.map((hrs) => (
                    <button
                      key={hrs}
                      type="button"
                      onClick={() => setWeeklyHours(hrs)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                        weeklyHours === hrs
                          ? 'bg-[#4F46E5] text-white border-[#4F46E5]'
                          : 'bg-white dark:bg-[#1d1926] text-[#635a72] dark:text-[#cdc3d4] border-[#e6dffa] dark:border-[#352e43]'
                      }`}
                    >
                      {hrs}h/tuần
                    </button>
                  ))}
                </div>
              </div>

              {/* Max Courses */}
              <div className="p-4 rounded-xl bg-[#fdfbff] dark:bg-[#17141f] border border-[#e6dffa] dark:border-[#352e43] space-y-3">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="roadmap-max-courses"
                    className="text-xs font-bold text-[#1c192c] dark:text-[#f4eeff]"
                  >
                    Số khóa học tối đa trong lộ trình (2 – 15)
                  </label>
                  <span className="px-2.5 py-0.5 rounded-full bg-purple-100 dark:bg-purple-950/60 text-[#7240b8] dark:text-[#c4a6ff] text-xs font-extrabold tabular-nums">
                    {maxCourses} khóa học
                  </span>
                </div>
                <input
                  id="roadmap-max-courses"
                  type="range"
                  min={2}
                  max={15}
                  step={1}
                  value={maxCourses}
                  onChange={(e) => setMaxCourses(Number(e.target.value))}
                  className="w-full accent-[#7240b8]"
                />
                <div className="flex flex-wrap gap-1.5">
                  {MAX_COURSE_PRESETS.map((count) => (
                    <button
                      key={count}
                      type="button"
                      onClick={() => setMaxCourses(count)}
                      className={`px-2.5 py-1 rounded-lg text-[11px] font-semibold border cursor-pointer ${
                        maxCourses === count
                          ? 'bg-[#7240b8] text-white border-[#7240b8]'
                          : 'bg-white dark:bg-[#1d1926] text-[#635a72] dark:text-[#cdc3d4] border-[#e6dffa] dark:border-[#352e43]'
                      }`}
                    >
                      {count} khóa
                    </button>
                  ))}
                </div>
              </div>
            </div>

            <div className="pt-4 border-t border-[#f1ebff] dark:border-[#2f2742] flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setWizardStep(1)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#e6dffa] dark:border-[#352e43] text-xs font-semibold text-[#4b4452] dark:text-[#cdc3d4] hover:bg-[#f7f1ff] dark:hover:bg-[#221d2d] cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Quay lại Bước 1</span>
              </button>

              <button
                type="button"
                disabled={isGenerating}
                onClick={() => void handleTriggerPreview()}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] disabled:opacity-60 text-white text-xs sm:text-sm font-bold shadow-sm cursor-pointer"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>AI đang phân tích &amp; xây dựng lộ trình...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="w-4 h-4" />
                    <span>Tạo xem trước Lộ trình AI</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}

        {/* STEP 3: Preview Generated Path & Save */}
        {wizardStep === 3 && previewPath && (
          <div className="space-y-6">
            {/* Step 3 Auto-History Strategy Clarity Banner */}
            {isPreviewAutoGuided && (
              <div className="rounded-xl bg-gradient-to-r from-indigo-50 to-sky-50 dark:from-indigo-950/40 dark:to-sky-950/30 border border-indigo-200 dark:border-indigo-800/60 px-4 py-3 flex items-center gap-2.5 text-xs sm:text-sm font-bold text-[#4F46E5] dark:text-[#a5b4fc]">
                <Wand2 className="w-4 h-4 shrink-0" />
                <span>
                  Lộ trình AI tổng hợp tự động từ lịch sử học tập &amp; sở thích của bạn
                </span>
              </div>
            )}

            {/* Preview Summary Strip */}
            <div className="grid grid-cols-2 lg:grid-cols-4 gap-3">
              <div className="p-3.5 rounded-xl bg-[#f8f7ff] dark:bg-[#17141f] border border-[#e6dffa] dark:border-[#352e43]">
                <p className="text-[11px] font-semibold text-[#635a72] dark:text-[#a9a0b2] flex items-center gap-1">
                  <BookOpen className="w-3.5 h-3.5 text-[#4F46E5]" />
                  Tổng khóa học
                </p>
                <p className="text-xl font-extrabold text-[#1c192c] dark:text-[#f4eeff] tabular-nums mt-1">
                  {previewPath.total_courses} khóa
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-[#f8f7ff] dark:bg-[#17141f] border border-[#e6dffa] dark:border-[#352e43]">
                <p className="text-[11px] font-semibold text-[#635a72] dark:text-[#a9a0b2] flex items-center gap-1">
                  <Clock className="w-3.5 h-3.5 text-[#7240b8]" />
                  Tổng thời lượng
                </p>
                <p className="text-xl font-extrabold text-[#1c192c] dark:text-[#f4eeff] tabular-nums mt-1">
                  {previewPath.total_estimated_hours} giờ
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-[#f8f7ff] dark:bg-[#17141f] border border-[#e6dffa] dark:border-[#352e43]">
                <p className="text-[11px] font-semibold text-[#635a72] dark:text-[#a9a0b2] flex items-center gap-1">
                  <Target className="w-3.5 h-3.5 text-emerald-600" />
                  Dự kiến hoàn thành
                </p>
                <p className="text-xl font-extrabold text-emerald-700 dark:text-emerald-400 tabular-nums mt-1">
                  ~{previewPath.estimated_weeks} tuần
                </p>
              </div>

              <div className="p-3.5 rounded-xl bg-[#f8f7ff] dark:bg-[#17141f] border border-[#e6dffa] dark:border-[#352e43]">
                <p className="text-[11px] font-semibold text-[#635a72] dark:text-[#a9a0b2] flex items-center gap-1">
                  <Layers className="w-3.5 h-3.5 text-sky-600" />
                  Tổng học phí ước tính
                </p>
                <p className="text-xl font-extrabold text-[#4F46E5] dark:text-[#a5b4fc] tabular-nums mt-1">
                  {formatPathPriceVnd(previewPath.total_estimated_price)}
                </p>
              </div>
            </div>

            {/* Milestones Overview */}
            {previewPath.milestones.length > 0 && (
              <div className="space-y-2">
                <p className="text-xs font-bold uppercase tracking-wider text-[#635a72] dark:text-[#a9a0b2]">
                  Cấu trúc giai đoạn ({previewPath.milestones.length} chặng) • Trình độ xuất phát:{' '}
                  {getLearningLevelLabel(previewPath.current_level)}
                </p>
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {previewPath.milestones.map((m) => (
                    <div
                      key={m.stage_index}
                      className="p-3.5 rounded-xl bg-white dark:bg-[#17141f] border border-[#f1ebff] dark:border-[#2f2742]"
                    >
                      <p className="text-xs font-bold text-[#4F46E5] dark:text-[#a5b4fc]">
                        {m.stage_label}
                      </p>
                      <p className="text-[11px] text-[#635a72] dark:text-[#a9a0b2] mt-1 tabular-nums">
                        {m.course_count} khóa • {m.estimated_hours} giờ (~{m.estimated_weeks} tuần)
                      </p>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Preview Step Cards */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              {previewPath.steps.map((step) => (
                <RoadmapStepCard
                  key={`${step.step_order}-${step.course_id}`}
                  step={step}
                  isPreview
                />
              ))}
            </div>

            {/* Save & Apply CTA */}
            <div className="pt-4 border-t border-[#f1ebff] dark:border-[#2f2742] flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                disabled={isSaving}
                onClick={() => setWizardStep(1)}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#e6dffa] dark:border-[#352e43] text-xs font-semibold text-[#4b4452] dark:text-[#cdc3d4] hover:bg-[#f7f1ff] dark:hover:bg-[#221d2d] cursor-pointer"
              >
                <ArrowLeft className="w-4 h-4" />
                <span>Chỉnh sửa mục tiêu</span>
              </button>

              <button
                type="button"
                disabled={isSaving}
                onClick={() => void handleSavePreview()}
                className="inline-flex items-center gap-2 px-6 py-2.5 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] disabled:opacity-60 text-white text-xs sm:text-sm font-bold shadow-sm cursor-pointer"
              >
                {isSaving ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Đang lưu lộ trình...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4" />
                    <span>Lưu &amp; Áp dụng lộ trình này</span>
                  </>
                )}
              </button>
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
