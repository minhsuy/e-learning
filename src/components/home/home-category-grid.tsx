'use client';

import React from 'react';
import Link from 'next/link';
import { ApiCategoryItem, getCategoryCourseCount } from '@/types/category';

interface HomeCategoryGridProps {
  categories: ApiCategoryItem[];
  totalCategoriesCount: number | null;
  isLoading: boolean;
  error: string | null;
  onRetry?: () => void;
}

/**
 * Resolves a clean Material Symbols icon name based on category name/slug keywords.
 */
export function resolveCategoryIcon(category: Pick<ApiCategoryItem, 'name' | 'slug'>): string {
  const haystack = `${category.slug || ''} ${category.name || ''}`.toLowerCase();

  if (haystack.includes('frontend') || haystack.includes('web') || haystack.includes('react')) {
    return 'web';
  }
  if (haystack.includes('backend') || haystack.includes('api') || haystack.includes('server')) {
    return 'dns';
  }
  if (haystack.includes('fullstack') || haystack.includes('full-stack')) {
    return 'layers';
  }
  if (
    haystack.includes('ai') ||
    haystack.includes('trí tuệ') ||
    haystack.includes('machine') ||
    haystack.includes('ml')
  ) {
    return 'psychology';
  }
  if (haystack.includes('data') || haystack.includes('dữ liệu') || haystack.includes('analytics')) {
    return 'analytics';
  }
  if (haystack.includes('devops') || haystack.includes('cloud') || haystack.includes('docker')) {
    return 'cloud_sync';
  }
  if (
    haystack.includes('mobile') ||
    haystack.includes('di động') ||
    haystack.includes('android') ||
    haystack.includes('ios') ||
    haystack.includes('flutter')
  ) {
    return 'smartphone';
  }
  if (haystack.includes('ui') || haystack.includes('ux') || haystack.includes('thiết kế') || haystack.includes('design')) {
    return 'design_services';
  }
  if (haystack.includes('security') || haystack.includes('bảo mật') || haystack.includes('an toàn')) {
    return 'security';
  }
  if (haystack.includes('database') || haystack.includes('cơ sở dữ liệu') || haystack.includes('sql')) {
    return 'database';
  }
  if (haystack.includes('system') || haystack.includes('kiến trúc') || haystack.includes('mạng')) {
    return 'hub';
  }
  if (haystack.includes('blockchain') || haystack.includes('web3') || haystack.includes('crypto')) {
    return 'token';
  }
  if (haystack.includes('game')) {
    return 'sports_esports';
  }
  if (haystack.includes('test') || haystack.includes('qa')) {
    return 'bug_report';
  }

  return 'category';
}

/**
 * Section 4: Curated Learning Paths & Real Category Grid (up to 12 categories from DB).
 * Displays real course count ONLY when returned by backend API; never fabricates counts.
 */
