'use client';

import React from 'react';
import Link from 'next/link';
import { Course } from '@/types/course';
import { CourseCard, CourseCardSkeleton } from '@/components/course/course-card';

export type HomeCourseTab = 'popular' | 'newest' | 'free';

interface HomeFeaturedCoursesGridProps {
  courses: Course[];
  isLoading: boolean;
  error: string | null;
  activeTab: HomeCourseTab;
  onTabChange: (tab: HomeCourseTab) => void;
  selectedCategoryName?: string | null;
  onClearCategory?: () => void;
  onRetry?: () => void;
}

const COURSE_TABS: ReadonlyArray<{ id: HomeCourseTab; label: string }> = [
  { id: 'popular', label: 'Nổi bật' },
  { id: 'newest', label: 'Mới nhất' },
  { id: 'free', label: 'Miễn phí' },
];

/**
 * Section 5: Featured / Newest / Free Courses Grid (4 cards per row on desktop).
 * Powered strictly by real `GET /api/courses/` data and reuses TMdemy's `<CourseCard />`.
 */
export function HomeFeaturedCoursesGrid({
  courses,
  isLoading,
  error,
  activeTab,
  onTabChange,
  selectedCategoryName,
  onClearCategory,
  onRetry,
}: HomeFeaturedCoursesGridProps) {
  const exploreHref =
    activeTab === 'free'
      ? '/courses?type=free'
      : activeTab === 'newest'
      ? '/courses?sortBy=newest'
      : '/courses';

  return (
    <section id="featured-courses" aria-label="Khóa học nổi bật" className="flex flex-col gap-4">
      {/* Header + Filter Tabs */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-[20px] font-bold text-[#0F172A] dark:text-[#f4eeff]">
              {activeTab === 'free'
                ? 'Khóa học miễn phí'
                : activeTab === 'newest'
                ? 'Khóa học mới cập nhật'
                : 'Khóa học nổi bật'}
            </h2>
            {selectedCategoryName && (
              <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full bg-[#EEF2FF] dark:bg-indigo-950/60 text-[#4F46E5] dark:text-[#a5b4fc] text-xs font-semibold">
                <span>{selectedCategoryName}</span>
                {onClearCategory && (
                  <button
                    type="button"
                    onClick={onClearCategory}
                    aria-label="Xóa lọc danh mục"
                    className="hover:text-[#0F172A] dark:hover:text-white cursor-pointer flex items-center"
                  >
                    <span className="material-symbols-outlined text-[14px]">close</span>
                  </button>
                )}
              </span>
            )}
          </div>
          <p className="text-[13px] text-[#475569] dark:text-[#b4a9c7] mt-0.5">
            Nội dung cập nhật theo công nghệ thực tế tại doanh nghiệp
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-3">
          {/* Tab Switcher */}
          <div
            role="tablist"
            aria-label="Lọc danh sách khóa học"
            className="inline-flex items-center p-1 rounded-lg bg-[#F1F5F9] dark:bg-[#221d2d] border border-[#E2E8F0] dark:border-[#352e43]"
          >
            {COURSE_TABS.map((tab) => {
              const isSelected = activeTab === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isSelected}
                  onClick={() => onTabChange(tab.id)}
                  className={`px-3 py-1 rounded-md text-xs font-semibold transition-colors cursor-pointer ${
                    isSelected
                      ? 'bg-white dark:bg-[#1d1926] text-[#4F46E5] dark:text-[#a5b4fc] shadow-2xs'
                      : 'text-[#475569] dark:text-[#b4a9c7] hover:text-[#0F172A] dark:hover:text-[#f4eeff]'
                  }`}
                >
                  {tab.label}
                </button>
              );
            })}
          </div>

          <Link
            href={exploreHref}
            className="text-[13px] font-semibold text-[#4F46E5] dark:text-[#a5b4fc] hover:underline flex items-center gap-1 shrink-0"
          >
            <span>Khám phá thêm</span>
            <span className="material-symbols-outlined text-[17px]">chevron_right</span>
          </Link>
        </div>
      </div>

      {/* Loading Skeleton */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <CourseCardSkeleton count={4} />
        </div>
      ) : error ? (
        /* Local Non-blocking Error State */
        <div className="bg-white dark:bg-[#1d1926] border border-[#E2E8F0] dark:border-[#2f2742] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
          <div className="flex items-center gap-3">
            <span className="material-symbols-outlined text-amber-500 text-[22px]">info</span>
            <div>
              <p className="text-sm font-semibold text-[#0F172A] dark:text-[#f4eeff]">
                Không thể tải danh sách khóa học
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
      ) : courses.length === 0 ? (
        /* Clean Empty State */
        <div className="bg-white dark:bg-[#1d1926] border border-[#E2E8F0] dark:border-[#2f2742] rounded-xl p-8 text-center flex flex-col items-center gap-3 shadow-2xs">
          <div className="w-12 h-12 rounded-full bg-[#EEF2FF] dark:bg-[#282136] text-[#4F46E5] dark:text-[#a5b4fc] flex items-center justify-center">
            <span className="material-symbols-outlined text-[26px]">menu_book</span>
          </div>
          <div className="space-y-1 max-w-md">
            <h3 className="text-sm font-bold text-[#0F172A] dark:text-[#f4eeff]">
              Chưa tìm thấy khóa học phù hợp
            </h3>
            <p className="text-xs text-[#475569] dark:text-[#b4a9c7]">
              {selectedCategoryName
                ? `Hiện chưa có khóa học nào thuộc danh mục "${selectedCategoryName}" ở mục này.`
                : 'Danh sách khóa học đang được cập nhật. Bạn có thể xem toàn bộ khóa học trên TMdemy.'}
            </p>
          </div>
          <div className="flex items-center gap-2 mt-1">
            {selectedCategoryName && onClearCategory && (
              <button
                type="button"
                onClick={onClearCategory}
                className="px-4 py-2 rounded-lg border border-[#E2E8F0] dark:border-[#352e43] text-xs font-semibold text-[#0F172A] dark:text-[#f4eeff] hover:bg-[#F8FAFC] dark:hover:bg-[#251f33] cursor-pointer"
              >
                Xem tất cả danh mục
              </button>
            )}
            <Link
              href="/courses"
              className="px-4 py-2 rounded-lg bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-semibold transition-colors"
            >
              Đi đến trang Khóa học
            </Link>
          </div>
        </div>
      ) : (
        /* Real 4-column Course Grid */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {courses.slice(0, 8).map((course) => (
            <CourseCard key={course.id} course={course} />
          ))}
        </div>
      )}
    </section>
  );
}

