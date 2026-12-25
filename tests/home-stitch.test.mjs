// Stitch Homepage Integration & Real Backend Wiring Tests
// Verifies zero mockDashboardData usage, Sidebar preservation, real category/course rendering,
// guest vs authenticated Continue Learning Strip, and 502/timeout recommendation fallback to DB popular courses.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createRequire } from 'node:module';
import ts from 'typescript';
import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';

const nativeRequire = createRequire(import.meta.url);
const __dirname = path.dirname(fileURLToPath(import.meta.url));
const root = path.resolve(__dirname, '..');

function loader(mocks = {}) {
  const cache = new Map();
  function load(name) {
    if (Object.hasOwn(mocks, name)) return mocks[name];
    if (!name.startsWith('@/') && !path.isAbsolute(name)) return nativeRequire(name);
    let filename = name.startsWith('@/') ? path.join(root, 'src', name.slice(2)) : name;
    if (!/\.tsx?$/.test(filename)) {
      if (fs.existsSync(filename + '.ts')) filename += '.ts';
      else if (fs.existsSync(filename + '.tsx')) filename += '.tsx';
      else if (fs.existsSync(path.join(filename, 'index.ts'))) filename = path.join(filename, 'index.ts');
      else if (fs.existsSync(path.join(filename, 'index.tsx'))) filename = path.join(filename, 'index.tsx');
    }
    if (cache.has(filename)) return cache.get(filename).exports;
    const record = { exports: {} };
    cache.set(filename, record);
    const output = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
      compilerOptions: {
        module: ts.ModuleKind.CommonJS,
        jsx: ts.JsxEmit.ReactJSX,
        target: ts.ScriptTarget.ES2022,
        esModuleInterop: true,
      },
    }).outputText;
    new Function('require', 'module', 'exports', output)(
      (id) => load(id.startsWith('.') ? path.resolve(path.dirname(filename), id) : id),
      record,
      record.exports
    );
    return record.exports;
  }
  return load;
}

const nextLinkMock = {
  __esModule: true,
  default: ({ href, children, ...props }) => React.createElement('a', { href, ...props }, children),
};

test('1. Zero Mock Data & Config Invariants on Homepage', async (t) => {
  await t.test('src/app/page.tsx does not import mockDashboardData, HomeTopUtilityBar, or hardcode fake Stitch stats', () => {
    const pageSrc = fs.readFileSync(path.join(root, 'src', 'app', 'page.tsx'), 'utf8');
    assert.ok(!pageSrc.includes('mock-dashboard'), 'Must not import @/data/mock-dashboard');
    assert.ok(!pageSrc.includes('mockDashboardData'), 'Must not reference mockDashboardData');
    assert.ok(!pageSrc.includes('HomeTopUtilityBar'), 'Must not render duplicate HomeTopUtilityBar search strip');
    assert.ok(pageSrc.includes('HomeTeachersSection'), 'Must mount dedicated HomeTeachersSection on Homepage');
    assert.ok(!pageSrc.includes('608 khóa học'), 'Must not hardcode fake course count');
    assert.ok(!pageSrc.includes('Bài 18/40'), 'Must not hardcode fake lesson progress');
    assert.ok(!pageSrc.includes('450+'), 'Must not hardcode fake 450+ courses marketing number');
  });

  await t.test('next.config.ts remotePatterns supports Cloudinary, UploadThing, Unsplash, and Supabase Storage', () => {
    const configSrc = fs.readFileSync(path.join(root, 'next.config.ts'), 'utf8');
    assert.ok(configSrc.includes('res.cloudinary.com'));
    assert.ok(configSrc.includes('utfs.io'));
    assert.ok(configSrc.includes('ufs.sh'));
    assert.ok(configSrc.includes('**.supabase.co'));
    assert.ok(configSrc.includes('images.unsplash.com'));
  });
});