export function HomeCategoryGrid({
  categories,
  totalCategoriesCount,
  isLoading,
  error,
  onRetry,
}: HomeCategoryGridProps) {
  const visibleCategories = categories.slice(0, 12);
  const displayCount = totalCategoriesCount ?? visibleCategories.length;

  return (
    <section id="learning-paths" aria-label="Danh mục và Lộ trình công nghệ" className="flex flex-col gap-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-[20px] font-bold text-[#0F172A] dark:text-[#f4eeff]">
            Danh mục &amp; Lộ trình công nghệ
          </h2>
          <p className="text-[13px] text-[#475569] dark:text-[#b4a9c7] mt-0.5">
            {displayCount > 0
              ? `${displayCount} lĩnh vực trọng tâm được tổ chức theo lộ trình thực chiến`
              : 'Khám phá các lĩnh vực trọng tâm và lộ trình học tập theo chuẩn kỹ sư phần mềm'}
          </p>
        </div>

        <Link
          href="/roadmap"
          className="text-[13px] font-semibold text-[#4F46E5] dark:text-[#a5b4fc] hover:underline flex items-center gap-1 shrink-0 w-fit"
        >
          <span>Xem tất cả lộ trình</span>
          <span className="material-symbols-outlined text-[17px]">chevron_right</span>
        </Link>
      </div>

      {/* Loading Skeleton */}
      {isLoading ? (
        <div
          aria-label="Đang tải danh mục khóa học"
          className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5"
        >
          {Array.from({ length: 8 }).map((_, idx) => (
            <div
              key={idx}
              className="bg-white dark:bg-[#1d1926] border border-[#E2E8F0] dark:border-[#2f2742] rounded-xl p-4 flex items-center gap-3.5 animate-pulse"
            >
              <div className="w-10 h-10 rounded-lg bg-[#EEF2FF] dark:bg-[#282136] shrink-0" />
              <div className="flex-1 space-y-2">
                <div className="h-3.5 w-24 rounded bg-[#E2E8F0] dark:bg-[#342a47]" />
                <div className="h-2.5 w-16 rounded bg-[#F1F5F9] dark:bg-[#282136]" />
              </div>
            </div>
          ))}
        </div>
      ) : error ? (
        /* Local Non-blocking Error State */
        <div className="bg-white dark:bg-[#1d1926] border border-[#E2E8F0] dark:border-[#2f2742] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
          <div className="flex items-center gap-3">
            <span className="material-symbols-outlined text-amber-500 text-[22px]">info</span>
            <div>
              <p className="text-sm font-semibold text-[#0F172A] dark:text-[#f4eeff]">
                Chưa tải được danh mục khóa học
              </p>
              <p className="text-xs text-[#475569] dark:text-[#b4a9c7]">{error}</p>
            </div>
          </div>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="px-3.5 py-2 rounded-lg bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-semibold transition-colors cursor-pointer shrink-0"
            >
              Thử lại
            </button>
          )}
        </div>
      ) : visibleCategories.length === 0 ? (
        /* Clean Empty State */
        <div className="bg-white dark:bg-[#1d1926] border border-[#E2E8F0] dark:border-[#2f2742] rounded-xl p-6 text-center flex flex-col items-center gap-2">
          <span className="material-symbols-outlined text-[#4F46E5] dark:text-[#a5b4fc] text-[28px]">
            category
          </span>
          <p className="text-sm font-semibold text-[#0F172A] dark:text-[#f4eeff]">
            Chưa có danh mục nào được kích hoạt
          </p>
          <Link
            href="/courses"
            className="text-xs font-semibold text-[#4F46E5] dark:text-[#a5b4fc] hover:underline"
          >
            Xem toàn bộ khóa học
          </Link>
        </div>
      ) : (
        /* Real 12-Category Responsive Grid */
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3.5">
          {visibleCategories.map((cat) => {
            const catId = cat.id || cat._id || cat.slug;
            const iconName = resolveCategoryIcon(cat);
            const courseCount = getCategoryCourseCount(cat);

            return (
              <Link
                key={catId}
                href={`/courses?category=${encodeURIComponent(catId)}`}
                className="group bg-white dark:bg-[#1d1926] border border-[#E2E8F0] dark:border-[#2f2742] hover:border-[#4F46E5]/50 dark:hover:border-[#a5b4fc]/50 rounded-xl p-4 flex items-center gap-3.5 transition-all hover:shadow-sm"
              >
                <div className="w-10 h-10 rounded-lg bg-[#EEF2FF] dark:bg-indigo-950/60 text-[#4F46E5] dark:text-[#a5b4fc] flex items-center justify-center shrink-0">
                  <span className="material-symbols-outlined text-[20px]">{iconName}</span>
                </div>
                <div className="min-w-0 flex-1">
                  <div className="text-[14px] font-semibold text-[#0F172A] dark:text-[#f4eeff] group-hover:text-[#4F46E5] dark:group-hover:text-[#a5b4fc] truncate transition-colors">
                    {cat.name}
                  </div>
                  <div className="text-[12px] text-[#64748B] dark:text-[#a9a0b2] truncate">
                    {courseCount !== null
                      ? `${courseCount.toLocaleString('vi-VN')} khóa học`
                      : cat.description?.trim() || 'Khám phá khóa học'}
                  </div>
                </div>
              </Link>
            );
          })}
        </div>
      )}
    </section>
  );
}
