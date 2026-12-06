'use client';

import React from 'react';
import Link from 'next/link';
import { AlertTriangle, Award, Check, Flame, Shield, Sparkles } from 'lucide-react';
import {
  formatStreakDayTooltip,
  getStreakStatusCopy,
  StreakWeeklyDay,
  UserStreakV2,
} from '@/types/gamification';

export interface StreakHeaderBadgeProps {
  streak: UserStreakV2 | null;
  isLoading?: boolean;
}

/**
 * 3-state Streak badge rendered in DashboardHeader:
 * - ACTIVE_TODAY: vibrant flame & active Indigo/amber styling
 * - AT_RISK: urgent amber pulse indicator
 * - NEW / BROKEN: neutral 0-day state
 */
export function StreakHeaderBadge({ streak, isLoading = false }: StreakHeaderBadgeProps) {
  if (isLoading && !streak) {
    return (
      <div
        aria-label="Đang tải chuỗi học tập"
        className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-[#f1ebff] dark:bg-[#2b2438] animate-pulse w-28 h-8"
      />
    );
  }

  const copy = getStreakStatusCopy(streak);
  const count = streak?.currentStreak ?? 0;

  if (copy.status === 'ACTIVE_TODAY') {
    return (
      <Link
        href="/profile#streak-calendar"
        title={copy.headerTooltip}
        className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full transition-all border bg-indigo-50 dark:bg-indigo-950/60 text-[#4F46E5] dark:text-[#a5b4fc] border-indigo-200 dark:border-indigo-800 shadow-2xs hover:scale-105"
      >
        <Flame className="w-4 h-4 text-amber-500 fill-amber-500 shrink-0" />
        <span className="text-xs font-bold tabular-nums">{count} ngày Streak</span>
      </Link>
    );
  }

  if (copy.status === 'AT_RISK') {
    return (
      <Link
        href="/my-courses"
        title={copy.headerTooltip}
        className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full transition-all border bg-amber-50 dark:bg-amber-950/50 text-amber-800 dark:text-amber-200 border-amber-300 dark:border-amber-700 shadow-2xs hover:scale-105"
      >
        <span className="relative flex h-2.5 w-2.5 shrink-0">
          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-amber-400 opacity-75" />
          <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-amber-500" />
        </span>
        <Flame className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
        <span className="text-xs font-bold tabular-nums">{count} ngày • Sắp hết hạn</span>
      </Link>
    );
  }

  return (
    <Link
      href="/profile#streak-calendar"
      title={copy.headerTooltip}
      className="hidden sm:flex items-center gap-1.5 px-3 py-1.5 rounded-full transition-all border bg-[#f4f1ff] dark:bg-[#2b2438] text-[#635a72] dark:text-[#cdc3d4] border-[#e6dffa] dark:border-[#3b3250] hover:border-[#4F46E5]"
    >
      <Flame className="w-4 h-4 text-slate-400 dark:text-slate-500 shrink-0" />
      <span className="text-xs font-semibold tabular-nums">{count} ngày Streak</span>
    </Link>
  );
}

const FALLBACK_DAYS: ReadonlyArray<{ dayLabel: string }> = [
  { dayLabel: 'T2' },
  { dayLabel: 'T3' },
  { dayLabel: 'T4' },
  { dayLabel: 'T5' },
  { dayLabel: 'T6' },
  { dayLabel: 'T7' },
  { dayLabel: 'CN' },
];

export interface StreakWeeklyCardProps {
  streak: UserStreakV2 | null;
  isLoading?: boolean;
  ctaHref?: string;
}

/**
 * Real Monday–Sunday (`T2..CN`) Weekly Streak Card powered exclusively by `GET /api/users/me/streak`.
 * Zero hardcoded mock `'T7'` highlighting and zero mock `14`-day flash.
 */
export function StreakWeeklyCard({
  streak,
  isLoading = false,
  ctaHref = '/my-courses',
}: StreakWeeklyCardProps) {
  if (isLoading && !streak) {
    return (
      <div
        aria-label="Đang tải chuỗi chuyên cần tuần này"
        className="bg-white dark:bg-[#1d1926] rounded-xl p-5 shadow-xs flex flex-col gap-3 border border-[#f1ebff] dark:border-[#2f2742] animate-pulse"
      >
        <div className="flex items-center justify-between">
          <div className="h-4 w-32 rounded bg-[#ebe5ff] dark:bg-[#2b2438]" />
          <div className="h-4 w-24 rounded bg-[#f4f1ff] dark:bg-[#251f33]" />
        </div>
        <div className="grid grid-cols-7 gap-1.5 pt-1">
          {FALLBACK_DAYS.map((d) => (
            <div key={d.dayLabel} className="flex flex-col items-center gap-1.5">
              <div className="h-3 w-5 rounded bg-[#f4f1ff] dark:bg-[#251f33]" />
              <div className="w-8 h-8 rounded-lg bg-[#ebe5ff] dark:bg-[#2b2438]" />
            </div>
          ))}
        </div>
      </div>
    );
  }

  const copy = getStreakStatusCopy(streak);
  const days: StreakWeeklyDay[] =
    streak && streak.weeklyActivity.length > 0
      ? streak.weeklyActivity
      : FALLBACK_DAYS.map((d) => ({
          date: '',
          dayLabel: d.dayLabel,
          status: 'FUTURE',
          activityCount: 0,
          lessonCount: 0,
          quizCount: 0,
          codingCount: 0,
          xpAwarded: 0,
          isToday: false,
        }));

  const statusColorClass =
    copy.status === 'ACTIVE_TODAY'
      ? 'text-emerald-600 dark:text-emerald-400'
      : copy.status === 'AT_RISK'
      ? 'text-amber-600 dark:text-amber-400'
      : 'text-[#4F46E5] dark:text-[#a5b4fc]';

  return (
    <div className="bg-white dark:bg-[#1d1926] rounded-xl p-5 shadow-xs flex flex-col gap-3.5 border border-[#f1ebff] dark:border-[#2f2742]">
      {/* Card Header */}
      <div className="flex items-center justify-between gap-2">
        <span className="text-sm font-bold text-[#1c192c] dark:text-[#f4eeff] flex items-center gap-2">
          <span className="material-symbols-outlined text-[#4F46E5] dark:text-[#a5b4fc] text-[20px]">
            calendar_month
          </span>
          Chuỗi chuyên cần
        </span>
        <span className={`text-xs font-bold ${statusColorClass}`}>
          {copy.cardStatusLabel}
        </span>
      </div>

      {/* Real Mon–Sun Weekly Grid (T2..CN) */}
      <div className="grid grid-cols-7 gap-1.5 text-center pt-0.5">
        {days.map((day, idx) => {
          const tooltip = formatStreakDayTooltip(day);
          const key = day.date || `${day.dayLabel}-${idx}`;

          return (
            <div
              key={key}
              title={tooltip}
              aria-label={tooltip}
              className="flex flex-col items-center gap-1.5"
            >
              <span
                className={`text-[11px] font-semibold ${
                  day.isToday
                    ? 'text-[#4F46E5] dark:text-[#a5b4fc] font-extrabold'
                    : 'text-[#635a72] dark:text-[#b4a9c7]'
                }`}
              >
                {day.dayLabel}
              </span>

              {day.status === 'COMPLETED' ? (
                <div
                  className={`w-8 h-8 rounded-lg bg-[#4F46E5] text-white flex items-center justify-center shadow-xs ${
                    day.isToday ? 'ring-2 ring-indigo-300 dark:ring-indigo-500/70' : ''
                  }`}
                >
                  <Check className="w-4 h-4 stroke-[2.5]" />
                </div>
              ) : day.status === 'FROZEN' ? (
                <div className="w-8 h-8 rounded-lg bg-sky-100 dark:bg-sky-950/60 text-sky-600 dark:text-sky-300 border border-sky-200 dark:border-sky-800 flex items-center justify-center">
                  <Shield className="w-4 h-4" />
                </div>
              ) : day.status === 'TODAY_PENDING' ? (
                <div className="w-8 h-8 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-[#4F46E5] dark:text-[#a5b4fc] ring-2 ring-[#4F46E5] animate-pulse flex items-center justify-center">
                  <Flame className="w-4 h-4" />
                </div>
              ) : day.status === 'MISSED' ? (
                <div className="w-8 h-8 rounded-lg bg-slate-100 dark:bg-[#262035] border border-dashed border-slate-300 dark:border-[#3d3354] text-slate-400 dark:text-slate-500 flex items-center justify-center text-xs font-semibold">
                  ×
                </div>
              ) : (
                <div className="w-8 h-8 rounded-lg bg-[#f6f3ff] dark:bg-[#221c30] text-[#a095b3] dark:text-[#6f6582] flex items-center justify-center text-[11px] font-semibold">
                  –
                </div>
              )}
            </div>
          );
        })}
      </div>

      {/* AT_RISK Urgent Warning Banner */}
      {copy.atRiskWarning && (
        <div className="rounded-xl bg-amber-50 dark:bg-amber-950/35 border border-amber-200 dark:border-amber-800/60 p-3 flex flex-col gap-2">
          <div className="flex items-start gap-2 text-xs text-amber-900 dark:text-amber-200">
            <AlertTriangle className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0 mt-0.5" />
            <p className="leading-relaxed font-medium">{copy.atRiskWarning}</p>
          </div>
          <Link
            href={ctaHref}
            className="inline-flex items-center justify-center px-3 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold transition-colors self-end"
          >
            Học ngay để giữ chuỗi
          </Link>
        </div>
      )}

      {/* Motivating copy for NEW / BROKEN */}
      {(copy.status === 'NEW' || copy.status === 'BROKEN') && (
        <p className="text-[11px] text-[#635a72] dark:text-[#b4a9c7] flex items-center gap-1.5 bg-[#f8f6ff] dark:bg-[#231d32] px-3 py-2 rounded-lg">
          <Sparkles className="w-3.5 h-3.5 text-[#4F46E5] dark:text-[#a5b4fc] shrink-0" />
          <span>{copy.heroPill}</span>
        </p>
      )}

      {/* Milestone Progress Strip */}
      {streak && (
        <div className="pt-2 border-t border-[#f3eeff] dark:border-[#2a233b] flex items-center justify-between gap-2 text-[11px] text-[#635a72] dark:text-[#b4a9c7]">
          <span className="inline-flex items-center gap-1 font-semibold tabular-nums">
            <Award className="w-3.5 h-3.5 text-[#4F46E5] dark:text-[#a5b4fc]" />
            Kỷ lục: <strong className="text-[#1c192c] dark:text-[#f4eeff]">{streak.longestStreak}</strong> ngày
          </span>
          {streak.milestones.nextMilestone !== null ? (
            <Link
              href="/profile#streak-calendar"
              className="font-semibold text-[#4F46E5] dark:text-[#a5b4fc] hover:underline tabular-nums"
            >
              Mốc {streak.milestones.nextMilestone} ngày (còn {streak.milestones.daysToNextMilestone})
            </Link>
          ) : (
            <Link
              href="/profile#streak-calendar"
              className="font-semibold text-emerald-600 dark:text-emerald-400 hover:underline"
            >
              Đạt tối đa 100+ ngày!
            </Link>
          )}
        </div>
      )}
    </div>
  );
}
