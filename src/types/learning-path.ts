import { ApiCourseItem, Course, mapApiCourseToCourse } from '@/types/course';
import { AppApiError } from '@/types/api';

/**
 * TMDEMY — PERSONALIZED LEARNING PATH TYPES (REC-12 / REC-13)
 *
 * Strictly aligned with api/rec12_learning_path_api.md.
 */

export type LearningLevel = 'BEGINNER' | 'INTERMEDIATE' | 'ADVANCED';

export type StepStatus =
  | 'COMPLETED'
  | 'IN_PROGRESS'
  | 'UP_NEXT'
  | 'LOCKED_RECOMMENDED';

export type HydratedRecommendationCourse = ApiCourseItem;

export interface LearningPathMilestone {
  stage_index: number;
  stage_label: string;
  target_level?: LearningLevel | string;
  course_count: number;
  estimated_hours: number;
  estimated_weeks: number;
}

export interface HydratedLearningPathStep {
  id?: string;
  step_order: number;
  stage_index: number;
  stage_label: string;
  course_id: string;
  course: HydratedRecommendationCourse;
  estimated_hours: number;
  relevance_score: number;
  explanation: string;
  isEnrolled: boolean;
  isCompleted: boolean;
  currentProgress: number;
  remainingEstimatedHours: number;
  stepStatus: StepStatus;
}

export interface SubmittedLearningPathStep {
  step_order: number;
  stage_index: number;
  stage_label: string;
  course_id: string;
  estimated_hours: number;
  relevance_score: number;
  explanation: string;
}

export interface GenerateLearningPathInput {
  target_goal?: string | null;
  preferred_category_names?: string[] | string;
  preferred_topics?: string[] | string;
  current_level?: LearningLevel;
  weekly_hours?: number;
  max_courses?: number;
}

export interface SaveLearningPathInput extends GenerateLearningPathInput {
  strategy_used?: string;
  steps?: SubmittedLearningPathStep[];
}

export interface LearningPathPreview {
  strategy_used: string;
  current_level: LearningLevel;
  target_goal: string | null;
  weekly_hours: number;
  preferred_category_names: string[];
  preferred_topics: string[];
  total_courses: number;
  total_estimated_hours: number;
  estimated_weeks: number;
  total_estimated_price: number;
  milestones: LearningPathMilestone[];
  steps: HydratedLearningPathStep[];
  models_used?: string[];
  inference_latency_ms?: number;
}

export interface SavedLearningPath {
  id: string;
  _id?: string;
  user_id?: string;
  target_goal: string | null;
  current_level: LearningLevel;
  weekly_hours: number;
  preferred_category_names: string[];
  preferred_topics: string[];
  strategy_used: string;
  is_active: boolean;
  created_at: string;
  updated_at: string;
  total_courses: number;
  total_estimated_hours: number;
  estimated_weeks: number;
  total_estimated_price: number;
  completedCoursesCount: number;
  overallProgressPercent: number;
  remainingHours: number;
  remainingWeeks: number;
  milestones: LearningPathMilestone[];
  steps: HydratedLearningPathStep[];
}

export interface GenerateLearningPathResponse {
  success: boolean;
  statusCode: number;
  data: LearningPathPreview;
  message?: string;
}

export interface SaveLearningPathResponse {
  success: boolean;
  statusCode: number;
  data: SavedLearningPath;
  message?: string;
}

export interface GetActiveLearningPathResponse {
  success: boolean;
  statusCode: number;
  data: {
    path: SavedLearningPath | null;
  };
  message?: string;
}

export interface DeleteLearningPathResponse {
  success: boolean;
  statusCode: number;
  message: string;
  data: {
    deletedPathId: string;
  };
}

export interface LearningPathProfileContext {
  hasLearningHistory: boolean;
  interactionCount: number;
  completedCoursesCount: number;
  inProgressCoursesCount: number;
  highestCompletedLevel: LearningLevel | null;
  recommendedStartLevel: LearningLevel;
  detectionReason: string;
  topCategories: string[];
}

export interface GetLearningPathContextResponse {
  success: boolean;
  statusCode: number;
  data: LearningPathProfileContext;
  message?: string;
}

/**
 * Converts a learning path step's hydrated course into the standard UI Course DTO.
 */
export function mapLearningPathStepCourse(step: HydratedLearningPathStep): Course {
  return mapApiCourseToCourse(step.course);
}

/**
 * Converts hydrated preview steps into the slim submission format accepted by POST /api/learning-paths.
 */
export function toSubmittedLearningPathSteps(
  steps: HydratedLearningPathStep[]
): SubmittedLearningPathStep[] {
  return steps.map((step) => ({
    step_order: step.step_order,
    stage_index: step.stage_index,
    stage_label: step.stage_label,
    course_id: step.course_id,
    estimated_hours: step.estimated_hours,
    relevance_score: step.relevance_score,
    explanation: step.explanation,
  }));
}

export function getLearningLevelLabel(level?: string | null): string {
  switch ((level || '').toUpperCase()) {
    case 'BEGINNER':
      return 'Người mới bắt đầu';
    case 'INTERMEDIATE':
      return 'Trung cấp (Đã có nền tảng)';
    case 'ADVANCED':
      return 'Nâng cao chuyên sâu';
    default:
      return 'Mọi trình độ';
  }
}

export function formatPathPriceVnd(price: number | null | undefined): string {
  const num = typeof price === 'number' && Number.isFinite(price) ? price : 0;
  if (num <= 0) return 'Miễn phí';
  return `${new Intl.NumberFormat('vi-VN').format(Math.round(num))}đ`;
}

/**
 * Translates REC-12 backend/upstream errors (400/401/404/502/503/504) into clean Vietnamese copy.
 */
export function normalizeLearningPathError(
  error: unknown,
  fallback = 'Không thể kết nối hệ thống lộ trình học AI. Vui lòng thử lại sau.'
): string {
  if (error instanceof AppApiError) {
    if (error.statusCode === 502) {
      return 'Hệ thống gợi ý AI đang gặp sự cố phản hồi tạm thời (502). Vui lòng thử lại sau ít giây.';
    }
    if (error.statusCode === 503) {
      return 'Dịch vụ tạo lộ trình học AI hiện tạm thời gián đoạn (503). Vui lòng thử lại sau.';
    }
    if (error.statusCode === 504) {
      return 'Yêu cầu phân tích lộ trình AI mất quá thời gian cho phép (504). Vui lòng thử lại.';
    }
    if (error.statusCode === 401) {
      return 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại để sử dụng lộ trình học AI.';
    }
    if (error.statusCode === 404) {
      return 'Không tìm thấy lộ trình học tập yêu cầu.';
    }
    if (error.statusCode === 400) {
      return (
        error.message ||
        'Vui lòng nhập mục tiêu học tập, chọn danh mục hoặc chủ đề công nghệ để AI xây dựng lộ trình.'
      );
    }
    return error.message || fallback;
  }

  if (error instanceof Error) {
    return error.message || fallback;
  }

  return fallback;
}
