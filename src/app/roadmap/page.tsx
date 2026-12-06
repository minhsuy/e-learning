'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { AlertTriangle, RefreshCw } from 'lucide-react';
import { AppShell } from '@/components/layout/app-shell';
import { RoadmapActiveTimeline } from '@/components/roadmap/roadmap-active-timeline';
import { RoadmapGeneratorWizard } from '@/components/roadmap/roadmap-generator-wizard';
import { RoadmapPublicShowcase } from '@/components/roadmap/roadmap-public-showcase';
import { useLearningPath, UseLearningPathReturn } from '@/hooks/use-learning-path';
import { toast } from '@/lib/toast';
import {
  GenerateLearningPathInput,
  LearningPathPreview,
  SavedLearningPath,
} from '@/types/learning-path';

/**
 * Authenticated `/roadmap` Personalized Learning Path workspace.
 */
function AuthenticatedRoadmapWorkspace({
  learningPath,
}: {
  learningPath: UseLearningPathReturn;
}) {
  const {
    activePath,
    previewPath,
    profileContext,
    isLoading,
    isGenerating,
    isSaving,
    isDeleting,
    error,
    refetch,
    generatePreview,
    generateAutoPathFromHistory,
    confirmAndSave,
    clearPreview,
    clearError,
    removePath,
  } = learningPath;

  const [isWizardMode, setIsWizardMode] = useState(false);

  const handleOpenWizard = () => {
    clearError();
    clearPreview();
    setIsWizardMode(true);
  };

  const handleSavePath = async (
    input: GenerateLearningPathInput,
    preview: LearningPathPreview
  ): Promise<SavedLearningPath | null> => {
    const saved = await confirmAndSave(input, preview.steps, preview.strategy_used);
    if (saved) {
      toast.success('Đã lưu và kích hoạt lộ trình học AI của bạn!');
      setIsWizardMode(false);
    }
    return saved;
  };

  const handleDeletePath = async (pathId: string): Promise<boolean> => {
    const ok = await removePath(pathId);
    if (ok) {
      toast.success('Đã xóa lộ trình học tập.');
      setIsWizardMode(false);
    }
    return ok;
  };

  const showActiveTimeline = Boolean(activePath && !isWizardMode);

  return (
    <>
      {/* 1. HEADER & ACTION BUTTONS */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex flex-col gap-1">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[#7240b8] dark:text-[#a87ffb] text-[28px]">
              conversion_path
            </span>
            <h1 className="text-2xl md:text-3xl font-bold text-[#1c192c] dark:text-[#f4eeff] tracking-tight">
              Lộ Trình Học Tập (Roadmap)
            </h1>
          </div>
          <p className="text-xs md:text-sm text-[#635a72] dark:text-[#a9a0b2]">
            {showActiveTimeline && activePath?.target_goal
              ? `${activePath.target_goal} • Đồng bộ tiến độ học tập thời gian thực`
              : 'Lộ trình học AI cá nhân hóa theo mục tiêu nghề nghiệp, trình độ và quỹ thời gian của bạn'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2 self-start md:self-auto shrink-0">
          {activePath && !isWizardMode && (
            <>
              <button
                type="button"
                onClick={() => void refetch()}
                disabled={isLoading}
                className="px-3.5 py-2.5 rounded-xl border border-[#e6dffa] dark:border-[#352e43] text-xs font-semibold text-[#4b4452] dark:text-[#cdc3d4] hover:bg-[#f7f1ff] dark:hover:bg-[#221d2d] transition-colors inline-flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className={`w-3.5 h-3.5 ${isLoading ? 'animate-spin' : ''}`} />
                <span>Đồng bộ tiến độ</span>
              </button>
              <button
                type="button"
                onClick={handleOpenWizard}
                className="px-4 py-2.5 rounded-xl border border-[#e6dffa] dark:border-[#352e43] text-xs font-semibold text-[#4F46E5] dark:text-[#a5b4fc] hover:bg-[#f7f1ff] dark:hover:bg-[#221d2d] transition-colors inline-flex items-center gap-1.5 cursor-pointer"
              >
                <span className="material-symbols-outlined text-[18px]">tune</span>
                <span>Tùy biến mục tiêu</span>
              </button>
            </>
          )}

          <Link
            href="/courses"
            className="px-5 py-2.5 rounded-xl bg-[#7240b8] hover:bg-[#8b5ad3] text-white text-xs font-bold transition-colors flex items-center gap-1.5 shadow-xs"
          >
            <span className="material-symbols-outlined text-[18px]">explore</span>
            <span>Khám phá khóa học</span>
          </Link>
        </div>
      </div>

      {/* 2. INITIAL LOADING SKELETON */}
      {isLoading && !activePath && !isWizardMode ? (
        <div className="space-y-6 animate-pulse">
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
            {[1, 2, 3, 4, 5].map((n) => (
              <div
                key={n}
                className="h-28 rounded-xl bg-white dark:bg-[#1d1926] border border-[#f1ebff] dark:border-[#2f2742]"
              />
            ))}
          </div>
          <div className="h-44 rounded-2xl bg-[#ebe5ff] dark:bg-[#2b2438]" />
          <div className="h-64 rounded-2xl bg-white dark:bg-[#1d1926] border border-[#f1ebff] dark:border-[#2f2742]" />
        </div>
      ) : (
        <>
          {/* Graceful Error Banner when loading /me fails */}
          {error && !isWizardMode && (
            <div className="rounded-2xl bg-amber-50 dark:bg-amber-950/30 border border-amber-200 dark:border-amber-800/60 p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="flex items-start gap-2.5 text-xs text-amber-900 dark:text-amber-200">
                <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Hệ thống lộ trình học AI đang tạm bận</p>
                  <p className="mt-0.5">{error}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => void refetch()}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold shrink-0 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Thử lại</span>
              </button>
            </div>
          )}

          {/* STATE C — Active Saved Path */}
          {showActiveTimeline && activePath ? (
            <RoadmapActiveTimeline
              path={activePath}
              isDeleting={isDeleting}
              onCreateNew={handleOpenWizard}
              onDelete={handleDeletePath}
            />
          ) : (
            /* STATE B — Generator Wizard */
            <RoadmapGeneratorWizard
              key={isWizardMode ? 'replace-wizard' : 'initial-wizard'}
              existingPath={activePath}
              profileContext={profileContext}
              previewPath={previewPath}
              isGenerating={isGenerating}
              isSaving={isSaving}
              error={error}
              onGeneratePreview={generatePreview}
              onGenerateAutoFromHistory={generateAutoPathFromHistory}
              onConfirmAndSave={handleSavePath}
              onClearPreview={clearPreview}
              onCancel={activePath ? () => setIsWizardMode(false) : undefined}
            />
          )}
        </>
      )}
    </>
  );
}

export default function LearningRoadmapPage() {
  const learningPath = useLearningPath();
  const { isAuthenticated, isAuthLoading } = learningPath;

  return (
    <AppShell>
      <div className="w-full max-w-[1440px] mx-auto px-4 md:px-8 py-6 flex flex-col gap-8">
        {isAuthLoading ? (
          <>
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex flex-col gap-1">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[#7240b8] dark:text-[#a87ffb] text-[28px]">
                    conversion_path
                  </span>
                  <h1 className="text-2xl md:text-3xl font-bold text-[#1c192c] dark:text-[#f4eeff] tracking-tight">
                    Lộ Trình Học Tập (Roadmap)
                  </h1>
                </div>
                <p className="text-xs md:text-sm text-[#635a72] dark:text-[#a9a0b2]">
                  Lộ trình học AI cá nhân hóa theo mục tiêu nghề nghiệp, trình độ và quỹ thời gian của bạn
                </p>
              </div>
              <Link
                href="/courses"
                className="px-5 py-2.5 rounded-xl bg-[#7240b8] hover:bg-[#8b5ad3] text-white text-xs font-bold transition-colors flex items-center gap-1.5 shadow-xs self-start md:self-auto"
              >
                <span className="material-symbols-outlined text-[18px]">explore</span>
                <span>Khám phá khóa học</span>
              </Link>
            </div>
            <div className="space-y-6 animate-pulse">
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
                {[1, 2, 3, 4, 5].map((n) => (
                  <div
                    key={n}
                    className="h-28 rounded-xl bg-white dark:bg-[#1d1926] border border-[#f1ebff] dark:border-[#2f2742]"
                  />
                ))}
              </div>
              <div className="h-44 rounded-2xl bg-[#ebe5ff] dark:bg-[#2b2438]" />
              <div className="h-64 rounded-2xl bg-white dark:bg-[#1d1926] border border-[#f1ebff] dark:border-[#2f2742]" />
            </div>
          </>
        ) : !isAuthenticated ? (
          /* STATE A — Unauthenticated Visitor (Zero protected API calls) */
          <>
            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex flex-col gap-1">
                <div className="flex items-center gap-2">
                  <span className="material-symbols-outlined text-[#7240b8] dark:text-[#a87ffb] text-[28px]">
                    conversion_path
                  </span>
                  <h1 className="text-2xl md:text-3xl font-bold text-[#1c192c] dark:text-[#f4eeff] tracking-tight">
                    Lộ Trình Học Tập (Roadmap)
                  </h1>
                </div>
                <p className="text-xs md:text-sm text-[#635a72] dark:text-[#a9a0b2]">
                  Lộ trình học AI cá nhân hóa theo mục tiêu nghề nghiệp, trình độ và quỹ thời gian của bạn
                </p>
              </div>

              <Link
                href="/courses"
                className="px-5 py-2.5 rounded-xl bg-[#7240b8] hover:bg-[#8b5ad3] text-white text-xs font-bold transition-colors flex items-center gap-1.5 shadow-xs self-start md:self-auto"
              >
                <span className="material-symbols-outlined text-[18px]">explore</span>
                <span>Khám phá khóa học</span>
              </Link>
            </div>
            <RoadmapPublicShowcase />
          </>
        ) : (
          <AuthenticatedRoadmapWorkspace learningPath={learningPath} />
        )}
      </div>
    </AppShell>
  );
}
