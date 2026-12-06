// REC-13 — Personalized Learning Path (/roadmap) & Home Dashboard Automated Tests
// Verifies all 4 REC-12 service methods (Bearer JWT, cache: no-store, no port 8000),
// unauthenticated guard (zero API calls when logged out), error normalization (502/503/504),
// and SSR rendering across all roadmap states (COMPLETED, IN_PROGRESS, UP_NEXT, LOCKED_RECOMMENDED).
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
  default: ({ href, children, ...rest }) => React.createElement('a', { href, ...rest }, children),
};

const PATH_UUID = '8a4f0a34-2e8c-4b75-9a90-2b305d213d9e';

const SAMPLE_SAVED_PATH = {
  id: PATH_UUID,
  _id: PATH_UUID,
  target_goal: 'Trở thành Fullstack React & Node.js Developer',
  current_level: 'BEGINNER',
  weekly_hours: 8,
  preferred_category_names: ['Lập trình web'],
  preferred_topics: ['React', 'Node.js', 'TypeScript'],
  strategy_used: 'hybrid_goal_profile_path',
  is_active: true,
  created_at: '2026-11-24T13:55:00.000Z',
  updated_at: '2026-11-24T13:55:00.000Z',
  total_courses: 4,
  total_estimated_hours: 48,
  estimated_weeks: 6,
  total_estimated_price: 1596000,
  completedCoursesCount: 1,
  overallProgressPercent: 35,
  remainingHours: 32,
  remainingWeeks: 4,
  milestones: [
    {
      stage_index: 1,
      stage_label: 'Giai đoạn 1: Nền tảng (Beginner)',
      target_level: 'BEGINNER',
      course_count: 2,
      estimated_hours: 20,
      estimated_weeks: 2.5,
    },
    {
      stage_index: 2,
      stage_label: 'Giai đoạn 2: Ứng dụng thực tế (Intermediate)',
      target_level: 'INTERMEDIATE',
      course_count: 2,
      estimated_hours: 28,
      estimated_weeks: 3.5,
    },
  ],
  steps: [
    {
      id: 'item-1',
      step_order: 1,
      stage_index: 1,
      stage_label: 'Giai đoạn 1: Nền tảng (Beginner)',
      course_id: 'c1',
      course: {
        id: 'c1',
        title: 'HTML, CSS & JavaScript Cơ Bản',
        slug: 'html-css-js-co-ban',
        image: '',
        price: 0,
        level: 'BEGINNER',
        category: { name: 'Lập trình web', slug: 'lap-trinh-web' },
        author: { username: 'teacher01', role: 'TEACHER' },
      },
      estimated_hours: 10,
      relevance_score: 0.96,
      explanation: 'Nền tảng vững chắc cho người mới bắt đầu.',
      isEnrolled: true,
      isCompleted: true,
      currentProgress: 100,
      remainingEstimatedHours: 0,
      stepStatus: 'COMPLETED',
    },
    {
      id: 'item-2',
      step_order: 2,
      stage_index: 1,
      stage_label: 'Giai đoạn 1: Nền tảng (Beginner)',
      course_id: 'c2',
      course: {
        id: 'c2',
        title: 'React & TypeScript Thực Chiến',
        slug: 'react-typescript-thuc-chien',
        image: '',
        price: 399000,
        level: 'BEGINNER',
        category: { name: 'Lập trình web', slug: 'lap-trinh-web' },
        author: { username: 'teacher02', role: 'TEACHER' },
      },
      estimated_hours: 10,
      relevance_score: 0.94,
      explanation: 'Giúp làm chủ React Hooks và TypeScript.',
      isEnrolled: true,
      isCompleted: false,
      currentProgress: 40,
      remainingEstimatedHours: 6,
      stepStatus: 'IN_PROGRESS',
    },
    {
      id: 'item-3',
      step_order: 3,
      stage_index: 2,
      stage_label: 'Giai đoạn 2: Ứng dụng thực tế (Intermediate)',
      course_id: 'c3',
      course: {
        id: 'c3',
        title: 'Node.js & Express REST API Chuyên Sâu',
        slug: 'nodejs-express-api',
        image: '',
        price: 599000,
        level: 'INTERMEDIATE',
        category: { name: 'Lập trình web', slug: 'lap-trinh-web' },
        author: { username: 'teacher03', role: 'TEACHER' },
      },
      estimated_hours: 14,
      relevance_score: 0.92,
      explanation: 'Hoàn thiện kỹ năng Backend Node.js & Prisma.',
      isEnrolled: false,
      isCompleted: false,
      currentProgress: 0,
      remainingEstimatedHours: 14,
      stepStatus: 'UP_NEXT',
    },
    {
      id: 'item-4',
      step_order: 4,
      stage_index: 2,
      stage_label: 'Giai đoạn 2: Ứng dụng thực tế (Intermediate)',
      course_id: 'c4',
      course: {
        id: 'c4',
        title: 'Fullstack Next.js & Production Deployment',
        slug: 'fullstack-nextjs-deploy',
        image: '',
        price: 598000,
        level: 'ADVANCED',
        category: { name: 'Lập trình web', slug: 'lap-trinh-web' },
        author: { username: 'teacher04', role: 'TEACHER' },
      },
      estimated_hours: 14,
      relevance_score: 0.89,
      explanation: 'Dự án tổng hợp đưa ứng dụng Fullstack lên Production.',
      isEnrolled: false,
      isCompleted: false,
      currentProgress: 0,
      remainingEstimatedHours: 14,
      stepStatus: 'LOCKED_RECOMMENDED',
    },
  ],
};

