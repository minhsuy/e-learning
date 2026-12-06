import { ApiResponse, AppApiError } from './api';
import { StreakActivityUpdatePayload } from './gamification';
/**
 * TMDEMY — Coding Exercise & AI Socratic Code Mentor API Contract Types
 * Sources of Truth: api/CODING_EXERCISE_API.md, api/coding_mentor_api.md
 */

import {
  CodingExercise,
  CodingTestCase,
  CodingExecutionContract,
  AiAssessmentDifficulty,
  AiProgrammingLanguage,
} from './ai-assessment';

export * from './ai-assessment';

export interface CreateCodingExerciseDto {
  lessonId: string;
  title: string;
  slug?: string;
  description?: string;
  programmingLanguage: AiProgrammingLanguage | string;
  difficulty: AiAssessmentDifficulty;
  starterCode: string;
  referenceSolution?: string;
  executionContract?: CodingExecutionContract;
  timeLimit?: number;
  memoryLimit?: number;
  order?: number;
  testCases?: CodingTestCase[];
}

export interface UpdateCodingExerciseDto {
  title?: string;
  slug?: string;
  description?: string;
  programmingLanguage?: AiProgrammingLanguage | string;
  difficulty?: AiAssessmentDifficulty;
  starterCode?: string;
  referenceSolution?: string;
  executionContract?: CodingExecutionContract;
  timeLimit?: number;
  memoryLimit?: number;
  order?: number;
  testCases?: CodingTestCase[];
}

export interface CodingExerciseResponse {
  success: boolean;
  statusCode?: number;
  message?: string;
  data: CodingExercise;
}

export interface CodingExercisesListResponse {
  success: boolean;
  statusCode?: number;
  message?: string;
  data: CodingExercise[];
}

export interface PublishCodingExerciseResponse {
  success: boolean;
  statusCode?: number;
  message: string;
  data: {
    id: string;
    _id?: string;
    status: 'PUBLISHED';
    publishedRevisionId?: string;
    version?: number;
    verification?: {
      score?: number;
      passRate?: number;
      passedTests?: number;
      totalTests?: number;
    };
  };
}

export interface UnpublishCodingExerciseResponse {
  success: boolean;
  statusCode?: number;
  message: string;
  data: {
    id: string;
    _id?: string;
    status: 'DRAFT';
  };
}

export interface DeleteCodingExerciseResponse {
  success: boolean;
  statusCode?: number;
  message: string;
}

export interface TestCaseExecutionResult {
  testCaseId?: string;
  order?: number;
  weight?: number;
  isHidden?: boolean;
  status: string;
  executionTimeMs?: number;
  actualOutput?: unknown;
  expectedOutput?: unknown;
  stdout?: string;
  errorMessage?: string;
  comparisonReason?: string;
}

export interface RunCodeResultData {
  status: string;
  passedTests: number;
  totalTests: number;
  score: number;
  maxScore: number;
  totalExecutionTimeMs: number;
  executionTime?: number | null;
  results: TestCaseExecutionResult[];
  compilationError?: string | null;
  infrastructureError?: string | null;
  errorMessage?: string | null;
}

export interface RunCodeResponse {
  success: boolean;
  statusCode?: number;
  message?: string;
  data: RunCodeResultData;
}

export interface CodingSubmissionRewards {
  codingXpAwarded: number;
  dailyStreakXpAwarded: number;
  totalXpAwarded: number;
}

export interface CodingSubmissionCompletion {
  isFirstCompletion: boolean;
  totalAttempts: number;
  bestScore: number;
}

export interface CodingSubmissionItem {
  id: string;
  _id?: string;
  exerciseId?: string;
  status: string;
  score: number;
  maxScore: number;
  passedTests: number;
  totalTests: number;
  passRate: number;
  totalExecutionTimeMs?: number;
  executionTime?: number | null;
  sourceCode?: string;
  awardedXp?: number;
  rewards?: CodingSubmissionRewards | null;
  completion?: CodingSubmissionCompletion | null;
  compilationError?: string | null;
  infrastructureError?: string | null;
  errorMessage?: string | null;
  streak?: StreakActivityUpdatePayload | null;
  createdAt: string;
  updatedAt?: string;
  results?: TestCaseExecutionResult[];
}

export type CodingSubmissionDetail = CodingSubmissionItem;

export interface SubmitCodeResponse {
  success: boolean;
  statusCode?: number;
  message?: string;
  data: CodingSubmissionItem;
}

export interface CodingSubmissionsListResponse {
  success: boolean;
  statusCode?: number;
  message?: string;
  data:
    | {
        items: CodingSubmissionItem[];
        total: number;
        page: number;
        limit: number;
        totalPages: number;
      }
    | CodingSubmissionItem[];
}

