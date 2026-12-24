'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { CourseCard } from '@/components/course/course-card';
import { CourseCardSkeleton } from '@/components/course/course-card-skeleton';
import { useAuth } from '@/hooks/use-auth';
import {
  UPSTREAM_POPULAR_FALLBACK_REASON,
  usePersonalizedRecommendations,
} from '@/hooks/use-recommendations';
import { ApiCategoryItem } from '@/types/category';

interface PersonalizedRecommendationsSectionProps {
  limit?: number;
  columns?: 2 | 3 | 4;
  className?: string;
  categories?: ApiCategoryItem[];
}

interface CategoryFilterOption {
  label: string;
  value?: string;
}

export function PersonalizedRecommendationsSection({
  limit = 8,
  columns = 4,
  className = '',
  categories = [],
}: PersonalizedRecommendationsSectionProps) {
  const { isAuthenticated, isLoading: isAuthLoading } = useAuth();
  const [selectedCategoryValue, setSelectedCategoryValue] = useState<string | undefined>(undefined);

  const preferredCategory = isAuthenticated ? selectedCategoryValue : undefined;

  const { courses, isLoading, error, fallbackUsed, fallbackReason, refetch } =
    usePersonalizedRecommendations({
      limit,
      enable_diversity: true,
      filter_completed: true,
      filter_enrolled: true,
      preferred_category_names: preferredCategory,
      fallbackToPopular: true,
    });

  const isPopularFallback =
    fallbackUsed && fallbackReason === UPSTREAM_POPULAR_FALLBACK_REASON;

  const categoryFilters: CategoryFilterOption[] = [
    { label: 'Tất cả', value: undefined },
    ...categories.slice(0, 4).map((cat) => ({
      label: cat.name,
      value: cat.name,
    })),
  ];

  const gridClass =
    columns === 4
      ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5'
      : columns === 3
      ? 'grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-5'
      : 'grid-cols-1 sm:grid-cols-2 gap-4';

  return (
    <section aria-label="Đề xuất dành cho bạn" className={`flex flex-col gap-4 ${className}`}>
      {/* Section Header with Title & Real Category Chips */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#EEF2FF] dark:bg-indigo-950/60 flex items-center justify-center text-[#4F46E5] dark:text-[#a5b4fc] shrink-0">
            <span className="material-symbols-outlined text-[22px]">auto_awesome</span>
          </div>
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-[20px] font-bold text-[#0F172A] dark:text-[#f4eeff]">
                Đề xuất dành cho bạn
              </h2>
              {isPopularFallback && (
                <span className="px-2.5 py-0.5 rounded-full bg-[#EEF2FF] dark:bg-indigo-950/60 text-[#4F46E5] dark:text-[#a5b4fc] text-[11px] font-semibold">
                  Khóa học phổ biến
                </span>
              )}
            </div>
            <p className="text-[13px] text-[#475569] dark:text-[#b4a9c7] mt-0.5">
              {isPopularFallback
                ? 'Đang hiển thị các khóa học phổ biến nhất trên TMdemy trong lúc hệ thống gợi ý AI đồng bộ'
                : 'Dựa trên lộ trình học tập, lịch sử tương tác và sở thích chuyên ngành của bạn'}
            </p>
          </div>
        </div>

        {/* Real Category Filter Chips (Only when authenticated and DB categories exist) */}
        {isAuthenticated && categoryFilters.length > 1 && !isPopularFallback && (
          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0">
            {categoryFilters.map((filter) => {
              const isSelected = preferredCategory === filter.value;
              return (
                <button
                  key={filter.label}
                  type="button"
                  onClick={() => setSelectedCategoryValue(filter.value)}
                  className={`px-3 py-1.5 rounded-full text-xs font-semibold shrink-0 transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-[#4F46E5] text-white shadow-2xs'
                      : 'bg-[#F1F5F9] dark:bg-[#282136] text-[#475569] dark:text-[#cdc3d4] hover:bg-[#E2E8F0] dark:hover:bg-[#342a47]'
                  }`}
                >
                  {filter.label}
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Auth Loading State */}
      {isAuthLoading ? (
        <div className={`grid ${gridClass}`}>
          <CourseCardSkeleton count={limit > 4 ? 4 : limit} />
        </div>
      ) : !isAuthenticated ? (
        /* Unauthenticated Banner State: Zero protected requests sent */
        <div className="bg-white dark:bg-[#1d1926] rounded-xl p-5 md:p-6 border border-[#E2E8F0] dark:border-[#2f2742] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 shadow-[0_1px_2px_rgba(15,23,42,0.02)]">
          <div className="flex items-center gap-4">
            <div className="w-11 h-11 rounded-xl bg-[#EEF2FF] dark:bg-indigo-950/60 text-[#4F46E5] dark:text-[#a5b4fc] flex items-center justify-center shrink-0">
              <span className="material-symbols-outlined text-[24px]">psychology</span>
            </div>
            <div className="flex flex-col gap-1">
              <h3 className="text-[15px] font-semibold text-[#0F172A] dark:text-[#f4eeff]">
                Cá nhân hóa gợi ý khóa học theo mục tiêu của bạn
              </h3>
              <p className="text-[13px] text-[#475569] dark:text-[#b4a9c7] max-w-xl">
                Đăng nhập tài khoản TMdemy để hệ thống phân tích tiến độ, sở thích và đề xuất các khóa học phù hợp nhất.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2.5 shrink-0 w-full sm:w-auto">
            <Link
              href="/login"
              className="flex-1 sm:flex-none px-4 py-2 rounded-lg bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-semibold transition-colors shadow-xs flex items-center justify-center gap-1.5"
            >
              <span className="material-symbols-outlined text-[16px]">login</span>
              <span>Đăng nhập ngay</span>
            </Link>
            <Link
              href="/courses"
              className="flex-1 sm:flex-none px-4 py-2 rounded-lg bg-white dark:bg-[#251f33] hover:bg-[#F8FAFC] dark:hover:bg-[#312944] text-[#0F172A] dark:text-[#f4eeff] text-xs font-semibold transition-colors border border-[#E2E8F0] dark:border-[#3d3354] flex items-center justify-center gap-1"
            >
              <span>Xem tất cả</span>
              <span className="material-symbols-outlined text-[15px]">arrow_forward</span>
            </Link>
          </div>
        </div>
      ) : error ? (
        /* Local Non-blocking Error State with Retry */
        <div className="bg-white dark:bg-[#1d1926] rounded-xl p-5 border border-[#E2E8F0] dark:border-[#2f2742] shadow-2xs flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
          <div className="flex items-center gap-3">
            <span className="material-symbols-outlined text-amber-500 text-[22px]">
              info
            </span>
            <div>
              <p className="text-sm font-semibold text-[#0F172A] dark:text-[#f4eeff]">
                Tạm thời chưa tải được gợi ý khóa học
              </p>
              <p className="text-xs text-[#475569] dark:text-[#b4a9c7]">
                {error || 'Vui lòng thử lại hoặc khám phá toàn bộ danh mục khóa học.'}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => refetch()}
              className="px-3.5 py-2 rounded-lg bg-[#4F46E5] text-white text-xs font-semibold hover:bg-[#4338CA] transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[16px]">refresh</span>
              <span>Thử lại</span>
            </button>
            <Link
              href="/courses"
              className="px-3.5 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#352e43] text-xs font-semibold text-[#0F172A] dark:text-[#f4eeff] hover:bg-[#F8FAFC] dark:hover:bg-[#251f33]"
            >
              Xem khóa học
            </Link>
          </div>
        </div>
      ) : isLoading ? (
        /* Loading Skeletons */
        <div className={`grid ${gridClass}`}>
          <CourseCardSkeleton count={limit > 4 ? 4 : limit} />
        </div>
      ) : courses.length === 0 ? (
        /* Empty State */
        <div className="bg-white dark:bg-[#1d1926] rounded-xl p-8 border border-[#E2E8F0] dark:border-[#2f2742] text-center flex flex-col items-center justify-center gap-3 shadow-2xs">
          <div className="w-12 h-12 rounded-full bg-[#EEF2FF] dark:bg-[#282136] text-[#4F46E5] dark:text-[#a5b4fc] flex items-center justify-center">
            <span className="material-symbols-outlined text-[26px]">search_off</span>
          </div>
          <div className="flex flex-col gap-1 max-w-md">
            <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#f4eeff]">
              Chưa có đề xuất phù hợp
            </h3>
            <p className="text-xs text-[#475569] dark:text-[#b4a9c7]">
              Hãy khám phá thêm các khóa học trong danh mục để hệ thống ghi nhận sở thích và xây dựng gợi ý chính xác hơn cho bạn.
            </p>
          </div>
          <Link
            href="/courses"
            className="mt-1 px-4 py-2 rounded-lg bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-semibold transition-colors"
          >
            Khám phá danh mục khóa học
          </Link>
        </div>
      ) : (
        /* Success State: Course Cards preserving ranking order */
        <div className={`grid ${gridClass}`}>
          {courses.slice(0, limit).map((course) => (
            <CourseCard key={course.id} course={course} />
          ))}
        </div>
      )}
    </section>
  );
}
