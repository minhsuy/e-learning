'use client';

import React, { Suspense, useEffect, useState } from 'react';
import Link from 'next/link';
import { useParams, useRouter, useSearchParams } from 'next/navigation';
import { AlertCircle, ArrowLeft, Code2 } from 'lucide-react';
import { useAuthContext } from '@/contexts/auth-context';
import { courseService } from '@/services/course.service';
import { lessonService } from '@/services/lesson.service';
import { enrollmentService } from '@/services/enrollment.service';
import { orderService } from '@/services/order.service';
import { codingExerciseService } from '@/services/coding-exercise.service';
import { StudentCodingView } from '@/components/coding-exercise/student-coding-view';
import { CodingExercise, filterExercisesByLesson } from '@/types/coding-exercise';
import { ApiCourseDetail } from '@/types/course';
import { AppApiError } from '@/types/api';
import { toast } from '@/lib/toast';

function getExerciseId(ex?: CodingExercise | null): string {
  if (!ex) return '';
  return ex.id || (ex as { _id?: string })._id || '';
}

interface ResolvedCurriculumLesson {
  id: string;
  title: string;
  slug?: string;
}

function CodingStudioLoadingSkeleton() {
  return (
    <div className="h-screen w-full flex flex-col bg-slate-50 dark:bg-slate-950 animate-pulse">
      <div className="h-14 border-b border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 px-4 flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="h-6 w-28 rounded-lg bg-slate-200 dark:bg-slate-800" />
          <div className="h-6 w-48 rounded-lg bg-slate-100 dark:bg-slate-800/80" />
        </div>
        <div className="flex items-center gap-2">
          <div className="h-8 w-20 rounded-lg bg-slate-200 dark:bg-slate-800" />
          <div className="h-8 w-24 rounded-lg bg-indigo-200 dark:bg-indigo-950" />
        </div>
      </div>
      <div className="flex-1 flex flex-col lg:flex-row min-h-0">
        <div className="lg:w-[43%] border-r border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-5 space-y-4">
          <div className="h-6 w-2/3 rounded bg-slate-200 dark:bg-slate-800" />
          <div className="h-4 w-full rounded bg-slate-100 dark:bg-slate-800/70" />
          <div className="h-4 w-5/6 rounded bg-slate-100 dark:bg-slate-800/70" />
          <div className="h-24 w-full rounded-lg bg-slate-100 dark:bg-slate-800/70" />
        </div>
        <div className="flex-1 flex flex-col">
          <div className="flex-1 bg-[#0f172a]" />
          <div className="h-[44%] border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-4 space-y-2">
            <div className="h-7 w-56 rounded-lg bg-slate-100 dark:bg-slate-800" />
            <div className="h-20 w-full rounded-lg bg-slate-50 dark:bg-slate-800/60" />
          </div>
        </div>
      </div>
    </div>
  );
}