export interface LessonCodingProgressItem {
  exerciseId: string;
  title: string;
  difficulty: AiAssessmentDifficulty | string;
  order?: number;
  completed: boolean;
  completedAt?: string | null;
  bestScore?: number;
  totalAttempts?: number;
  xpAwarded?: number;
}

export interface LessonCodingProgressData {
  lessonId: string;
  userId?: string;
  totalExercises: number;
  completedExercises: number;
  completionPercentage: number;
  exercises: LessonCodingProgressItem[];
}

export interface LessonCodingProgressResponse {
  success: boolean;
  statusCode?: number;
  message?: string;
  data: LessonCodingProgressData;
}

// ============================================================================
// AI Socratic Code Mentor V1 Types (`api/coding_mentor_api.md`)
// ============================================================================

export type CodingMentorMode = 'SOCRATIC_DEBUG' | 'CLEAN_CODE_REVIEW';

export type SocraticErrorCategory =
  | 'ALGORITHMIC_COMPLEXITY'
  | 'LOGIC_EDGE_CASE'
  | 'RUNTIME_BUG'
  | 'SYNTAX_ERROR';

export interface CodingMentorBonusXp {
  eligible: boolean;
  awarded: number;
  alreadyClaimed: boolean;
  reason?: string;
}

export interface CodingMentorMeta {
  modelId: string;
  promptVersion: string;
  latencyMs: number;
  createdAt: string;
  dailyQuotaUsed: number;
  dailyQuotaLimit: number;
}

export interface SocraticDebugDiagnosis {
  summary: string;
  errorCategory: SocraticErrorCategory;
  suspectedArea: {
    lineRange: string;
    construct: string;
  };
}

export interface SocraticDebugComplexity {
  currentTime: string;
  currentSpace: string;
  targetTime: string;
  targetSpace: string;
}

export interface SocraticDebugFeedback {
  id: string;
  submissionId: string;
  exerciseId: string;
  cached: boolean;
  mode: 'SOCRATIC_DEBUG';
  diagnosis: SocraticDebugDiagnosis;
  socraticQuestions: string[];
  nextStepHint: string;
  complexity: SocraticDebugComplexity;
  bonusXp: CodingMentorBonusXp;
  meta: CodingMentorMeta;
}

export interface CleanCodeScorecard {
  cleanCodeScore: number;
  maxScore: number;
  isOptimalComplexity: boolean;
  estimatedTimeComplexity: string;
  estimatedSpaceComplexity: string;
  summary: string;
}

export interface CleanCodeRefactoringSuggestion {
  title: string;
  detail: string;
  lineRange: string;
}

export interface CleanCodeReviewFeedback {
  id: string;
  submissionId: string;
  exerciseId: string;
  cached: boolean;
  mode: 'CLEAN_CODE_REVIEW';
  scorecard: CleanCodeScorecard;
  strengths: string[];
  refactoringSuggestions: CleanCodeRefactoringSuggestion[];
  bonusXp: CodingMentorBonusXp;
  meta: CodingMentorMeta;
}

export type CodingMentorFeedback = SocraticDebugFeedback | CleanCodeReviewFeedback;

export type AiMentorFeedbackResponse = ApiResponse<CodingMentorFeedback | null>;

// ============================================================================
// Shared Coding Studio & AI Mentor Helpers
// ============================================================================

/**
 * Resolves the canonical lessonId attached to a coding exercise (supports both
 * flat `lessonId` and nested `lesson.id` API payload shapes).
 */
export function getCodingExerciseLessonId(
  exercise?: Pick<CodingExercise, 'lessonId' | 'lesson'> | null
): string | null {
  if (!exercise) return null;
  const raw = exercise.lessonId ?? exercise.lesson?.id ?? null;
  if (!raw) return null;
  const trimmed = String(raw).trim();
  return trimmed.length > 0 ? trimmed : null;
}

/**
 * Strictly scopes a list of coding exercises to a target `lessonId`.
 * When `lessonId` is provided, NEVER falls back to exercises belonging to other lessons.
 */
export function filterExercisesByLesson<
  T extends Pick<CodingExercise, 'lessonId' | 'lesson'>,
>(exercises: T[], lessonId?: string | null): T[] {
  const normalizedLessonId = String(lessonId || '').trim();
  if (!normalizedLessonId) {
    return exercises;
  }
  return exercises.filter((ex) => getCodingExerciseLessonId(ex) === normalizedLessonId);
}

/**
 * Normalizes both backend `ACCEPTED` and legacy `PASSED` verdict statuses.
 */
export function isAcceptedStatus(status?: string | null): boolean {
  const normalized = String(status || '').trim().toUpperCase();
  return normalized === 'ACCEPTED' || normalized === 'PASSED';
}

/**
 * Returns true if the submission status is eligible for AI Mentor review
 * (excludes PENDING, RUNNING, INTERNAL_ERROR).
 */
