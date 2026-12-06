import { apiClient } from '@/lib/api/client';
import {
  DeleteLearningPathResponse,
  GenerateLearningPathInput,
  GenerateLearningPathResponse,
  GetActiveLearningPathResponse,
  GetLearningPathContextResponse,
  SaveLearningPathInput,
  SaveLearningPathResponse,
} from '@/types/learning-path';

function sanitizeStringArray(input?: string[] | string): string[] | undefined {
  if (input === undefined) return undefined;
  const list = Array.isArray(input) ? input : input.split(',');
  const cleaned = list
    .map((item) => item.trim())
    .filter((item) => item.length > 0)
    .slice(0, 10);
  if (Array.isArray(input) && input.length === 0) {
    return [];
  }
  return cleaned.length > 0 ? cleaned : undefined;
}

function buildGenerateBody(payload: GenerateLearningPathInput): Record<string, unknown> {
  const body: Record<string, unknown> = {};

  if (typeof payload.target_goal === 'string' && payload.target_goal.trim()) {
    body.target_goal = payload.target_goal.trim().slice(0, 300);
  } else if (payload.target_goal === null) {
    body.target_goal = null;
  }

  const categories = sanitizeStringArray(payload.preferred_category_names);
  if (categories) {
    body.preferred_category_names = categories;
  }

  const topics = sanitizeStringArray(payload.preferred_topics);
  if (topics) {
    body.preferred_topics = topics;
  }

  if (payload.current_level) {
    body.current_level = payload.current_level;
  }
  if (typeof payload.weekly_hours === 'number' && Number.isFinite(payload.weekly_hours)) {
    body.weekly_hours = payload.weekly_hours;
  }
  if (typeof payload.max_courses === 'number' && Number.isInteger(payload.max_courses)) {
    body.max_courses = payload.max_courses;
  }

  return body;
}

/**
 * TMdemy Personalized Learning Path Service (REC-12 / REC-13)
 *
 * Communicates exclusively with Node.js Backend `/api/learning-paths/*`
 * via centralized `apiClient` with `cache: 'no-store'`.
 * NEVER calls Python recommendation service port 8000 directly.
 */
export const learningPathService = {
  /**
   * 1. Preview a hydrated AI learning path without persisting to PostgreSQL.
   * POST /api/learning-paths/generate
   */
  async generateLearningPathPreview(
    payload: GenerateLearningPathInput,
    options?: { signal?: AbortSignal }
  ): Promise<GenerateLearningPathResponse> {
    return apiClient.post<GenerateLearningPathResponse>(
      '/api/learning-paths/generate',
      buildGenerateBody(payload),
      {
        signal: options?.signal,
        cache: 'no-store',
      }
    );
  },

  /**
   * 2. Persist a generated (or previewed) learning path as the active path.
   * POST /api/learning-paths
   */
  async saveLearningPath(
    payload: SaveLearningPathInput,
    options?: { signal?: AbortSignal }
  ): Promise<SaveLearningPathResponse> {
    const body = buildGenerateBody(payload);
    if (payload.strategy_used && payload.strategy_used.trim()) {
      body.strategy_used = payload.strategy_used.trim().slice(0, 50);
    }
    if (Array.isArray(payload.steps) && payload.steps.length > 0) {
      body.steps = payload.steps;
    }

    return apiClient.post<SaveLearningPathResponse>('/api/learning-paths', body, {
      signal: options?.signal,
      cache: 'no-store',
    });
  },

  /**
   * 3. Retrieve the authenticated learner's active saved learning path with live progress sync.
   * GET /api/learning-paths/me
   */
  async getActiveLearningPath(options?: {
    signal?: AbortSignal;
  }): Promise<GetActiveLearningPathResponse> {
    return apiClient.get<GetActiveLearningPathResponse>('/api/learning-paths/me', {
      signal: options?.signal,
      cache: 'no-store',
    });
  },

  /**
   * 4. Delete a saved learning path owned by the authenticated learner.
   * DELETE /api/learning-paths/:pathId
   */
  async deleteLearningPath(
    pathId: string,
    options?: { signal?: AbortSignal }
  ): Promise<DeleteLearningPathResponse> {
    return apiClient.delete<DeleteLearningPathResponse>(
      `/api/learning-paths/${encodeURIComponent(pathId.trim())}`,
      {
        signal: options?.signal,
        cache: 'no-store',
      }
    );
  },

  /**
   * 5. Retrieve learner history summary & auto-detected recommended start level.
   * GET /api/learning-paths/context
   */
  async getLearningPathContext(options?: {
    signal?: AbortSignal;
  }): Promise<GetLearningPathContextResponse> {
    return apiClient.get<GetLearningPathContextResponse>('/api/learning-paths/context', {
      signal: options?.signal,
      cache: 'no-store',
    });
  },
};