test('2. Recommendation Service — 502 & Timeout Graceful Fallback to Popular DB Courses', async (t) => {
  await t.test('falls back smoothly to courseService.getCourses({ sortBy: "sold" }) when upstream returns 502', async () => {
    let popularParams = null;

    const load = loader({
      '@/hooks/use-auth': { useAuth: () => ({ user: null, isAuthenticated: false, isLoading: false }) },
      '@/services/recommendation.service': {
        recommendationService: {
          async getPersonalizedRecommendations() {
            throw new Error('502 Bad Gateway');
          },
        },
      },
      '@/services/course.service': {
        courseService: {
          async getCourses(params) {
            popularParams = params;
            return {
              success: true,
              data: {
                courses: [
                  {
                    id: 'c-pop-1',
                    slug: 'nextjs-thuc-chien',
                    title: 'Next.js App Router Thực Chiến',
                    price: 599000,
                    level: 'intermediate',
                    category: { id: 'cat-1', name: 'Frontend', slug: 'frontend' },
                    author: { username: 'GiangVienA' },
                  },
                ],
                pagination: { page: 1, limit: 4, total: 1, totalPages: 1 },
              },
            };
          },
        },
      },
    });

    const { fetchPersonalizedWithPopularFallback, UPSTREAM_POPULAR_FALLBACK_REASON } = load(
      '@/hooks/use-recommendations'
    );

    const res = await fetchPersonalizedWithPopularFallback({ limit: 4 });
    assert.equal(res.fallbackUsed, true);
    assert.equal(res.fallbackReason, UPSTREAM_POPULAR_FALLBACK_REASON);
    assert.equal(res.courses.length, 1);
    assert.equal(res.courses[0].slug, 'nextjs-thuc-chien');
    assert.deepEqual(popularParams, { sortBy: 'sold', limit: 4 });
  });

  await t.test('falls back smoothly when recommendation upstream times out', async () => {
    let fallbackCalled = false;

    const load = loader({
      '@/hooks/use-auth': { useAuth: () => ({ user: null, isAuthenticated: false, isLoading: false }) },
      '@/services/recommendation.service': {
        recommendationService: {
          getPersonalizedRecommendations(_params, options) {
            return new Promise((_resolve, reject) => {
              options?.signal?.addEventListener('abort', () => {
                const err = new Error('Timed out');
                err.name = 'AbortError';
                reject(err);
              });
            });
          },
        },
      },
      '@/services/course.service': {
        courseService: {
          async getCourses() {
            fallbackCalled = true;
            return {
              success: true,
              data: {
                courses: [
                  {
                    id: 'c-timeout-1',
                    slug: 'nodejs-backend',
                    title: 'Node.js Backend Architecture',
                    price: 0,
                    level: 'beginner',
                  },
                ],
                pagination: { page: 1, limit: 4, total: 1, totalPages: 1 },
              },
            };
          },
        },
      },
    });

    const { fetchPersonalizedWithPopularFallback } = load('@/hooks/use-recommendations');
    const res = await fetchPersonalizedWithPopularFallback({ limit: 4 }, { timeoutMs: 25 });
    assert.equal(fallbackCalled, true);
    assert.equal(res.fallbackUsed, true);
    assert.equal(res.courses[0].slug, 'nodejs-backend');
  });

  await t.test('does NOT trigger DB fallback when caller explicitly aborts (unmount)', async () => {
    let fallbackCalled = false;

    const load = loader({
      '@/hooks/use-auth': { useAuth: () => ({ user: null, isAuthenticated: false, isLoading: false }) },
      '@/services/recommendation.service': {
        recommendationService: {
          getPersonalizedRecommendations(_params, options) {
            return new Promise((_resolve, reject) => {
              options?.signal?.addEventListener('abort', () => {
                const err = new Error('Aborted');
                err.name = 'AbortError';
                reject(err);
              });
            });
          },
        },
      },
      '@/services/course.service': {
        courseService: {
          async getCourses() {
            fallbackCalled = true;
            return { success: true, data: { courses: [], pagination: { page: 1, limit: 4, total: 0, totalPages: 0 } } };
          },
        },
      },
    });

    const { fetchPersonalizedWithPopularFallback } = load('@/hooks/use-recommendations');
    const externalController = new AbortController();
    const promise = fetchPersonalizedWithPopularFallback(
      { limit: 4 },
      { signal: externalController.signal, timeoutMs: 5000 }
    );
    externalController.abort();

    await assert.rejects(() => promise, { name: 'AbortError' });
    assert.equal(fallbackCalled, false);
  });
});

