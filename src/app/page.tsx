'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Link from 'next/link';
import { AppShell } from '@/components/layout/app-shell';
import { useAuth } from '@/hooks/use-auth';
import { useGamification } from '@/contexts/gamification-context';
import { StreakWeeklyCard } from '@/components/gamification/streak-weekly-card';
import { getStreakStatusCopy } from '@/types/gamification';
import { enrollmentService } from '@/services/enrollment.service';
import { progressService } from '@/services/progress.service';
import { categoryService } from '@/services/category.service';
import { courseService } from '@/services/course.service';
import { PublicTeacherItem, userService } from '@/services/user.service';
import { ApiEnrollmentItem } from '@/types/enrollment';
import { ApiCourseProgressData } from '@/types/progress';
import { ApiCategoryItem } from '@/types/category';
import { Course, DEFAULT_COURSE_THUMBNAIL, GetCoursesParams, mapApiCourseToCourse } from '@/types/course';
import { LearningPathDashboardCard } from '@/components/home/learning-path-dashboard-card';
import { PersonalizedRecommendationsSection } from '@/components/home/personalized-recommendations-section';
import { SectionErrorBoundary } from '@/components/home/section-error-boundary';
import { HeroActiveCourseSummary, HomeHeroSection } from '@/components/home/home-hero-section';
import {
  ContinueLearningCourseItem,
  HomeContinueLearningStrip,
} from '@/components/home/home-continue-learning-strip';
import { HomeCategoryGrid } from '@/components/home/home-category-grid';
import {
  HomeCourseTab,
  HomeFeaturedCoursesGrid,
  HomeFreeCoursesStrip,
} from '@/components/home/home-featured-courses-grid';
import { HomeTeachersSection } from '@/components/home/home-teachers-section';
import { HomeAiCapabilitiesStrip, HomeFooter } from '@/components/home/home-ai-capabilities-strip';

