'use client';

import React, { useEffect } from 'react';
import Link from 'next/link';
import { Award, Flame, Sparkles, X } from 'lucide-react';
import { useGamification } from '@/contexts/gamification-context';

/**
 * Compact celebratory modal shown when a learner hits a Streak V2 milestone
 * ([3, 7, 14, 30, 60, 100] consecutive days).
 */
export function StreakMilestoneModal() {
  const { milestoneCelebration, dismissMilestoneCelebration } = useGamification();

  useEffect(() => {
    if (!milestoneCelebration) return;
    const handleKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') dismissMilestoneCelebration();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [milestoneCelebration, dismissMilestoneCelebration]);

  if (!milestoneCelebration) return null;

  return (
    <div
      className="fixed inset-0 z-[100] flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Chúc mừng đạt cột mốc chuỗi học tập"
      onClick={dismissMilestoneCelebration}
    >
      <div
        className="w-full max-w-md rounded-2xl bg-white dark:bg-[#1d1926] border border-indigo-200 dark:border-indigo-900/60 shadow-2xl overflow-hidden animate-in fade-in zoom-in-95 duration-200"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="relative bg-gradient-to-r from-[#4F46E5] via-[#6366F1] to-[#3B82F6] p-6 text-white text-center">
          <button
            type="button"
            onClick={dismissMilestoneCelebration}
            aria-label="Đóng thông báo cột mốc"
            className="absolute right-3.5 top-3.5 p-1.5 rounded-lg bg-white/15 hover:bg-white/25 text-white transition-colors cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>

          <div className="w-16 h-16 mx-auto rounded-2xl bg-white/20 backdrop-blur-sm flex items-center justify-center mb-3 shadow-sm">
            <Flame className="w-9 h-9 text-amber-300 fill-amber-300" />
          </div>

          <div className="inline-flex items-center gap-1 px-3 py-0.5 rounded-full bg-white/20 text-[11px] font-bold mb-2">
            <Sparkles className="w-3.5 h-3.5 text-amber-200" />
            <span>Cột mốc chuỗi học mới!</span>
          </div>

          <h2 className="text-2xl font-extrabold tracking-tight">
            {milestoneCelebration.milestone} Ngày Liên Tiếp!
          </h2>
          <p className="text-xs text-indigo-100 mt-1">
            Bạn vừa mở khóa huy hiệu chuyên cần {milestoneCelebration.milestone} ngày trên TMdemy.
          </p>
        </div>

        <div className="p-5 space-y-4">
          <div className="grid grid-cols-2 gap-3 text-center">
            <div className="p-3 rounded-xl bg-indigo-50/70 dark:bg-indigo-950/40 border border-indigo-100 dark:border-indigo-900/50">
              <p className="text-[11px] font-semibold text-[#635a72] dark:text-[#b4a9c7]">
                Chuỗi hiện tại
              </p>
              <p className="text-xl font-black text-[#4F46E5] dark:text-[#a5b4fc] tabular-nums mt-0.5">
                {milestoneCelebration.currentStreak} ngày
              </p>
            </div>

            <div className="p-3 rounded-xl bg-amber-50/80 dark:bg-amber-950/30 border border-amber-200/70 dark:border-amber-900/50">
              <p className="text-[11px] font-semibold text-[#635a72] dark:text-[#b4a9c7]">
                Kỷ lục cá nhân
              </p>
              <p className="text-xl font-black text-amber-600 dark:text-amber-300 tabular-nums mt-0.5">
                {milestoneCelebration.longestStreak} ngày
              </p>
            </div>
          </div>

          {milestoneCelebration.nextMilestone !== null && (
            <div className="flex items-center gap-2.5 p-3 rounded-xl bg-[#f8f6ff] dark:bg-[#231d32] border border-[#ebe5ff] dark:border-[#342b49] text-xs text-[#4b4452] dark:text-[#cdc3d4]">
              <Award className="w-4 h-4 text-[#4F46E5] dark:text-[#a5b4fc] shrink-0" />
              <span>
                Mục tiêu kế tiếp: <strong>{milestoneCelebration.nextMilestone} ngày</strong> (còn{' '}
                <strong>{milestoneCelebration.daysToNextMilestone} ngày</strong> nữa).
              </span>
            </div>
          )}

          <div className="flex items-center justify-end gap-2 pt-1">
            <Link
              href="/profile"
              onClick={dismissMilestoneCelebration}
              className="px-4 py-2 rounded-xl border border-[#e6dffa] dark:border-[#352e43] text-xs font-semibold text-[#4b4452] dark:text-[#cdc3d4] hover:bg-[#f7f1ff] dark:hover:bg-[#221d2d] transition-colors"
            >
              Xem lịch 30 ngày
            </Link>
            <button
              type="button"
              onClick={dismissMilestoneCelebration}
              className="px-5 py-2 rounded-xl bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-bold shadow-xs transition-colors cursor-pointer"
            >
              Tiếp tục học
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