test('3. Modular Stitch Homepage Components — Real Data & State Coverage', async (t) => {
  await t.test('HomeHeroSection shows real API totals & real active course, never fake numbers', () => {
    const load = loader({ 'next/link': nextLinkMock });
    const { HomeHeroSection } = load('@/components/home/home-hero-section');

    const guestHtml = renderToStaticMarkup(
      React.createElement(HomeHeroSection, {
        isAuthenticated: false,
        streakPillText: 'Nền tảng đào tạo công nghệ thế hệ mới',
        heroClassroomUrl: '/courses',
        activeCourse: null,
        totalCoursesCount: 24,
        totalCategoriesCount: 8,
        isLoadingCatalogMeta: false,
      })
    );
    assert.ok(guestHtml.includes('24 khóa học'));
    assert.ok(guestHtml.includes('8 danh mục'));
    assert.ok(guestHtml.includes('/courses?type=free'));
    assert.ok(!guestHtml.includes('Bài 18/40'));
    assert.ok(!guestHtml.includes('608 khóa học'));

    const authHtml = renderToStaticMarkup(
      React.createElement(HomeHeroSection, {
        isAuthenticated: true,
        username: 'MinhDev',
        streakPillText: '🔥 5 ngày • Đã giữ chuỗi hôm nay',
        heroClassroomUrl: '/learn/typescript-pro?lesson=l-3',
        activeCourse: {
          slug: 'typescript-pro',
          title: 'TypeScript Thực Chiến',
          progressPercent: 60,
          completedLessons: 6,
          totalLessons: 10,
          nextLessonTitle: 'Generics nâng cao',
          learnUrl: '/learn/typescript-pro?lesson=l-3',
        },
        totalCoursesCount: 24,
        totalCategoriesCount: 8,
      })
    );
    assert.ok(authHtml.includes('Chào mừng trở lại, MinhDev'));
    assert.ok(authHtml.includes('TypeScript Thực Chiến'));
    assert.ok(authHtml.includes('Bài 6/10'));
    assert.ok(authHtml.includes('/learn/typescript-pro?lesson=l-3'));
  });

  await t.test('HomeContinueLearningStrip renders guest CTA, empty state, and real enrolled strip cleanly', () => {
    const load = loader({
      'next/link': nextLinkMock,
      '@/components/course/course-card': { DEFAULT_COURSE_FALLBACK_IMAGE: 'https://example.com/fallback.jpg' },
    });
    const { HomeContinueLearningStrip } = load('@/components/home/home-continue-learning-strip');

    const guestHtml = renderToStaticMarkup(
      React.createElement(HomeContinueLearningStrip, {
        isAuthenticated: false,
        isAuthLoading: false,
        isLoadingEnrollments: false,
        enrollmentsError: null,
        items: [],
        totalEnrolledCount: 0,
      })
    );
    assert.ok(guestHtml.includes('Bắt đầu hành trình lập trình ngay hôm nay'));
    assert.ok(guestHtml.includes('/register'));

    const emptyAuthHtml = renderToStaticMarkup(
      React.createElement(HomeContinueLearningStrip, {
        isAuthenticated: true,
        isAuthLoading: false,
        isLoadingEnrollments: false,
        enrollmentsError: null,
        items: [],
        totalEnrolledCount: 0,
      })
    );
    assert.ok(emptyAuthHtml.includes('Bạn chưa ghi danh khóa học nào'));
    assert.ok(emptyAuthHtml.includes('/roadmap'));

    const activeHtml = renderToStaticMarkup(
      React.createElement(HomeContinueLearningStrip, {
        isAuthenticated: true,
        isAuthLoading: false,
        isLoadingEnrollments: false,
        enrollmentsError: null,
        items: [
          {
            id: 'enr-1',
            slug: 'postgresql-tuning',
            title: 'PostgreSQL Indexing & Performance',
            thumbnail: 'https://res.cloudinary.com/demo/image/upload/pg.jpg',
            categoryName: 'Database',
            progressPercent: 40,
            completedLessons: 4,
            totalLessons: 10,
            isCompleted: false,
            nextLessonTitle: 'B-Tree vs GIN Index',
            learnUrl: '/learn/postgresql-tuning?lesson=l-5',
          },
        ],
        totalEnrolledCount: 1,
      })
    );
    assert.ok(activeHtml.includes('PostgreSQL Indexing &amp; Performance'));
    assert.ok(activeHtml.includes('Tiến độ: 4/10 bài'));
    assert.ok(activeHtml.includes('40%'));
    assert.ok(activeHtml.includes('/learn/postgresql-tuning?lesson=l-5'));
  });

  await t.test('HomeCategoryGrid links to /courses?category=... and shows real counts only when present', () => {
    const load = loader({ 'next/link': nextLinkMock });
    const { HomeCategoryGrid } = load('@/components/home/home-category-grid');

    const html = renderToStaticMarkup(
      React.createElement(HomeCategoryGrid, {
        categories: [
          { id: 'cat-web', name: 'Lập trình Web', slug: 'lap-trinh-web', coursesCount: 15 },
          { id: 'cat-ai', name: 'Trí tuệ nhân tạo', slug: 'ai-ml', description: 'Machine Learning & GenAI' },
        ],
        totalCategoriesCount: 2,
        isLoading: false,
        error: null,
      })
    );
    assert.ok(html.includes('/courses?category=cat-web'));
    assert.ok(html.includes('15 khóa học'));
    assert.ok(html.includes('/courses?category=cat-ai'));
    assert.ok(html.includes('Machine Learning &amp; GenAI'));
    assert.ok(!html.includes('84 khóa học'));
  });

  await t.test('userService.getPublicTeachers calls GET /api/users/teachers with skipAuth & no-store', async () => {
    let capturedCall = null;
    const load = loader({
      '@/lib/api/client': {
        apiClient: {
          async get(url, options) {
            capturedCall = { url, options };
            return {
              success: true,
              data: {
                teachers: [{ id: 't-1', username: 'teacher_hoang', bio: 'Chuyên gia Node.js' }],
                pagination: { page: 1, limit: 8, total: 1, totalPages: 1 },
              },
            };
          },
        },
      },
    });

    const { userService } = load('@/services/user.service');
    const res = await userService.getPublicTeachers({ page: 1, limit: 8 });
    assert.equal(capturedCall.url, '/api/users/teachers');
    assert.equal(capturedCall.options.skipAuth, true);
    assert.equal(capturedCall.options.cache, 'no-store');
    assert.deepEqual(capturedCall.options.params, { page: 1, limit: 8 });
    assert.equal(res.data.teachers.length, 1);
  });

  await t.test('HomeTeachersSection renders real teachers, initials fallback, empty, and error states', () => {
    const load = loader({ 'next/link': nextLinkMock });
    const { HomeTeachersSection } = load('@/components/home/home-teachers-section');

    const html = renderToStaticMarkup(
      React.createElement(HomeTeachersSection, {
        teachers: [
          {
            id: 't-1',
            username: 'teacher_hoang',
            avatar: 'https://res.cloudinary.com/demo/image/upload/hoang.jpg',
            bio: 'Giảng viên Backend & Cloud Architecture',
            socialLinks: { github: 'https://github.com/teacherhoang', facebook: 'javascript:alert(1)' },
            coursesCount: 5,
          },
          {
            id: 't-2',
            username: 'Minh Anh',
            avatar: null,
            bio: '',
          },
        ],
        totalTeachersCount: 2,
        isLoading: false,
        error: null,
      })
    );
    assert.ok(html.includes('Đội ngũ Giảng viên'));
    assert.ok(html.includes('2 giảng viên'));
    assert.ok(html.includes('teacher_hoang'));
    assert.ok(html.includes('Giảng viên Backend &amp; Cloud Architecture'));
    assert.ok(html.includes('5 khóa học'));
    assert.ok(html.includes('https://github.com/teacherhoang'));
    assert.ok(!html.includes('javascript:alert(1)'), 'Must block non-http(s) social links');
    assert.ok(html.includes('MA'), 'Must show initials fallback when avatar is absent');

    const emptyHtml = renderToStaticMarkup(
      React.createElement(HomeTeachersSection, {
        teachers: [],
        totalTeachersCount: 0,
        isLoading: false,
        error: null,
      })
    );
    assert.ok(emptyHtml.includes('Danh sách giảng viên đang được cập nhật'));
  });

  await t.test('DashboardHeader renders compact mobile search trigger & non-wrapping guest CTAs', () => {
    const load = loader({
      'next/link': nextLinkMock,
      'next/navigation': { useRouter: () => ({ push: () => {} }) },
      '@/hooks/use-auth': {
        useAuth: () => ({ user: null, status: 'unauthenticated', isAuthenticated: false, logout: async () => {} }),
      },
      '@/contexts/gamification-context': {
        useGamification: () => ({ xpSummary: null, streak: null, isLoading: false }),
      },
      '@/components/common/theme-toggle': {
        ThemeToggle: () => React.createElement('button', { 'aria-label': 'Theme' }, 'T'),
      },
      '@/components/notification/notification-popover': {
        NotificationPopover: () => null,
      },
      '@/components/gamification/streak-weekly-card': {
        StreakHeaderBadge: () => null,
      },
      '@/lib/toast': { toast: { success: () => {}, error: () => {} } },
    });

    const { DashboardHeader } = load('@/components/layout/dashboard-header');
    const html = renderToStaticMarkup(React.createElement(DashboardHeader));
    assert.ok(html.includes('aria-label="Mở tìm kiếm khóa học"'), 'Mobile search trigger must be present');
    assert.ok(html.includes('hidden sm:block relative flex-1 min-w-0 max-w-lg'), 'Desktop search must hide below sm and allow shrinking');
    assert.ok(html.includes('whitespace-nowrap'), 'Guest auth buttons must not wrap or clip on narrow phones');
  });
});