export default function HomePage() {
  const { user, isLoading: isAuthLoading } = useAuth();
  const {
    xpSummary,
    streak,
    position,
    isLoading: isGamificationLoading,
  } = useGamification();

  const isAuthenticated = Boolean(user);
  const streakCopy = getStreakStatusCopy(streak);

  // Real Categories State (GET /api/categories/?limit=12)
  const [categories, setCategories] = useState<ApiCategoryItem[]>([]);
  const [totalCategoriesCount, setTotalCategoriesCount] = useState<number | null>(null);
  const [isLoadingCategories, setIsLoadingCategories] = useState(true);
  const [categoriesError, setCategoriesError] = useState<string | null>(null);
  const [categoriesReloadKey, setCategoriesReloadKey] = useState(0);

  // Real Featured / Newest / Free Courses State (GET /api/courses/)
  const [activeCourseTab, setActiveCourseTab] = useState<HomeCourseTab>('popular');
  const [featuredCourses, setFeaturedCourses] = useState<Course[]>([]);
  const [totalCoursesCount, setTotalCoursesCount] = useState<number | null>(null);
  const [isLoadingFeatured, setIsLoadingFeatured] = useState(true);
  const [featuredError, setFeaturedError] = useState<string | null>(null);
  const [featuredReloadKey, setFeaturedReloadKey] = useState(0);

  // Real Public Teachers State (GET /api/users/teachers)
  const [teachers, setTeachers] = useState<PublicTeacherItem[]>([]);
  const [totalTeachersCount, setTotalTeachersCount] = useState<number | null>(null);
  const [isLoadingTeachers, setIsLoadingTeachers] = useState(true);
  const [teachersError, setTeachersError] = useState<string | null>(null);
  const [teachersReloadKey, setTeachersReloadKey] = useState(0);

  // Real Free Courses Strip for Guests (GET /api/courses/?type=free&limit=4)
  const [freeCourses, setFreeCourses] = useState<Course[]>([]);
  const [isLoadingFreeCourses, setIsLoadingFreeCourses] = useState(false);

  // Real Authenticated Enrollments & Progress State
  const [realEnrollments, setRealEnrollments] = useState<ApiEnrollmentItem[]>([]);
  const [progressMap, setProgressMap] = useState<Record<string, ApiCourseProgressData>>({});
  const [isLoadingEnrollments, setIsLoadingEnrollments] = useState(false);
  const [enrollmentsError, setEnrollmentsError] = useState<string | null>(null);
  const [enrollmentsReloadKey, setEnrollmentsReloadKey] = useState(0);

  // 1. Fetch real categories from GET /api/categories/
  useEffect(() => {
    let isCurrent = true;
    const controller = new AbortController();

    async function loadCategories() {
      await Promise.resolve();
      if (!isCurrent) return;
      setIsLoadingCategories(true);
      setCategoriesError(null);

      try {
        const res = await categoryService.getCategories(
          { limit: 12 },
          { signal: controller.signal }
        );
        if (!isCurrent) return;

        if (res.success && res.data?.categories) {
          setCategories(res.data.categories);
          const total =
            typeof res.data.pagination?.total === 'number'
              ? res.data.pagination.total
              : res.data.categories.length;
          setTotalCategoriesCount(total);
        } else {
          setCategories([]);
          setTotalCategoriesCount(0);
        }
      } catch (err: unknown) {
        if (!isCurrent) return;
        if (err instanceof Error && err.name === 'AbortError') return;
        setCategoriesError(
          err instanceof Error ? err.message : 'Không thể tải danh mục khóa học.'
        );
      } finally {
        if (isCurrent) setIsLoadingCategories(false);
      }
    }

    void loadCategories();

    return () => {
      isCurrent = false;
      controller.abort();
    };
  }, [categoriesReloadKey]);

  // 2. Fetch real courses from GET /api/courses/ (filters by activeCourseTab)
  useEffect(() => {
    let isCurrent = true;
    const controller = new AbortController();

    async function loadFeaturedCourses() {
      await Promise.resolve();
      if (!isCurrent) return;
      setIsLoadingFeatured(true);
      setFeaturedError(null);

      try {
        const params: GetCoursesParams = {
          limit: 8,
          sortBy: activeCourseTab === 'newest' ? 'createdAt' : 'sold',
        };

        if (activeCourseTab === 'free') {
          params.type = 'free';
        }

        const res = await courseService.getCourses(params, { signal: controller.signal });
        if (!isCurrent) return;

        if (res.success && res.data?.courses) {
          const mapped = res.data.courses.map(mapApiCourseToCourse);
          setFeaturedCourses(mapped);

          // Capture overall DB total courses when fetching the unfiltered popular catalog
          if (activeCourseTab === 'popular') {
            const total =
              typeof res.data.pagination?.total === 'number'
                ? res.data.pagination.total
                : mapped.length;
            setTotalCoursesCount(total);
          }
        } else {
          setFeaturedCourses([]);
        }
      } catch (err: unknown) {
        if (!isCurrent) return;
        if (err instanceof Error && err.name === 'AbortError') return;
        setFeaturedError(
          err instanceof Error ? err.message : 'Không thể tải danh sách khóa học.'
        );
      } finally {
        if (isCurrent) setIsLoadingFeatured(false);
      }
    }

    void loadFeaturedCourses();

    return () => {
      isCurrent = false;
      controller.abort();
    };
  }, [activeCourseTab, featuredReloadKey]);

  // 2.5. Fetch real active teachers from GET /api/users/teachers
  useEffect(() => {
    let isCurrent = true;
    const controller = new AbortController();

    async function loadTeachers() {
      await Promise.resolve();
      if (!isCurrent) return;
      setIsLoadingTeachers(true);
      setTeachersError(null);

      try {
        const res = await userService.getPublicTeachers(
          { page: 1, limit: 8 },
          { signal: controller.signal }
        );
        if (!isCurrent) return;

        if (res.success && res.data?.teachers) {
          setTeachers(res.data.teachers);
          const total =
            typeof res.data.pagination?.total === 'number'
              ? res.data.pagination.total
              : res.data.teachers.length;
          setTotalTeachersCount(total);
        } else {
          setTeachers([]);
          setTotalTeachersCount(0);
        }
      } catch (err: unknown) {
        if (!isCurrent) return;
        if (err instanceof Error && err.name === 'AbortError') return;
        setTeachersError(
          err instanceof Error ? err.message : 'Không thể tải danh sách giảng viên.'
        );
      } finally {
        if (isCurrent) setIsLoadingTeachers(false);
      }
    }

    void loadTeachers();

    return () => {
      isCurrent = false;
      controller.abort();
    };
  }, [teachersReloadKey]);

  // 3. Fetch real free courses strip for guests (GET /api/courses/?type=free&limit=4)
  useEffect(() => {
    let isCurrent = true;
    const controller = new AbortController();

    async function loadGuestFreeCourses() {
      await Promise.resolve();
      if (!isCurrent) return;

      if (isAuthLoading || isAuthenticated) {
        setFreeCourses([]);
        setIsLoadingFreeCourses(false);
        return;
      }

      setIsLoadingFreeCourses(true);
      try {
        const res = await courseService.getCourses(
          { type: 'free', sortBy: 'sold', limit: 4 },
          { signal: controller.signal }
        );
        if (!isCurrent) return;
        if (res.success && res.data?.courses) {
          setFreeCourses(res.data.courses.map(mapApiCourseToCourse));
        } else {
          setFreeCourses([]);
        }
      } catch {
        if (isCurrent) setFreeCourses([]);
      } finally {
        if (isCurrent) setIsLoadingFreeCourses(false);
      }
    }

    void loadGuestFreeCourses();

    return () => {
      isCurrent = false;
      controller.abort();
    };
  }, [isAuthLoading, isAuthenticated]);

  // 4. Fetch real enrollments & per-course progress ONLY when authenticated
  useEffect(() => {
    let isCurrent = true;
    const controller = new AbortController();

    async function loadEnrollments() {
      await Promise.resolve();
      if (!isCurrent) return;

      if (!user) {
        setRealEnrollments([]);
        setProgressMap({});
        setEnrollmentsError(null);
        setIsLoadingEnrollments(false);
        return;
      }

      setIsLoadingEnrollments(true);
      setEnrollmentsError(null);

      try {
        const res = await enrollmentService.getMyEnrollments({ signal: controller.signal });
        if (!isCurrent) return;

        if (res.success && Array.isArray(res.data)) {
          const valid = res.data.filter(
            (e) => e && e.course && (e.course.slug || e.course.id || e.course._id)
          );
          setRealEnrollments(valid);

          const courseIds = valid
            .map((e) => e.courseId || e.course?.id || e.course?._id)
            .filter((id): id is string => Boolean(id));
          const uniqueCourseIds = Array.from(new Set(courseIds)).slice(0, 5);

          if (uniqueCourseIds.length > 0) {
            const progressResults = await Promise.allSettled(
              uniqueCourseIds.map(async (cId) => {
                const pRes = await progressService.getCourseProgress(cId, {
                  signal: controller.signal,
                });
                return { cId, data: pRes.data };
              })
            );

            if (isCurrent) {
              const newMap: Record<string, ApiCourseProgressData> = {};
              progressResults.forEach((result) => {
                if (result.status === 'fulfilled' && result.value?.data) {
                  newMap[result.value.cId] = result.value.data;
                }
              });
              setProgressMap(newMap);
            }
          }
        } else {
          setRealEnrollments([]);
        }
      } catch (err: unknown) {
        if (!isCurrent) return;
        if (err instanceof Error && err.name === 'AbortError') return;
        setEnrollmentsError(
          err instanceof Error ? err.message : 'Vui lòng thử lại sau.'
        );
      } finally {
        if (isCurrent) setIsLoadingEnrollments(false);
      }
    }

    void loadEnrollments();

    return () => {
      isCurrent = false;
      controller.abort();
    };
  }, [user, enrollmentsReloadKey]);

  // Map & sort real enrollments (active in-progress first -> not-started -> completed)
  const continueLearningItems = useMemo<ContinueLearningCourseItem[]>(() => {
    const getNextLesson = (courseId: string) => {
      const detailed = progressMap[courseId];
      if (!detailed || !detailed.lessons || detailed.lessons.length === 0) return null;
      const sorted = [...detailed.lessons].sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
      const nextUncompleted = sorted.find((l) => !l.completed);
      if (nextUncompleted) {
        return {
          id: nextUncompleted.id || nextUncompleted._id || '',
          title: nextUncompleted.title || '',
        };
      }
      const first = sorted[0];
      return {
        id: first.id || first._id || '',
        title: first.title || '',
      };
    };

    const sorted = [...realEnrollments].sort((a, b) => {
      const cIdA = a.courseId || a.course?.id || a.course?._id || '';
      const cIdB = b.courseId || b.course?.id || b.course?._id || '';
      const progA = progressMap[cIdA]?.percent ?? a.progress ?? 0;
      const progB = progressMap[cIdB]?.percent ?? b.progress ?? 0;
      const isDoneA = progA >= 100 || a.status === 'COMPLETED';
      const isDoneB = progB >= 100 || b.status === 'COMPLETED';

      const inProgA = progA > 0 && !isDoneA ? 1 : 0;
      const inProgB = progB > 0 && !isDoneB ? 1 : 0;
      if (inProgB !== inProgA) return inProgB - inProgA;
      if (isDoneA !== isDoneB) return isDoneA ? 1 : -1;

      return (
        new Date(b.enrolledAt || b.createdAt || 0).getTime() -
        new Date(a.enrolledAt || a.createdAt || 0).getTime()
      );
    });

    return sorted.reduce<ContinueLearningCourseItem[]>((acc, item) => {
      const course = item.course;
      if (!course) return acc;

      const cId = item.courseId || course.id || course._id || '';
      const cSlug = course.slug || cId;
      if (!cSlug) return acc;

      const progressDetail = progressMap[cId];
      const progressPercent = Math.min(
        100,
        Math.max(
          0,
          Math.round(
            progressDetail?.percent !== undefined
              ? progressDetail.percent
              : item.progress ?? 0
          )
        )
      );
      const isCompleted = progressPercent >= 100 || item.status === 'COMPLETED';
      const nextLesson = getNextLesson(cId);
      const learnUrl =
        !isCompleted && nextLesson?.id
          ? `/learn/${cSlug}?lesson=${encodeURIComponent(nextLesson.id)}`
          : `/learn/${cSlug}`;

      const rawThumb = course.image;
      const thumbnail =
        rawThumb && rawThumb.trim() && rawThumb !== 'null' && rawThumb !== 'undefined'
          ? rawThumb
          : DEFAULT_COURSE_THUMBNAIL;

      const rawCategory = (course as { category?: { name?: string } | null }).category;
      const categoryName =
        rawCategory && typeof rawCategory === 'object' && typeof rawCategory.name === 'string'
          ? rawCategory.name
          : undefined;

      acc.push({
        id: item.id || item._id || cSlug,
        slug: cSlug,
        title: course.title || 'Khóa học TMdemy',
        thumbnail,
        categoryName: categoryName || undefined,
        progressPercent,
        completedLessons: progressDetail?.completedLessons ?? 0,
        totalLessons: progressDetail?.totalLessons ?? 0,
        isCompleted,
        nextLessonTitle: nextLesson?.title || undefined,
        learnUrl,
      });

      return acc;
    }, []);
  }, [realEnrollments, progressMap]);

  const primaryCourse = continueLearningItems[0] || null;

  const heroActiveCourse: HeroActiveCourseSummary | null = primaryCourse
    ? {
        slug: primaryCourse.slug,
        title: primaryCourse.title,
        progressPercent: primaryCourse.progressPercent,
        completedLessons: primaryCourse.completedLessons,
        totalLessons: primaryCourse.totalLessons,
        nextLessonTitle: primaryCourse.nextLessonTitle,
        learnUrl: primaryCourse.learnUrl,
      }
    : null;

  const heroClassroomUrl = primaryCourse
    ? primaryCourse.learnUrl
    : isAuthenticated
    ? '/my-courses'
    : '/courses';

  const streakPillText = isAuthenticated
    ? isGamificationLoading && !streak
      ? 'Đang đồng bộ chuỗi học tập...'
      : streakCopy.heroPill
    : 'Nền tảng đào tạo công nghệ thế hệ mới';

  return (
    <AppShell>
      <div className="min-h-[calc(100vh-4rem)] bg-[#F8FAFC] dark:bg-[#131118] flex flex-col">
        {/* MAIN CANVAS CONTAINER */}
        <div className="w-full max-w-[1360px] mx-auto px-4 md:px-8 py-6 md:py-8 flex flex-col gap-8 md:gap-10 flex-1">
          {/* 2. HERO / FIRST-FOLD SECTION (Stitch Section 2: 2-Column Asymmetric) */}
          <SectionErrorBoundary title="Phần giới thiệu trang chủ">
            <HomeHeroSection
              isAuthenticated={isAuthenticated}
              username={user?.username}
              streakPillText={streakPillText}
              heroClassroomUrl={heroClassroomUrl}
              activeCourse={heroActiveCourse}
              totalCoursesCount={totalCoursesCount}
              totalCategoriesCount={totalCategoriesCount}
              isLoadingCatalogMeta={isLoadingCategories || isLoadingFeatured}
            />
          </SectionErrorBoundary>

          {/* 2.5. URGENT AT_RISK STREAK WARNING BANNER (Authenticated Users Only) */}
          {isAuthenticated && streakCopy.atRiskWarning && (
            <div
              role="status"
              className="rounded-xl bg-amber-50 dark:bg-amber-950/35 border border-amber-300/80 dark:border-amber-800/60 px-5 py-3.5 shadow-2xs flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            >
              <p className="text-xs sm:text-sm font-semibold text-amber-900 dark:text-amber-200 leading-relaxed">
                {streakCopy.atRiskWarning}
              </p>
              <Link
                href={realEnrollments.length > 0 ? '/my-courses' : '/courses'}
                className="inline-flex items-center justify-center px-4 py-2 rounded-lg bg-amber-600 hover:bg-amber-700 text-white text-xs font-bold shadow-2xs transition-colors shrink-0"
              >
                Học ngay để giữ chuỗi
              </Link>
            </div>
          )}

          {/* 3. CONTINUE LEARNING STRIP + REAL WEEKLY STREAK TRACKER */}
          {isAuthenticated || isAuthLoading ? (
            <div className="grid grid-cols-1 xl:grid-cols-12 gap-5 items-start">
              <div className="xl:col-span-8 flex flex-col gap-5">
                <SectionErrorBoundary title="Khóa học đang học">
                  <HomeContinueLearningStrip
                    isAuthenticated={isAuthenticated}
                    isAuthLoading={isAuthLoading}
                    isLoadingEnrollments={isLoadingEnrollments}
                    enrollmentsError={enrollmentsError}
                    onRetryEnrollments={() => setEnrollmentsReloadKey((k) => k + 1)}
                    items={continueLearningItems}
                    totalEnrolledCount={realEnrollments.length}
                  />
                </SectionErrorBoundary>

                <SectionErrorBoundary title="Lộ trình học AI cá nhân hóa">
                  <LearningPathDashboardCard />
                </SectionErrorBoundary>
              </div>

              <div className="xl:col-span-4 flex flex-col gap-4">
                <SectionErrorBoundary title="Chuỗi chuyên cần tuần này">
                  <StreakWeeklyCard
                    streak={streak}
                    isLoading={isAuthLoading || isGamificationLoading}
                    ctaHref={realEnrollments.length > 0 ? '/my-courses' : '/courses'}
                  />
                </SectionErrorBoundary>

                {/* Compact Real Gamification Summary Pill (Only when real xpSummary exists) */}
                {isAuthenticated && xpSummary && (
                  <div className="bg-white dark:bg-[#1d1926] border border-[#E2E8F0] dark:border-[#2f2742] rounded-xl px-4 py-3.5 flex items-center justify-between gap-3 shadow-2xs">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <div className="w-9 h-9 rounded-lg bg-[#EEF2FF] dark:bg-indigo-950/60 text-[#4F46E5] dark:text-[#a5b4fc] flex items-center justify-center shrink-0">
                        <span className="material-symbols-outlined text-[20px]">
                          workspace_premium
                        </span>
                      </div>
                      <div className="min-w-0">
                        <p className="text-xs font-bold text-[#0F172A] dark:text-[#f4eeff] truncate tabular-nums">
                          {xpSummary.xpTotal.toLocaleString('vi-VN')} XP • {xpSummary.rank.name}
                        </p>
                        <p className="text-[11px] text-[#64748B] dark:text-[#a9a0b2] truncate">
                          {position !== null
                            ? `Xếp hạng #${position.rank} toàn hệ thống`
                            : 'Tiếp tục hoàn thành bài học để tăng hạng'}
                        </p>
                      </div>
                    </div>
                    <Link
                      href="/leaderboard"
                      className="text-xs font-semibold text-[#4F46E5] dark:text-[#a5b4fc] hover:underline shrink-0"
                    >
                      Xếp hạng
                    </Link>
                  </div>
                )}
              </div>
            </div>
          ) : (
            <SectionErrorBoundary title="Bắt đầu hành trình học tập">
              <HomeContinueLearningStrip
                isAuthenticated={false}
                isAuthLoading={false}
                isLoadingEnrollments={false}
                enrollmentsError={null}
                items={[]}
                totalEnrolledCount={0}
              />
            </SectionErrorBoundary>
          )}

          {/* 4. CURATED LEARNING PATHS & REAL CATEGORY GRID (Stitch Section 4) */}
          <SectionErrorBoundary title="Danh mục và lộ trình công nghệ">
            <HomeCategoryGrid
              categories={categories}
              totalCategoriesCount={totalCategoriesCount}
              isLoading={isLoadingCategories}
              error={categoriesError}
              onRetry={() => setCategoriesReloadKey((k) => k + 1)}
            />
          </SectionErrorBoundary>

          {/* 5. FREE COURSES SECTION FOR GUESTS (Real DB free courses only) */}
          {!isAuthenticated && !isAuthLoading && (
            <SectionErrorBoundary title="Khóa học miễn phí">
              <HomeFreeCoursesStrip
                courses={freeCourses}
                isLoading={isLoadingFreeCourses}
              />
            </SectionErrorBoundary>
          )}

          {/* 6. PERSONALIZED RECOMMENDATIONS (Authenticated: AI + graceful DB popular fallback) */}
          <SectionErrorBoundary title="Đề xuất dành cho bạn">
            <PersonalizedRecommendationsSection
              limit={8}
              columns={4}
              categories={categories}
            />
          </SectionErrorBoundary>

          {/* 7. FEATURED / NEWEST / FREE COURSES GRID (Stitch Section 5, 4 cards/row) */}
          <SectionErrorBoundary title="Khóa học nổi bật">
            <HomeFeaturedCoursesGrid
              courses={featuredCourses}
              isLoading={isLoadingFeatured}
              error={featuredError}
              activeTab={activeCourseTab}
              onTabChange={setActiveCourseTab}
              onRetry={() => setFeaturedReloadKey((k) => k + 1)}
            />
          </SectionErrorBoundary>

          {/* 7.5. DEDICATED FEATURED TEACHERS SECTION (GET /api/users/teachers) */}
          <SectionErrorBoundary title="Đội ngũ giảng viên">
            <HomeTeachersSection
              teachers={teachers}
              totalTeachersCount={totalTeachersCount}
              isLoading={isLoadingTeachers}
              error={teachersError}
              onRetry={() => setTeachersReloadKey((k) => k + 1)}
            />
          </SectionErrorBoundary>

          {/* 8. AI LEARNING CAPABILITIES STRIP (Stitch Section 6) */}
          <SectionErrorBoundary title="Trải nghiệm học tập thông minh">
            <HomeAiCapabilitiesStrip
              isAuthenticated={isAuthenticated}
              heroClassroomUrl={heroClassroomUrl}
            />
          </SectionErrorBoundary>
        </div>

        {/* 9. CLEAN SAAS FOOTER (Stitch Section 8) */}
        <HomeFooter />
      </div>
    </AppShell>
  );
}