// =========================================================================
// 1. All 4 REC-12 Service Methods (Bearer JWT, no-store, No Port 8000)
// =========================================================================
test('1. learningPathService — Calls all 4 REC-12 endpoints with Bearer JWT and cache: no-store', async (t) => {
  const storage = new Map([['tmdemy_access_token', 'jwt-rec13-token']]);
  const originalWindow = global.window;
  const originalStorage = global.localStorage;
  global.window = { localStorage: storage, dispatchEvent() {} };
  global.localStorage = {
    getItem: (k) => storage.get(k),
    setItem: (k, v) => storage.set(k, v),
    removeItem: (k) => storage.delete(k),
  };

  const calls = [];
  t.mock.method(global, 'fetch', async (url, options) => {
    calls.push({ url, options });
    return Response.json({ success: true, statusCode: 200, data: {} }, { status: 200 });
  });
  t.after(() => {
    global.window = originalWindow;
    global.localStorage = originalStorage;
  });

  const load = loader();
  const { learningPathService } = load('@/services/learning-path.service');

  await learningPathService.generateLearningPathPreview({
    target_goal: 'Fullstack React & Node.js',
    preferred_category_names: ['Lập trình web', '   '],
    preferred_topics: ['React', 'Node.js'],
    current_level: 'BEGINNER',
    weekly_hours: 8,
    max_courses: 6,
  });

  await learningPathService.saveLearningPath({
    target_goal: 'Fullstack React & Node.js',
    current_level: 'BEGINNER',
    weekly_hours: 8,
    strategy_used: 'hybrid_goal_profile_path',
    steps: [
      {
        step_order: 1,
        stage_index: 1,
        stage_label: 'Giai đoạn 1',
        course_id: 'c1',
        estimated_hours: 10,
        relevance_score: 0.95,
        explanation: 'Nền tảng',
      },
    ],
  });

  await learningPathService.getActiveLearningPath();
  await learningPathService.deleteLearningPath(PATH_UUID);
  await learningPathService.getLearningPathContext();

  // Verify 1-click auto-history payload sends target_goal: null & empty arrays cleanly
  await learningPathService.generateLearningPathPreview({
    target_goal: null,
    preferred_category_names: [],
    preferred_topics: [],
    current_level: 'INTERMEDIATE',
    weekly_hours: 6,
    max_courses: 6,
  });

  assert.equal(calls.length, 6);
  for (const call of calls) {
    assert.equal(call.options.cache, 'no-store');
    assert.equal(call.options.headers.get('Authorization'), 'Bearer jwt-rec13-token');
    assert.ok(!call.url.includes(':8000'), `Frontend must NEVER call Python port 8000 directly: ${call.url}`);
  }

  assert.equal(calls[0].options.method, 'POST');
  assert.ok(calls[0].url.endsWith('/api/learning-paths/generate'));
  assert.deepEqual(JSON.parse(calls[0].options.body).preferred_category_names, ['Lập trình web']);

  assert.equal(calls[1].options.method, 'POST');
  assert.ok(calls[1].url.endsWith('/api/learning-paths'));
  assert.equal(JSON.parse(calls[1].options.body).steps.length, 1);

  assert.equal(calls[2].options.method, 'GET');
  assert.ok(calls[2].url.endsWith('/api/learning-paths/me'));

  assert.equal(calls[3].options.method, 'DELETE');
  assert.ok(calls[3].url.endsWith(`/api/learning-paths/${PATH_UUID}`));

  assert.equal(calls[4].options.method, 'GET');
  assert.ok(calls[4].url.endsWith('/api/learning-paths/context'));

  assert.equal(calls[5].options.method, 'POST');
  assert.deepEqual(JSON.parse(calls[5].options.body), {
    target_goal: null,
    preferred_category_names: [],
    preferred_topics: [],
    current_level: 'INTERMEDIATE',
    weekly_hours: 6,
    max_courses: 6,
  });
});

