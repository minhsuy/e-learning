'use client';

import React from 'react';
import Link from 'next/link';

export interface HeroActiveCourseSummary {
  slug: string;
  title: string;
  progressPercent: number;
  completedLessons: number;
  totalLessons: number;
  nextLessonTitle?: string;
  learnUrl: string;
}

interface HomeHeroSectionProps {
  isAuthenticated: boolean;
  username?: string | null;
  streakPillText: string;
  heroClassroomUrl: string;
  activeCourse: HeroActiveCourseSummary | null;
  totalCoursesCount: number | null;
  totalCategoriesCount: number | null;
  isLoadingCatalogMeta?: boolean;
}

/**
 * 2-Column Asymmetric Hero Section matching Stitch `TMdemy - Trang chủ (Homepage)`.
 * Strictly grounded in real API data: displays real DB course/category totals when loaded,
 * real active enrolled course progress when authenticated, and zero fabricated metrics.
 */
export function HomeHeroSection({
  isAuthenticated,
  username,
  streakPillText,
  heroClassroomUrl,
  activeCourse,
  totalCoursesCount,
  totalCategoriesCount,
  isLoadingCatalogMeta = false,
}: HomeHeroSectionProps) {
  return (
    <section
      aria-label="Giới thiệu nền tảng TMdemy"
      className="grid grid-cols-1 lg:grid-cols-12 gap-6 lg:gap-8 items-center bg-white dark:bg-[#1d1926] border border-[#E2E8F0] dark:border-[#2f2742] rounded-2xl p-6 md:p-8 shadow-[0_1px_3px_rgba(15,23,42,0.03)]"
    >
      {/* Left Column (7 cols) */}
      <div className="lg:col-span-7 flex flex-col gap-4 md:gap-5">
        {/* Status / Streak Pill */}
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#EEF2FF] dark:bg-indigo-950/60 text-[#4F46E5] dark:text-[#a5b4fc] text-[12px] font-semibold w-fit border border-indigo-100 dark:border-indigo-900/60">
          <span className="material-symbols-outlined text-[16px]">
            {isAuthenticated ? 'verified' : 'auto_awesome'}
          </span>
          <span>{streakPillText}</span>
        </div>

        {/* Personalized Greeting Eyebrow (Authenticated only) */}
        {isAuthenticated && username && (
          <p className="text-xs font-semibold uppercase tracking-wider text-[#64748B] dark:text-[#a9a0b2] -mb-2">
            Chào mừng trở lại, {username}
          </p>
        )}

        {/* Headline */}
        <h1 className="text-2xl sm:text-[30px] lg:text-[34px] leading-tight lg:leading-[42px] tracking-[-0.02em] font-bold text-[#0F172A] dark:text-[#f4eeff]">
          Nền tảng học lập trình thực chiến cùng AI Tutor
        </h1>

        {/* Subheadline */}
        <p className="text-[14px] md:text-[15px] leading-[24px] text-[#475569] dark:text-[#b4a9c7] max-w-2xl">
          Lộ trình học cá nhân hóa, AI Tutor theo từng bài giảng và phòng thực hành lập trình trực tiếp trên trình duyệt giúp bạn làm chủ kỹ năng kỹ thuật nhanh hơn.
        </p>

        {/* Primary & Secondary CTAs */}
        <div className="flex flex-wrap items-center gap-3 pt-1">
          {isAuthenticated && activeCourse ? (
            <>
              <Link
                href={heroClassroomUrl}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#4F46E5] hover:bg-[#4338CA] text-white text-[14px] font-semibold shadow-xs transition-colors"
              >
                <span className="material-symbols-outlined text-[18px]">play_circle</span>
                <span>Tiếp tục học ngay</span>
              </Link>
              <Link
                href="/roadmap"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-[#E2E8F0] dark:border-[#352e43] bg-white dark:bg-[#221d2d] hover:bg-[#F8FAFC] dark:hover:bg-[#2c253a] text-[#0F172A] dark:text-[#f4eeff] text-[14px] font-semibold transition-colors"
              >
                <span className="material-symbols-outlined text-[18px] text-[#4F46E5] dark:text-[#a5b4fc]">
                  conversion_path
                </span>
                <span>Khám phá lộ trình</span>
              </Link>
            </>
          ) : (
            <>
              <Link
                href="/roadmap"
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg bg-[#4F46E5] hover:bg-[#4338CA] text-white text-[14px] font-semibold shadow-xs transition-colors"
              >
                <span>Khám phá lộ trình</span>
                <span className="material-symbols-outlined text-[18px]">arrow_forward</span>
              </Link>
              <Link
                href={isAuthenticated ? '/courses' : '/courses?type=free'}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-lg border border-[#E2E8F0] dark:border-[#352e43] bg-white dark:bg-[#221d2d] hover:bg-[#F8FAFC] dark:hover:bg-[#2c253a] text-[#0F172A] dark:text-[#f4eeff] text-[14px] font-semibold transition-colors"
              >
                <span className="material-symbols-outlined text-[18px] text-[#4F46E5] dark:text-[#a5b4fc]">
                  {isAuthenticated ? 'explore' : 'play_circle'}
                </span>
                <span>{isAuthenticated ? 'Xem tất cả khóa học' : 'Học thử miễn phí'}</span>
              </Link>
            </>
          )}
        </div>

        {/* Grounded Metadata Chips (Real API totals only — zero hardcoded fake numbers) */}
        <div className="flex flex-wrap items-center gap-2.5 pt-2">
          {isLoadingCatalogMeta && totalCoursesCount === null ? (
            <div className="h-7 w-28 rounded-md bg-[#F1F5F9] dark:bg-[#282136] animate-pulse" />
          ) : totalCoursesCount !== null ? (
            <Link
              href="/courses"
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-[#F8FAFC] dark:bg-[#221d2d] border border-[#E2E8F0] dark:border-[#352e43] text-[12px] font-medium text-[#475569] dark:text-[#cdc3d4] hover:border-[#4F46E5]/50 transition-colors"
            >
              <span className="material-symbols-outlined text-[16px] text-[#4F46E5] dark:text-[#a5b4fc]">
                library_books
              </span>
              <span className="tabular-nums">
                {totalCoursesCount.toLocaleString('vi-VN')} khóa học
              </span>
            </Link>
          ) : null}

          {isLoadingCatalogMeta && totalCategoriesCount === null ? (
            <div className="h-7 w-24 rounded-md bg-[#F1F5F9] dark:bg-[#282136] animate-pulse" />
          ) : totalCategoriesCount !== null ? (
            <a
              href="#learning-paths"
              className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-[#F8FAFC] dark:bg-[#221d2d] border border-[#E2E8F0] dark:border-[#352e43] text-[12px] font-medium text-[#475569] dark:text-[#cdc3d4] hover:border-[#4F46E5]/50 transition-colors"
            >
              <span className="material-symbols-outlined text-[16px] text-[#4F46E5] dark:text-[#a5b4fc]">
                category
              </span>
              <span className="tabular-nums">{totalCategoriesCount} danh mục</span>
            </a>
          ) : null}

          <a
            href="#ai-capabilities"
            className="inline-flex items-center gap-1.5 px-3 py-1 rounded-md bg-[#F8FAFC] dark:bg-[#221d2d] border border-[#E2E8F0] dark:border-[#352e43] text-[12px] font-medium text-[#475569] dark:text-[#cdc3d4] hover:border-[#4F46E5]/50 transition-colors"
          >
            <span className="material-symbols-outlined text-[16px] text-[#4F46E5] dark:text-[#a5b4fc]">
              terminal
            </span>
            <span>Thực hành trực tiếp</span>
          </a>
        </div>
      </div>

      {/* Right Column (5 cols): Real Active Track OR Clean Coding Studio Workspace Preview */}
      <div className="lg:col-span-5">
        <div className="rounded-xl border border-[#E2E8F0] dark:border-[#2f2742] bg-[#F8FAFC] dark:bg-[#17141f] p-4 flex flex-col gap-3.5 shadow-xs">
          {/* Workspace Header */}
          <div className="flex items-center justify-between pb-2.5 border-b border-[#E2E8F0] dark:border-[#2b2438]">
            <div className="flex items-center gap-2 min-w-0">
              <span className="w-2.5 h-2.5 rounded-full bg-emerald-500 shrink-0" />
              <span className="text-[12px] font-semibold text-[#0F172A] dark:text-[#f4eeff] truncate">
                TMdemy Studio • Thực hành trực tiếp
              </span>
            </div>
            <span className="px-2 py-0.5 rounded bg-[#EEF2FF] dark:bg-indigo-950/70 text-[#4F46E5] dark:text-[#a5b4fc] text-[11px] font-semibold shrink-0">
              Workspace
            </span>
          </div>

          {/* Course Track Progress (Real enrolled data ONLY — no fake 18/40 or 45%) */}
          {activeCourse ? (
            <Link
              href={activeCourse.learnUrl}
              className="group bg-white dark:bg-[#1d1926] rounded-lg border border-[#E2E8F0] dark:border-[#352e43] hover:border-[#4F46E5]/50 p-3 flex flex-col gap-2 transition-colors"
            >
              <div className="flex items-center justify-between gap-2 text-[12px]">
                <span className="font-semibold text-[#0F172A] dark:text-[#f4eeff] group-hover:text-[#4F46E5] dark:group-hover:text-[#a5b4fc] truncate transition-colors">
                  {activeCourse.title}
                </span>
                <span className="font-semibold text-[#4F46E5] dark:text-[#a5b4fc] shrink-0 tabular-nums">
                  {activeCourse.totalLessons > 0
                    ? `Bài ${activeCourse.completedLessons}/${activeCourse.totalLessons}`
                    : `${activeCourse.progressPercent}%`}
                </span>
              </div>
              <div className="w-full h-1.5 rounded-full bg-[#E2E8F0] dark:bg-[#2b2438] overflow-hidden">
                <div
                  className="h-full bg-[#4F46E5] rounded-full transition-all duration-500"
                  style={{ width: `${activeCourse.progressPercent}%` }}
                />
              </div>
              {activeCourse.nextLessonTitle && (
                <p className="text-[11px] text-[#64748B] dark:text-[#a9a0b2] truncate">
                  Tiếp theo: {activeCourse.nextLessonTitle}
                </p>
              )}
            </Link>
          ) : (
            <div className="bg-white dark:bg-[#1d1926] rounded-lg border border-[#E2E8F0] dark:border-[#352e43] p-3 flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-[12px] font-semibold text-[#0F172A] dark:text-[#f4eeff] truncate">
                  Môi trường lập trình &amp; chấm test tự động
                </p>
                <p className="text-[11px] text-[#64748B] dark:text-[#a9a0b2]">
                  Viết code, chạy thử test case và nhận gợi ý tối ưu hóa
                </p>
              </div>
              <span className="px-2 py-0.5 rounded-full bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 text-[11px] font-semibold shrink-0">
                Sẵn sàng
              </span>
            </div>
          )}

          {/* Code Snippet Preview (Illustrative syntax block) */}
          <div className="rounded-lg bg-[#0F172A] text-[#E2E8F0] p-3.5 font-mono text-[12px] leading-5 overflow-x-auto">
            <div className="text-[#94A3B8] mb-1">{'// app/api/courses/route.ts'}</div>
            <div>
              <span className="text-[#818CF8]">export async function</span>{' '}
              <span className="text-[#38BDF8]">GET</span>() {'{'}
            </div>
            <div className="pl-4">
              <span className="text-[#818CF8]">const</span> courses ={' '}
              <span className="text-[#818CF8]">await</span> db.course.findMany();
            </div>
            <div className="pl-4">
              <span className="text-[#818CF8]">return</span> Response.json({'{ courses }'});
            </div>
            <div>{'}'}</div>
          </div>

          {/* AI Tutor Grounded Q&A Indicator */}
          <div className="bg-white dark:bg-[#1d1926] rounded-lg border border-[#E2E8F0] dark:border-[#352e43] p-3 flex items-start gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-[#EEF2FF] dark:bg-indigo-950/60 text-[#4F46E5] dark:text-[#a5b4fc] flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[17px]">smart_toy</span>
            </div>
            <div className="flex flex-col gap-0.5 min-w-0">
              <span className="text-[12px] font-semibold text-[#0F172A] dark:text-[#f4eeff]">
                AI Tutor • Hỗ trợ theo ngữ cảnh bài học
              </span>
              <span className="text-[12px] text-[#475569] dark:text-[#b4a9c7]">
                Giải thích khái niệm, định hướng tư duy debug và phân tích độ phức tạp thuật toán ngay trong bài học.
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