export function isMentorEligibleStatus(status?: string | null): boolean {
  const normalized = String(status || '').trim().toUpperCase();
  if (!normalized) return false;
  return !['PENDING', 'RUNNING', 'INTERNAL_ERROR'].includes(normalized);
}

/**
 * Extracts total XP awarded from a submission (prefers V2 `rewards.totalXpAwarded`).
 */
export function getSubmissionXpAwarded(sub?: CodingSubmissionItem | null): number {
  if (!sub) return 0;
  if (typeof sub.rewards?.totalXpAwarded === 'number' && sub.rewards.totalXpAwarded > 0) {
    return sub.rewards.totalXpAwarded;
  }
  if (typeof sub.awardedXp === 'number' && sub.awardedXp > 0) {
    return sub.awardedXp;
  }
  return 0;
}

/**
 * Extracts execution time in milliseconds from a submission/run object.
 */
export function getSubmissionExecutionTimeMs(
  sub?: Pick<CodingSubmissionItem, 'executionTime' | 'totalExecutionTimeMs'> | null
): number {
  if (!sub) return 0;
  if (typeof sub.executionTime === 'number' && Number.isFinite(sub.executionTime) && sub.executionTime > 0) {
    return sub.executionTime;
  }
  if (
    typeof sub.totalExecutionTimeMs === 'number' &&
    Number.isFinite(sub.totalExecutionTimeMs) &&
    sub.totalExecutionTimeMs > 0
  ) {
    return sub.totalExecutionTimeMs;
  }
  return 0;
}

export function getSocraticErrorCategoryMeta(category: SocraticErrorCategory): {
  label: string;
  badgeClass: string;
} {
  switch (category) {
    case 'ALGORITHMIC_COMPLEXITY':
      return {
        label: 'Độ phức tạp thuật toán',
        badgeClass:
          'bg-amber-100 dark:bg-amber-950/60 text-amber-800 dark:text-amber-300 border-amber-200 dark:border-amber-800/60',
      };
    case 'LOGIC_EDGE_CASE':
      return {
        label: 'Logic & Trường hợp biên',
        badgeClass:
          'bg-indigo-100 dark:bg-indigo-950/60 text-[#4F46E5] dark:text-[#a5b4fc] border-indigo-200 dark:border-indigo-800/60',
      };
    case 'RUNTIME_BUG':
      return {
        label: 'Lỗi thực thi (Runtime)',
        badgeClass:
          'bg-rose-100 dark:bg-rose-950/60 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800/60',
      };
    case 'SYNTAX_ERROR':
    default:
      return {
        label: 'Lỗi cú pháp (Syntax)',
        badgeClass:
          'bg-orange-100 dark:bg-orange-950/60 text-orange-800 dark:text-orange-300 border-orange-200 dark:border-orange-800/60',
      };
  }
}

/**
 * Translates AI Code Mentor HTTP errors (429 rate-limit/daily quota, 502/503 upstream Gemini,
 * 400, 403, 404) into clear, actionable Vietnamese guidance.
 */
export function normalizeCodingMentorError(
  err: unknown,
  fallback = 'Không thể nhận phản hồi từ AI Code Mentor lúc này. Vui lòng thử lại.'
): string {
  if (err instanceof AppApiError) {
    const rawMsg = String(err.message || '').toLowerCase();
    if (err.statusCode === 429) {
      if (rawMsg.includes('daily') || rawMsg.includes('quota') || rawMsg.includes('ngày')) {
        return 'Bạn đã dùng hết hạn mức gọi AI Code Mentor mới trong hôm nay. Các phản hồi đã lưu trước đó vẫn có thể xem lại miễn phí trong Lịch sử nộp!';
      }
      return 'Bạn đang gửi yêu cầu AI Code Mentor quá nhanh. Vui lòng chờ khoảng 1 phút rồi thử lại nhé.';
    }
    if (err.statusCode === 502 || err.statusCode === 503) {
      return 'Hệ thống AI Gemini đang tạm quá tải hoặc phản hồi chậm (502/503). Bài nộp của bạn đã được lưu — vui lòng nhấn thử lại sau vài giây.';
    }
    if (err.statusCode === 400) {
      return err.message || 'Bài nộp hiện chưa ở trạng thái hợp lệ để AI Code Mentor phân tích.';
    }
    if (err.statusCode === 403) {
      return 'Bạn không có quyền tạo phản hồi AI Mentor cho bài nộp này.';
    }
    if (err.statusCode === 404) {
      return 'Không tìm thấy bài nộp tương ứng cho bài tập lập trình này.';
    }
    if (err.statusCode === 401) {
      return 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại để sử dụng AI Code Mentor.';
    }
    return err.message || fallback;
  }

  if (err instanceof Error && err.message) {
    return err.message;
  }

  return fallback;
}