function CodingStudioContent() {
  const params = useParams();
  const searchParams = useSearchParams();
  const router = useRouter();

  const slug = (params?.slug as string) || '';
  const lessonParam = searchParams?.get('lesson')?.trim() || null;
  const exerciseParam = searchParams?.get('exercise')?.trim() || null;

  const { user, isAuthenticated, isLoading: isAuthLoading } = useAuthContext();

  const [course, setCourse] = useState<ApiCourseDetail | null>(null);
  const [exercises, setExercises] = useState<CodingExercise[]>([]);
  const [solvedIds, setSolvedIds] = useState<string[]>([]);
  const [resolvedLessonId, setResolvedLessonId] = useState<string | null>(lessonParam);
  const [resolvedLessonTitle, setResolvedLessonTitle] = useState<string | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isAuthorized, setIsAuthorized] = useState<boolean>(false);

  useEffect(() => {
    if (!slug) return;
    if (isAuthLoading) return;

    // Unauthenticated users are redirected to the course landing page
    if (!isAuthenticated || !user) {
      router.replace(`/courses/${slug}`);
      return;
    }

    let isMounted = true;
    const controller = new AbortController();

    async function bootstrapStudio() {
      await Promise.resolve();
      if (!isMounted) return;

      setIsLoading(true);
      setErrorMessage(null);
      setExercises([]);
      setSolvedIds([]);
      setResolvedLessonId(lessonParam);
      setResolvedLessonTitle(null);

      try {
        // 1. Resolve course by slug
        const courseRes = await courseService.getCourseBySlug(slug, {
          signal: controller.signal,
        });
        if (!isMounted || controller.signal.aborted) return;

        const courseData = courseRes.data;
        const courseId = courseData.id || courseData._id || '';
        setCourse(courseData);

        // 2. Verify enrollment (or course author / admin)
        const authorId = courseData.author?.id || courseData.author?._id;
        const currentUserId = user?.id || (user as { _id?: string })?._id;
        const isAuthorOrAdmin =
          Boolean(currentUserId && authorId && currentUserId === authorId) ||
          user?.role?.toLowerCase() === 'admin';

        let hasAccess = isAuthorOrAdmin;
        if (!hasAccess) {
          const [enrollRes, ordersRes] = await Promise.all([
            enrollmentService.getMyEnrollments({ signal: controller.signal }).catch(() => null),
            orderService
              .getMyOrders({ status: 'COMPLETED', limit: 100 }, { signal: controller.signal })
              .catch(() => null),
          ]);
          if (!isMounted || controller.signal.aborted) return;

          const enrolledViaRecord = Array.isArray(enrollRes?.data)
            ? enrollRes.data.some(
                (e) =>
                  e.status !== 'CANCELED' &&
                  e.status !== 'canceled' &&
                  ((courseId && (e.courseId === courseId || e.course?.id === courseId)) ||
                    e.course?.slug === slug)
              )
            : false;

          const enrolledViaOrder = Array.isArray(ordersRes?.data?.orders)
            ? ordersRes.data.orders.some(
                (o) =>
                  (o.status === 'COMPLETED' || o.status === 'completed') &&
                  ((courseId && (o.courseId === courseId || o.course?.id === courseId)) ||
                    o.course?.slug === slug)
              )
            : false;

          hasAccess = enrolledViaRecord || enrolledViaOrder;
        }

        if (!hasAccess) {
          router.replace(`/courses/${slug}`);
          return;
        }

        setIsAuthorized(true);

        // 3. Resolve curriculum lessons (used to find lesson title & canonical ID)
        const rawChapters = courseData.chapters || [];
        const embeddedLessons: ResolvedCurriculumLesson[] = [];
        for (const chap of rawChapters) {
          for (const l of chap.lessons || []) {
            const id = l.id || l._id || '';
            if (id) {
              embeddedLessons.push({ id, title: l.title, slug: l.slug });
            }
          }
        }

        let allCurriculumLessons: ResolvedCurriculumLesson[] = embeddedLessons;
        const matchesLessonParam = (l: ResolvedCurriculumLesson) =>
          Boolean(lessonParam && (l.id === lessonParam || l.slug === lessonParam));

        let matchedLesson: ResolvedCurriculumLesson | null = lessonParam
          ? embeddedLessons.find(matchesLessonParam) || null
          : null;

        // Fetch full chapter lessons if we didn't find lessonParam in embedded chapters
        // or if lessonParam wasn't provided (direct course studio visit).
        if (!matchedLesson || !lessonParam) {
          const fetchedLists = await Promise.all(
            rawChapters.map(async (chap) => {
              const chapId = chap.id || chap._id;
              if (chapId) {
                try {
                  const res = await lessonService.getLessonsByChapter(chapId, {
                    signal: controller.signal,
                  });
                  if (Array.isArray(res.data) && res.data.length > 0) {
                    return res.data
                      .map((l) => ({
                        id: l.id || l._id || '',
                        title: l.title,
                        slug: l.slug,
                      }))
                      .filter((l) => Boolean(l.id));
                  }
                } catch {
                  // Fallback to embedded chapter lessons
                }
              }
              return (chap.lessons || [])
                .map((l) => ({
                  id: l.id || l._id || '',
                  title: l.title,
                  slug: l.slug,
                }))
                .filter((l) => Boolean(l.id));
            })
          );

          const flattened = fetchedLists.flat();
          if (flattened.length > 0) {
            const seenLessonIds = new Set<string>();
            allCurriculumLessons = flattened.filter((l) => {
              if (seenLessonIds.has(l.id)) return false;
              seenLessonIds.add(l.id);
              return true;
            });
          }

          if (lessonParam) {
            matchedLesson = allCurriculumLessons.find(matchesLessonParam) || null;
          }
        }

        if (!isMounted || controller.signal.aborted) return;

        // 4. Strictly scope coding exercises to lessonParam when provided!
        const solvedSet = new Set<string>();

        if (lessonParam) {
          const canonicalLessonId = matchedLesson?.id || lessonParam;
          const [exRes, progRes] = await Promise.allSettled([
            codingExerciseService.getPublicExercisesByLesson(canonicalLessonId, {
              signal: controller.signal,
            }),
            codingExerciseService.getLessonCodingProgress(canonicalLessonId, {
              signal: controller.signal,
            }),
          ]);

          if (!isMounted || controller.signal.aborted) return;

          const rawLessonExercises: CodingExercise[] =
            exRes.status === 'fulfilled' && Array.isArray(exRes.value.data)
              ? exRes.value.data.map((ex) => ({
                  ...ex,
                  lessonId: ex.lessonId ?? ex.lesson?.id ?? canonicalLessonId,
                }))
              : [];

          // Enforce strict per-lesson filter — NEVER fall back to exercises from other lessons!
          const scopedLessonExercises = filterExercisesByLesson(
            rawLessonExercises,
            canonicalLessonId
          );

          if (
            progRes.status === 'fulfilled' &&
            Array.isArray(progRes.value.data?.exercises)
          ) {
            for (const item of progRes.value.data.exercises) {
              if (item.completed && item.exerciseId) solvedSet.add(item.exerciseId);
            }
          }

          setExercises(scopedLessonExercises);
          setSolvedIds(Array.from(solvedSet));
          setResolvedLessonId(canonicalLessonId);
          setResolvedLessonTitle(
            matchedLesson?.title ||
              scopedLessonExercises[0]?.lesson?.title ||
              null
          );
          return;
        }

        // 5. No ?lesson= query param: load course exercises across curriculum lessons
        const collectedExercises: CodingExercise[] = [];
        const seenExerciseIds = new Set<string>();

        const pushExercise = (ex: CodingExercise) => {
          const id = getExerciseId(ex);
          if (id && !seenExerciseIds.has(id)) {
            seenExerciseIds.add(id);
            collectedExercises.push(ex);
          }
        };

        if (allCurriculumLessons.length > 0) {
          const lessonResults = await Promise.allSettled(
            allCurriculumLessons.map(async (lesson) => {
              const [exRes, progRes] = await Promise.allSettled([
                codingExerciseService.getPublicExercisesByLesson(lesson.id, {
                  signal: controller.signal,
                }),
                codingExerciseService.getLessonCodingProgress(lesson.id, {
                  signal: controller.signal,
                }),
              ]);
              return {
                lesson,
                exercises:
                  exRes.status === 'fulfilled' && Array.isArray(exRes.value.data)
                    ? exRes.value.data.map((ex) => ({
                        ...ex,
                        lessonId: ex.lessonId ?? ex.lesson?.id ?? lesson.id,
                        lesson: ex.lesson ?? { id: lesson.id, title: lesson.title },
                      }))
                    : [],
                progress:
                  progRes.status === 'fulfilled' &&
                  Array.isArray(progRes.value.data?.exercises)
                    ? progRes.value.data.exercises
                    : [],
              };
            })
          );

          for (const res of lessonResults) {
            if (res.status === 'fulfilled') {
              res.value.exercises.forEach(pushExercise);
              for (const item of res.value.progress) {
                if (item.completed && item.exerciseId) solvedSet.add(item.exerciseId);
              }
            }
          }
        }

        if (exerciseParam && !seenExerciseIds.has(exerciseParam)) {
          try {
            const detailRes = await codingExerciseService.getExerciseDetail(exerciseParam, {
              signal: controller.signal,
            });
            if (detailRes.data) {
              pushExercise(detailRes.data);
            }
          } catch {
            // Ignore inaccessible exerciseId
          }
        }

        if (!isMounted || controller.signal.aborted) return;

        const preferredExercise = exerciseParam
          ? collectedExercises.find((ex) => getExerciseId(ex) === exerciseParam) ||
            collectedExercises[0] ||
            null
          : collectedExercises[0] || null;

        const inferredLessonId =
          preferredExercise?.lessonId || preferredExercise?.lesson?.id || null;
        const inferredLesson = inferredLessonId
          ? allCurriculumLessons.find((l) => l.id === inferredLessonId) || null
          : null;

        setExercises(collectedExercises);
        setSolvedIds(Array.from(solvedSet));
        setResolvedLessonId(inferredLessonId);
        setResolvedLessonTitle(
          inferredLesson?.title || preferredExercise?.lesson?.title || null
        );
      } catch (err: unknown) {
        if (!isMounted || controller.signal.aborted) return;
        if (err instanceof Error && err.name === 'AbortError') return;
        const msg =
          err instanceof AppApiError
            ? err.message
            : 'Không thể khởi tạo không gian thực hành lập trình.';
        setErrorMessage(msg);
      } finally {
        if (isMounted && !controller.signal.aborted) {
          setIsLoading(false);
        }
      }
    }

    void bootstrapStudio();

    return () => {
      isMounted = false;
      controller.abort();
    };
  }, [slug, lessonParam, exerciseParam, isAuthenticated, isAuthLoading, user, router]);

  if (isAuthLoading || isLoading) {
    return <CodingStudioLoadingSkeleton />;
  }

  if (!isAuthorized) {
    return <CodingStudioLoadingSkeleton />;
  }

  if (errorMessage) {
    const returnHref = `/learn/${slug}${
      lessonParam ? `?lesson=${encodeURIComponent(lessonParam)}` : ''
    }`;
    return (
      <div className="min-h-screen w-full flex items-center justify-center p-6 bg-slate-50 dark:bg-slate-950">
        <div className="max-w-md w-full rounded-xl border border-rose-200 dark:border-rose-900 bg-white dark:bg-slate-900 p-6 text-center space-y-3">
          <AlertCircle className="w-7 h-7 text-rose-500 mx-auto" />
          <h1 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Không thể mở không gian thực hành lập trình
          </h1>
          <p className="text-xs text-slate-500 dark:text-slate-400">{errorMessage}</p>
          <div className="pt-1 flex items-center justify-center gap-2">
            <Link
              href={returnHref}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg border border-slate-300 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Quay lại bài học</span>
            </Link>
          </div>
        </div>
      </div>
    );
  }

  if (!course) {
    return (
      <div className="min-h-screen w-full flex items-center justify-center p-6 bg-slate-50 dark:bg-slate-950">
        <div className="max-w-md w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-6 text-center space-y-3">
          <Code2 className="w-7 h-7 text-indigo-600 mx-auto" />
          <h1 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
            Không tìm thấy khóa học
          </h1>
          <Link
            href="/my-courses"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-indigo-600 text-white text-xs font-semibold"
          >
            <span>Về khóa học của tôi</span>
          </Link>
        </div>
      </div>
    );
  }

  // Strict per-lesson empty state — never display another lesson's exercise
  if (exercises.length === 0) {
    const returnHref = `/learn/${course.slug || slug}${
      lessonParam ? `?lesson=${encodeURIComponent(lessonParam)}` : ''
    }`;
    return (
      <div className="min-h-screen w-full flex flex-col bg-slate-50 dark:bg-slate-950">
        <header className="h-14 shrink-0 bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-4 flex items-center gap-3">
          <Link
            href={returnHref}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-slate-600 dark:text-slate-300 hover:text-slate-900 dark:hover:text-white hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Quay lại bài học</span>
          </Link>
          <span className="h-4 w-px bg-slate-200 dark:bg-slate-700" />
          <span className="text-xs font-medium text-slate-500 dark:text-slate-400 truncate">
            {course.title}
            {resolvedLessonTitle ? ` / ${resolvedLessonTitle}` : ''}
          </span>
        </header>

        <main className="flex-1 flex items-center justify-center p-6">
          <div className="max-w-md w-full rounded-xl border border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 p-8 text-center flex flex-col items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-slate-100 dark:bg-slate-800 text-indigo-600 dark:text-indigo-400 flex items-center justify-center">
              <Code2 className="w-6 h-6" />
            </div>
            <h1 className="text-sm font-semibold text-slate-900 dark:text-slate-100">
              Bài học này hiện chưa có bài tập lập trình
            </h1>
            <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
              {resolvedLessonTitle
                ? `Bài học "${resolvedLessonTitle}" chưa có bài tập thực hành code được xuất bản. Bạn có thể quay lại bài học để tiếp tục theo dõi bài giảng.`
                : 'Bài học bạn chọn chưa có bài tập thực hành code được xuất bản. Bạn có thể quay lại bài học để tiếp tục học tập.'}
            </p>
            <Link
              href={returnHref}
              className="mt-1 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-semibold transition-colors"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              <span>Quay lại bài học</span>
            </Link>
          </div>
        </main>
      </div>
    );
  }

  return (
    <StudentCodingView
      key={resolvedLessonId || 'course-studio'}
      studioMode
      courseId={course.id || course._id || ''}
      courseSlug={course.slug || slug}
      courseTitle={course.title}
      lessonId={resolvedLessonId}
      lessonTitle={resolvedLessonTitle}
      returnLessonId={lessonParam || resolvedLessonId}
      initialExerciseId={exerciseParam}
      preloadedExercises={exercises}
      initialSolvedIds={solvedIds}
      isEnrolled={true}
      onCompleted={() => {
        toast.success('Đã ghi nhận kết quả bài tập lập trình vào tiến độ học tập!');
      }}
    />
  );
}

export default function CourseCodingStudioPage() {
  return (
    <Suspense fallback={<CodingStudioLoadingSkeleton />}>
      <CodingStudioContent />
    </Suspense>
  );
}
