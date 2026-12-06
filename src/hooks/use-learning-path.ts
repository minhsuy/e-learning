'use client';

import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '@/hooks/use-auth';
import { learningPathService } from '@/services/learning-path.service';
import {
  GenerateLearningPathInput,
  HydratedLearningPathStep,
  LearningPathPreview,
  LearningPathProfileContext,
  normalizeLearningPathError,
  SavedLearningPath,
  toSubmittedLearningPathSteps,
} from '@/types/learning-path';

export interface AutoPathFromHistoryOptions {
  weekly_hours?: number;
  max_courses?: number;
}

export interface UseLearningPathReturn {
  activePath: SavedLearningPath | null;
  previewPath: LearningPathPreview | null;
  profileContext: LearningPathProfileContext | null;
  isLoading: boolean;
  isGenerating: boolean;
  isSaving: boolean;
  isDeleting: boolean;
  error: string | null;
  isAuthenticated: boolean;
  isAuthLoading: boolean;
  refetch: () => Promise<void>;
  generatePreview: (input: GenerateLearningPathInput) => Promise<LearningPathPreview | null>;
  generateAutoPathFromHistory: (
    options?: AutoPathFromHistoryOptions
  ) => Promise<LearningPathPreview | null>;
  confirmAndSave: (
    input: GenerateLearningPathInput,
    previewSteps?: HydratedLearningPathStep[],
    strategyUsed?: string
  ) => Promise<SavedLearningPath | null>;
  clearPreview: () => void;
  clearError: () => void;
  removePath: (pathId: string) => Promise<boolean>;
}

/**
 * Custom React hook managing the full REC-12 / REC-13 Personalized Learning Path lifecycle,
 * including learner history context (`GET /api/learning-paths/context`) and 1-click auto path generation.
 *
 * Strictly guards all `/api/learning-paths/*` requests behind `isAuthenticated && user`
 * so unauthenticated visitors never trigger 401 calls.
 */
export function useLearningPath(): UseLearningPathReturn {
  const { user, isAuthenticated, isLoading: isAuthLoading } = useAuth();
  const authed = Boolean(isAuthenticated && user);

  const [activePath, setActivePath] = useState<SavedLearningPath | null>(null);
  const [previewPath, setPreviewPath] = useState<LearningPathPreview | null>(null);
  const [profileContext, setProfileContext] = useState<LearningPathProfileContext | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [isGenerating, setIsGenerating] = useState<boolean>(false);
  const [isSaving, setIsSaving] = useState<boolean>(false);
  const [isDeleting, setIsDeleting] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [reloadKey, setReloadKey] = useState<number>(0);

  const refetch = useCallback(async () => {
    setReloadKey((prev) => prev + 1);
  }, []);

  const clearPreview = useCallback(() => {
    setPreviewPath(null);
  }, []);

  const clearError = useCallback(() => {
    setError(null);
  }, []);

  useEffect(() => {
    let isCurrent = true;
    const controller = new AbortController();

    async function loadActivePathAndContext() {
      await Promise.resolve();
      if (!isCurrent) return;

      if (isAuthLoading) return;

      // Never fire protected HTTP requests when unauthenticated
      if (!authed) {
        setActivePath(null);
        setPreviewPath(null);
        setProfileContext(null);
        setError(null);
        setIsLoading(false);
        return;
      }

      setIsLoading(true);
      setError(null);

      // Fetch /me and /context in parallel; /context failure degrades gracefully without breaking /roadmap
      const [meResult, contextResult] = await Promise.allSettled([
        learningPathService.getActiveLearningPath({ signal: controller.signal }),
        learningPathService.getLearningPathContext({ signal: controller.signal }),
      ]);

      if (!isCurrent) return;

      if (contextResult.status === 'fulfilled' && contextResult.value.success) {
        setProfileContext(contextResult.value.data ?? null);
      } else {
        setProfileContext(null);
      }

      if (meResult.status === 'fulfilled') {
        if (meResult.value.success && meResult.value.data) {
          setActivePath(meResult.value.data.path ?? null);
        } else {
          setActivePath(null);
        }
      } else {
        const err = meResult.reason;
        if ((err as { name?: string })?.name !== 'AbortError') {
          setError(normalizeLearningPathError(err, 'Không thể tải lộ trình học tập của bạn.'));
        }
      }

      setIsLoading(false);
    }

    void loadActivePathAndContext();

    return () => {
      isCurrent = false;
      controller.abort();
    };
  }, [authed, isAuthLoading, reloadKey]);

  const generatePreview = useCallback(
    async (input: GenerateLearningPathInput): Promise<LearningPathPreview | null> => {
      if (!authed) return null;
      setIsGenerating(true);
      setError(null);

      try {
        const res = await learningPathService.generateLearningPathPreview(input);
        if (res.success && res.data) {
          setPreviewPath(res.data);
          return res.data;
        }
        return null;
      } catch (err: unknown) {
        const msg = normalizeLearningPathError(
          err,
          'Không thể tạo xem trước lộ trình học AI. Vui lòng thử lại.'
        );
        setError(msg);
        return null;
      } finally {
        setIsGenerating(false);
      }
    },
    [authed]
  );

  const generateAutoPathFromHistory = useCallback(
    async (options?: AutoPathFromHistoryOptions): Promise<LearningPathPreview | null> => {
      if (!authed) return null;
      return generatePreview({
        target_goal: null,
        preferred_category_names: [],
        preferred_topics: [],
        current_level: profileContext?.recommendedStartLevel,
        weekly_hours: options?.weekly_hours,
        max_courses: options?.max_courses,
      });
    },
    [authed, generatePreview, profileContext?.recommendedStartLevel]
  );

  const confirmAndSave = useCallback(
    async (
      input: GenerateLearningPathInput,
      previewSteps?: HydratedLearningPathStep[],
      strategyUsed?: string
    ): Promise<SavedLearningPath | null> => {
      if (!authed) return null;
      setIsSaving(true);
      setError(null);

      try {
        const res = await learningPathService.saveLearningPath({
          ...input,
          strategy_used: strategyUsed,
          steps:
            Array.isArray(previewSteps) && previewSteps.length > 0
              ? toSubmittedLearningPathSteps(previewSteps)
              : undefined,
        });
        if (res.success && res.data) {
          setActivePath(res.data);
          setPreviewPath(null);
          return res.data;
        }
        return null;
      } catch (err: unknown) {
        const msg = normalizeLearningPathError(
          err,
          'Không thể lưu lộ trình học tập. Vui lòng thử lại.'
        );
        setError(msg);
        return null;
      } finally {
        setIsSaving(false);
      }
    },
    [authed]
  );

  const removePath = useCallback(
    async (pathId: string): Promise<boolean> => {
      if (!authed) return false;
      setIsDeleting(true);
      setError(null);

      try {
        const res = await learningPathService.deleteLearningPath(pathId);
        if (res.success) {
          setActivePath(null);
          setPreviewPath(null);
          return true;
        }
        return false;
      } catch (err: unknown) {
        const msg = normalizeLearningPathError(
          err,
          'Không thể xóa lộ trình học tập. Vui lòng thử lại.'
        );
        setError(msg);
        return false;
      } finally {
        setIsDeleting(false);
      }
    },
    [authed]
  );

  return {
    activePath,
    previewPath,
    profileContext,
    isLoading: isAuthLoading ? false : isLoading,
    isGenerating,
    isSaving,
    isDeleting,
    error,
    isAuthenticated: authed,
    isAuthLoading,
    refetch,
    generatePreview,
    generateAutoPathFromHistory,
    confirmAndSave,
    clearPreview,
    clearError,
    removePath,
  };
}