// =========================================================================
// 2. Graceful Error Translation (502 / 503 / 504 / 400 / 401 / 404)
// =========================================================================
test('2. learning-path.ts — Graceful Vietnamese Error Messages & Course Mapper', () => {
  const load = loader();
  const lp = load('@/types/learning-path');
  const { AppApiError } = load('@/types/api');

  assert.ok(lp.normalizeLearningPathError(new AppApiError({ statusCode: 502, message: 'Bad Gateway' })).includes('502'));
  assert.ok(lp.normalizeLearningPathError(new AppApiError({ statusCode: 503, message: 'Unavailable' })).includes('503'));
  assert.ok(lp.normalizeLearningPathError(new AppApiError({ statusCode: 504, message: 'Timeout' })).includes('504'));
  assert.ok(lp.normalizeLearningPathError(new AppApiError({ statusCode: 401, message: 'Unauthorized' })).includes('đăng nhập'));

  const mappedCourse = lp.mapLearningPathStepCourse(SAMPLE_SAVED_PATH.steps[1]);
  assert.equal(mappedCourse.slug, 'react-typescript-thuc-chien');
  assert.equal(mappedCourse.instructor.name, 'teacher02');
});

// =========================================================================
// 3. Unauthenticated Guard & /roadmap States SSR Rendering
// =========================================================================
test('3. /roadmap & Dashboard Card — Unauthenticated Guard + All 4 Step States Rendering', async (t) => {
  await t.test('LearningRoadmapPage renders public showcase with ZERO fetch calls when unauthenticated', () => {
    let fetchCalls = 0;
    t.mock.method(global, 'fetch', async () => {
      fetchCalls++;
      return Response.json({});
    });

    const load = loader({
      'next/link': nextLinkMock,
      '@/components/layout/app-shell': {
        AppShell: ({ children }) => React.createElement('main', null, children),
      },
      '@/hooks/use-learning-path': {
        useLearningPath: () => ({
          activePath: null,
          previewPath: null,
          profileContext: null,
          isLoading: false,
          isGenerating: false,
          isSaving: false,
          isDeleting: false,
          error: null,
          isAuthenticated: false,
          isAuthLoading: false,
          refetch: async () => {},
          generatePreview: async () => null,
          generateAutoPathFromHistory: async () => null,
          confirmAndSave: async () => null,
          clearPreview: () => {},
          clearError: () => {},
          removePath: async () => false,
        }),
      },
    });

    const Page = load('@/app/roadmap/page').default;
    const html = renderToStaticMarkup(React.createElement(Page));

    assert.equal(fetchCalls, 0);
    assert.ok(html.includes('Đăng nhập để AI thiết kế lộ trình học riêng cho bạn'));
    assert.ok(html.includes('/login?redirect=/roadmap'));
  });

  await t.test('RoadmapActiveTimeline renders COMPLETED, IN_PROGRESS, UP_NEXT & LOCKED_RECOMMENDED states cleanly', () => {
    const load = loader({ 'next/link': nextLinkMock });
    const { RoadmapActiveTimeline } = load('@/components/roadmap/roadmap-active-timeline');

    const html = renderToStaticMarkup(
      React.createElement(RoadmapActiveTimeline, {
        path: SAMPLE_SAVED_PATH,
        isDeleting: false,
        onCreateNew: () => {},
        onDelete: async () => true,
      })
    );

    assert.ok(html.includes('Trở thành Fullstack React &amp; Node.js Developer'));
    assert.ok(html.includes('35%'));
    assert.ok(html.includes('✅ Đã hoàn thành'));
    assert.ok(html.includes('Ôn tập khóa học'));
    assert.ok(html.includes('🔄 Đang học (40%)'));
    assert.ok(html.includes('Tiếp tục học'));
    assert.ok(html.includes('🎯 Bước tiếp theo'));
    assert.ok(html.includes('Bắt đầu học ngay'));
    assert.ok(html.includes('Chặng tiếp theo'));
    assert.ok(html.includes('Xem khóa học'));
    assert.ok(html.includes('Nền tảng vững chắc cho người mới bắt đầu.'));
    assert.ok(html.includes('/courses/nodejs-express-api'));
  });

  await t.test('RoadmapGeneratorWizard renders Step 1 presets and Step 3 preview steps + Save CTA', () => {
    const load = loader({ 'next/link': nextLinkMock });
    const { RoadmapGeneratorWizard } = load('@/components/roadmap/roadmap-generator-wizard');

    const step1Html = renderToStaticMarkup(
      React.createElement(RoadmapGeneratorWizard, {
        previewPath: null,
        isGenerating: false,
        isSaving: false,
        error: null,
        onGeneratePreview: async () => null,
        onConfirmAndSave: async () => null,
        onClearPreview: () => {},
      })
    );
    assert.ok(step1Html.includes('Fullstack Web Developer (React &amp; Node.js)'));
    assert.ok(step1Html.includes('Kỹ sư AI &amp; Machine Learning'));

    const step3Html = renderToStaticMarkup(
      React.createElement(RoadmapGeneratorWizard, {
        previewPath: {
          strategy_used: 'hybrid_goal_profile_path',
          current_level: 'BEGINNER',
          target_goal: 'Fullstack',
          weekly_hours: 8,
          preferred_category_names: ['Lập trình web'],
          preferred_topics: ['React'],
          total_courses: 2,
          total_estimated_hours: 20,
          estimated_weeks: 2.5,
          total_estimated_price: 399000,
          milestones: SAMPLE_SAVED_PATH.milestones.slice(0, 1),
          steps: SAMPLE_SAVED_PATH.steps.slice(0, 2),
        },
        isGenerating: false,
        isSaving: false,
        error: null,
        onGeneratePreview: async () => null,
        onConfirmAndSave: async () => null,
        onClearPreview: () => {},
      })
    );
    assert.ok(step3Html.includes('Lưu &amp; Áp dụng lộ trình này'));
    assert.ok(step3Html.includes('React &amp; TypeScript Thực Chiến'));
  });

  await t.test('RoadmapGeneratorWizard renders 1-Click Auto Path (history vs empty), auto-detected level badge & profile_guided_path banner', () => {
    const load = loader({ 'next/link': nextLinkMock });
    const { RoadmapGeneratorWizard } = load('@/components/roadmap/roadmap-generator-wizard');

    const withHistoryContext = {
      hasLearningHistory: true,
      interactionCount: 4,
      completedCoursesCount: 2,
      inProgressCoursesCount: 1,
      highestCompletedLevel: 'BEGINNER',
      recommendedStartLevel: 'INTERMEDIATE',
      detectionReason:
        'AI nhận diện bạn đã hoàn thành 2 khóa Cơ bản — gợi ý tiếp nối ở mức Trung cấp (Intermediate).',
      topCategories: ['Lập trình web'],
    };

    // Feature A (with history) on Step 1
    const step1WithHistory = renderToStaticMarkup(
      React.createElement(RoadmapGeneratorWizard, {
        profileContext: withHistoryContext,
        previewPath: null,
        isGenerating: false,
        isSaving: false,
        error: null,
        initialStep: 1,
        onGeneratePreview: async () => null,
        onGenerateAutoFromHistory: async () => null,
        onConfirmAndSave: async () => null,
        onClearPreview: () => {},
      })
    );
    assert.ok(step1WithHistory.includes('✨ AI tự đề xuất theo lịch sử học của tôi'));
    assert.ok(step1WithHistory.includes('2 đã hoàn thành'));
    assert.ok(step1WithHistory.includes('Lập trình web'));
    const activeAutoBtnChunk = step1WithHistory
      .split('<button')
      .find((chunk) => chunk.includes('✨ AI tự đề xuất theo lịch sử học của tôi'));
    assert.ok(activeAutoBtnChunk, '1-Click Auto Path CTA button must render');
    const activeAutoBtnOpeningTag = activeAutoBtnChunk.slice(0, activeAutoBtnChunk.indexOf('>'));
    assert.ok(
      !activeAutoBtnOpeningTag.includes('disabled=""'),
      '1-Click Auto Path CTA must be enabled when hasLearningHistory=true'
    );

    // Feature A (0 history) on Step 1 shows friendly muted disabled hint
    const step1NoHistory = renderToStaticMarkup(
      React.createElement(RoadmapGeneratorWizard, {
        profileContext: {
          hasLearningHistory: false,
          interactionCount: 0,
          completedCoursesCount: 0,
          inProgressCoursesCount: 0,
          highestCompletedLevel: null,
          recommendedStartLevel: 'BEGINNER',
          detectionReason: 'Chưa có lịch sử học tập.',
          topCategories: [],
        },
        previewPath: null,
        isGenerating: false,
        isSaving: false,
        error: null,
        initialStep: 1,
        onGeneratePreview: async () => null,
        onGenerateAutoFromHistory: async () => null,
        onConfirmAndSave: async () => null,
        onClearPreview: () => {},
      })
    );
    assert.ok(step1NoHistory.includes('chưa được mở khóa'));
    assert.ok(step1NoHistory.includes('disabled'));

    // Feature B on Step 2 shows "AI gợi ý từ lịch sử" badge & detectionReason
    const step2Html = renderToStaticMarkup(
      React.createElement(RoadmapGeneratorWizard, {
        profileContext: withHistoryContext,
        previewPath: null,
        isGenerating: false,
        isSaving: false,
        error: null,
        initialStep: 2,
        onGeneratePreview: async () => null,
        onGenerateAutoFromHistory: async () => null,
        onConfirmAndSave: async () => null,
        onClearPreview: () => {},
      })
    );
    assert.ok(step2Html.includes('AI gợi ý từ lịch sử'));
    assert.ok(step2Html.includes('hoàn thành 2 khóa Cơ bản'));

    // Step 3 profile_guided_path clarity banner
    const step3AutoHtml = renderToStaticMarkup(
      React.createElement(RoadmapGeneratorWizard, {
        profileContext: withHistoryContext,
        previewPath: {
          strategy_used: 'profile_guided_path',
          current_level: 'INTERMEDIATE',
          target_goal: null,
          weekly_hours: 6,
          preferred_category_names: ['Lập trình web'],
          preferred_topics: [],
          total_courses: 2,
          total_estimated_hours: 20,
          estimated_weeks: 3.3,
          total_estimated_price: 399000,
          milestones: SAMPLE_SAVED_PATH.milestones.slice(0, 1),
          steps: SAMPLE_SAVED_PATH.steps.slice(0, 2),
        },
        isGenerating: false,
        isSaving: false,
        error: null,
        initialStep: 3,
        onGeneratePreview: async () => null,
        onGenerateAutoFromHistory: async () => null,
        onConfirmAndSave: async () => null,
        onClearPreview: () => {},
      })
    );
    assert.ok(
      step3AutoHtml.includes('Lộ trình AI tổng hợp tự động từ lịch sử học tập &amp; sở thích của bạn')
    );
  });

  await t.test('LearningPathDashboardCard renders null for guest, invitation CTA when empty, and progress card when active', () => {
    const load = loader({
      'next/link': nextLinkMock,
      '@/hooks/use-learning-path': {
        useLearningPath: () => ({
          activePath: null,
          previewPath: null,
          profileContext: null,
          isLoading: false,
          isGenerating: false,
          isSaving: false,
          isDeleting: false,
          error: null,
          isAuthenticated: false,
          isAuthLoading: false,
          refetch: async () => {},
          generatePreview: async () => null,
          generateAutoPathFromHistory: async () => null,
          confirmAndSave: async () => null,
          clearPreview: () => {},
          clearError: () => {},
          removePath: async () => false,
        }),
      },
    });
    const { LearningPathDashboardCard } = load('@/components/home/learning-path-dashboard-card');

    // Guest -> empty markup
    const guestHtml = renderToStaticMarkup(
      React.createElement(LearningPathDashboardCard, {
        overrideState: { isAuthenticated: false, isLoading: false, activePath: null, error: null },
      })
    );
    assert.equal(guestHtml, '');

    // Authenticated with no saved path -> CTA to /roadmap
    const emptyHtml = renderToStaticMarkup(
      React.createElement(LearningPathDashboardCard, {
        overrideState: { isAuthenticated: true, isLoading: false, activePath: null, error: null },
      })
    );
    assert.ok(emptyHtml.includes('Tạo lộ trình học cá nhân hóa với AI'));
    assert.ok(emptyHtml.includes('href="/roadmap"'));

    // Authenticated with active path -> progress % & quick resume
    const activeHtml = renderToStaticMarkup(
      React.createElement(LearningPathDashboardCard, {
        overrideState: {
          isAuthenticated: true,
          isLoading: false,
          activePath: SAMPLE_SAVED_PATH,
          error: null,
        },
      })
    );
    assert.ok(activeHtml.includes('35%'));
    assert.ok(activeHtml.includes('Xem toàn bộ lộ trình'));
    assert.ok(activeHtml.includes('/courses/react-typescript-thuc-chien'));
  });
});