interface HomeFreeCoursesStripProps {
  courses: Course[];
  isLoading: boolean;
}

/**
 * Dedicated Free Courses Strip for Guests (matching Stitch logged-out Homepage).
 * Renders ONLY when real free courses exist in DB (or while loading); renders nothing if DB has 0 free courses.
 */
export function HomeFreeCoursesStrip({ courses, isLoading }: HomeFreeCoursesStripProps) {
  if (!isLoading && courses.length === 0) {
    return null;
  }

  return (
    <section id="free-courses" aria-label="Khóa học miễn phí" className="flex flex-col gap-4">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <h2 className="text-[20px] font-bold text-[#0F172A] dark:text-[#f4eeff]">
            Khóa học miễn phí
          </h2>
          <p className="text-[13px] text-[#475569] dark:text-[#b4a9c7] mt-0.5">
            Bắt đầu học thử ngay với các khóa học miễn phí từ giảng viên TMdemy
          </p>
        </div>
        <Link
          href="/courses?type=free"
          className="text-[13px] font-semibold text-[#4F46E5] dark:text-[#a5b4fc] hover:underline flex items-center gap-1 shrink-0 w-fit"
        >
          <span>Xem tất cả khóa miễn phí</span>
          <span className="material-symbols-outlined text-[17px]">chevron_right</span>
        </Link>
      </div>

      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          <CourseCardSkeleton count={4} />
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {courses.slice(0, 4).map((course) => (
            <CourseCard key={course.id} course={course} />
          ))}
        </div>
      )}
    </section>
  );
}
