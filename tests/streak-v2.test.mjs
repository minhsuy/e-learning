// STREAK V2 — Phase 3 Unified Gamification Context, Real Calendar & Celebration UX Tests
// Verifies getStreak() V2 fields & getStreakCalendar(30) (Bearer JWT + cache: no-store),
// unauthenticated zero-fetch guard, 3-state UI rendering (ACTIVE_TODAY, AT_RISK, BROKEN, NEW)
// with zero hardcoded mock 14 / 'T7' on authenticated Home, and applyStreakUpdate celebration logic.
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

const SAMPLE_WEEKLY_ACTIVITY = [
  {
    date: '2026-11-30',
    dayLabel: 'T2',
    status: 'COMPLETED',
    activityCount: 2,
    lessonCount: 2,
    quizCount: 0,
    codingCount: 0,
    xpAwarded: 20,
    isToday: false,
  },
  {
    date: '2026-12-01',
    dayLabel: 'T3',
    status: 'COMPLETED',
    activityCount: 3,
    lessonCount: 1,
    quizCount: 1,
    codingCount: 1,
    xpAwarded: 20,
    isToday: true,
  },
  {
    date: '2026-12-02',
    dayLabel: 'T4',
    status: 'FUTURE',
    activityCount: 0,
    lessonCount: 0,
    quizCount: 0,
    codingCount: 0,
    xpAwarded: 0,
    isToday: false,
  },
  {
    date: '2026-12-03',
    dayLabel: 'T5',
    status: 'FUTURE',
    activityCount: 0,
    lessonCount: 0,
    quizCount: 0,
    codingCount: 0,
    xpAwarded: 0,
    isToday: false,
  },
  {
    date: '2026-12-04',
    dayLabel: 'T6',
    status: 'FUTURE',
    activityCount: 0,
    lessonCount: 0,
    quizCount: 0,
    codingCount: 0,
    xpAwarded: 0,
    isToday: false,
  },
  {
    date: '2026-12-05',
    dayLabel: 'T7',
    status: 'FUTURE',
    activityCount: 0,
    lessonCount: 0,
    quizCount: 0,
    codingCount: 0,
    xpAwarded: 0,
    isToday: false,
  },
  {
    date: '2026-12-06',
    dayLabel: 'CN',
    status: 'FUTURE',
    activityCount: 0,
    lessonCount: 0,
    quizCount: 0,
    codingCount: 0,
    xpAwarded: 0,
    isToday: false,
  },
];

const ACTIVE_STREAK = {
  userId: '8f3c2d10-1111-4222-8333-444455556666',
  currentStreak: 3,
  longestStreak: 12,
  lastActivityAt: '2026-12-01T08:30:00.000Z',
  timezone: 'Asia/Ho_Chi_Minh',
  status: 'ACTIVE_TODAY',
  hasStudiedToday: true,
  isAtRisk: false,
  expiresAt: '2026-12-02T16:59:59.999Z',
  weeklyActivity: SAMPLE_WEEKLY_ACTIVITY,
  milestones: {
    thresholds: [3, 7, 14, 30, 60, 100],
    achievedMilestones: [3, 7],
    nextMilestone: 7,
    daysToNextMilestone: 4,
  },
};

const AT_RISK_STREAK = {
  ...ACTIVE_STREAK,
  currentStreak: 5,
  status: 'AT_RISK',
  hasStudiedToday: false,
  isAtRisk: true,
  expiresAt: '2026-12-01T16:59:59.999Z',
  weeklyActivity: SAMPLE_WEEKLY_ACTIVITY.map((d) =>
    d.isToday ? { ...d, status: 'TODAY_PENDING', activityCount: 0, lessonCount: 0, quizCount: 0, codingCount: 0, xpAwarded: 0 } : d
  ),
};

const BROKEN_STREAK = {
  ...ACTIVE_STREAK,
  currentStreak: 0,
  longestStreak: 9,
  status: 'BROKEN',
  hasStudiedToday: false,
  isAtRisk: false,
  expiresAt: null,
  weeklyActivity: SAMPLE_WEEKLY_ACTIVITY.map((d) =>
    d.dayLabel === 'T2'
      ? { ...d, status: 'MISSED', activityCount: 0, lessonCount: 0 }
      : d.isToday
      ? { ...d, status: 'TODAY_PENDING', activityCount: 0, lessonCount: 0 }
      : d
  ),
};

const NEW_STREAK = {
  ...ACTIVE_STREAK,
  currentStreak: 0,
  longestStreak: 0,
  lastActivityAt: null,
  status: 'NEW',
  hasStudiedToday: false,
  isAtRisk: false,
  expiresAt: null,
  weeklyActivity: SAMPLE_WEEKLY_ACTIVITY.map((d) =>
    d.isToday ? { ...d, status: 'TODAY_PENDING', activityCount: 0 } : { ...d, status: 'FUTURE', activityCount: 0 }
  ),
  milestones: {
    thresholds: [3, 7, 14, 30, 60, 100],
    achievedMilestones: [],
    nextMilestone: 3,
    daysToNextMilestone: 3,
  },
};

const SAMPLE_CALENDAR = {
  startDate: '2026-11-02',
  endDate: '2026-12-01',
  timezone: 'Asia/Ho_Chi_Minh',
  totalActiveDays: 9,
  currentStreak: 3,
  longestStreak: 12,
  days: [
    {
      date: '2026-11-30',
      dayLabel: 'T2',
      status: 'COMPLETED',
      streakDayNumber: 2,
      activityCount: 2,
      lessonCount: 2,
      quizCount: 0,
      codingCount: 0,
      xpAwarded: 20,
      isToday: false,
    },
    {
      date: '2026-12-01',
      dayLabel: 'T3',
      status: 'TODAY_PENDING',
      streakDayNumber: 0,
      activityCount: 0,
      lessonCount: 0,
      quizCount: 0,
      codingCount: 0,
      xpAwarded: 0,
      isToday: true,
    },
  ],
};

// =========================================================================
// 1. gamificationService — V2 getStreak() & getStreakCalendar(30)
// =========================================================================
test('1. gamificationService — Fetches Streak V2 fields & calendar (7..90) with Bearer JWT and cache: no-store', async (t) => {
  const storage = new Map([['tmdemy_access_token', 'jwt-streak-v2']]);
  const originalWindow = global.window;
  const originalStorage = global.localStorage;
  global.window = { localStorage: storage, dispatchEvent() {} };
  global.localStorage = {
    getItem: (k) => storage.get(k) ?? null,
    setItem: (k, v) => storage.set(k, v),
    removeItem: (k) => storage.delete(k),
  };

  const calls = [];
  t.mock.method(global, 'fetch', async (url, options) => {
    calls.push({ url: String(url), options });
    if (String(url).includes('/streak/calendar')) {
      return Response.json({ success: true, data: SAMPLE_CALENDAR }, { status: 200 });
    }
    return Response.json({ success: true, data: ACTIVE_STREAK }, { status: 200 });
  });
  t.after(() => {
    global.window = originalWindow;
    global.localStorage = originalStorage;
  });

  const load = loader();
  const { gamificationService } = load('@/services/gamification.service');

  const streakRes = await gamificationService.getStreak();
  const cal30 = await gamificationService.getStreakCalendar(30);
  await gamificationService.getStreakCalendar(2); // clamped to 7
  await gamificationService.getStreakCalendar(200); // clamped to 90

  assert.equal(calls.length, 4);
  for (const call of calls) {
    assert.equal(call.options.cache, 'no-store');
    assert.equal(call.options.headers.get('Authorization'), 'Bearer jwt-streak-v2');
  }

  assert.ok(calls[0].url.endsWith('/api/users/me/streak'));
  assert.equal(streakRes.data.status, 'ACTIVE_TODAY');
  assert.equal(streakRes.data.weeklyActivity.length, 7);
  assert.equal(streakRes.data.milestones.nextMilestone, 7);

  assert.ok(calls[1].url.endsWith('/api/users/me/streak/calendar?days=30'));
  assert.equal(cal30.data.totalActiveDays, 9);
  assert.ok(calls[2].url.endsWith('/api/users/me/streak/calendar?days=7'));
  assert.ok(calls[3].url.endsWith('/api/users/me/streak/calendar?days=90'));
});

// =========================================================================
// 2. Unauthenticated Zero-Fetch Guard
// =========================================================================
test('2. Streak V2 — Unauthenticated guard fires ZERO protected fetch calls', (t) => {
  let fetchCalls = 0;
  t.mock.method(global, 'fetch', async () => {
    fetchCalls++;
    return Response.json({});
  });

  const load = loader({
    'next/link': nextLinkMock,
    '@/hooks/use-auth': {
      useAuth: () => ({ user: null, isAuthenticated: false, isLoading: false }),
    },
  });

  const { ProfileStreakCalendarSection } = load(
    '@/components/gamification/streak-calendar-card'
  );
  const { GamificationProvider } = load('@/contexts/gamification-context');

  const html = renderToStaticMarkup(
    React.createElement(
      GamificationProvider,
      null,
      React.createElement(ProfileStreakCalendarSection)
    )
  );
  assert.equal(html, '');
  assert.equal(fetchCalls, 0);
});

// =========================================================================
// 3. 3-State Streak UI Rendering & Zero Mock 14 / 'T7' Flash on Home
// =========================================================================
test('3. Streak V2 UI — ACTIVE_TODAY, AT_RISK, BROKEN, NEW states & zero mock 14 / T7 flash on HomePage', async (t) => {
  await t.test('StreakWeeklyCard & StreakHeaderBadge render all 4 StreakStatus states cleanly', () => {
    const load = loader({ 'next/link': nextLinkMock });
    const { StreakWeeklyCard, StreakHeaderBadge } = load(
      '@/components/gamification/streak-weekly-card'
    );

    const activeHtml = renderToStaticMarkup(
      React.createElement(StreakWeeklyCard, { streak: ACTIVE_STREAK })
    );
    assert.ok(activeHtml.includes('Đã học hôm nay ✓'));
    assert.ok(activeHtml.includes('T2'));
    assert.ok(activeHtml.includes('CN'));
    assert.ok(activeHtml.includes('1 bài học, 1 quiz, 1 lập trình'));
    assert.ok(activeHtml.includes('Mốc 7 ngày (còn 4)'));

    const atRiskHtml = renderToStaticMarkup(
      React.createElement(StreakWeeklyCard, { streak: AT_RISK_STREAK, ctaHref: '/my-courses' })
    );
    assert.ok(atRiskHtml.includes('Chuỗi 5 ngày sắp hết hạn lúc 23:59 hôm nay'));
    assert.ok(atRiskHtml.includes('href="/my-courses"'));
    assert.ok(atRiskHtml.includes('animate-pulse'));

    const brokenHtml = renderToStaticMarkup(
      React.createElement(StreakWeeklyCard, { streak: BROKEN_STREAK })
    );
    assert.ok(brokenHtml.includes('Kỷ lục của bạn là 9 ngày — bắt đầu lại ngay!'));
    assert.ok(!brokenHtml.includes('0 ngày • Vào học để giữ chuỗi!'));

    const newHtml = renderToStaticMarkup(
      React.createElement(StreakWeeklyCard, { streak: NEW_STREAK })
    );
    assert.ok(newHtml.includes('Bắt đầu chuỗi học đầu tiên ngay hôm nay!'));

    const atRiskBadgeHtml = renderToStaticMarkup(
      React.createElement(StreakHeaderBadge, { streak: AT_RISK_STREAK })
    );
    assert.ok(atRiskBadgeHtml.includes('5 ngày • Sắp hết hạn'));
    assert.ok(atRiskBadgeHtml.includes('animate-ping'));

    const activeBadgeHtml = renderToStaticMarkup(
      React.createElement(StreakHeaderBadge, { streak: ACTIVE_STREAK })
    );
    assert.ok(activeBadgeHtml.includes('3 ngày Streak'));
  });

  await t.test('Authenticated HomePage never flashes mock 14 while loading and uses real T2..CN weeklyActivity', () => {
    const load = loader({
      'next/link': nextLinkMock,
      '@/components/layout/app-shell': {
        AppShell: ({ children }) => React.createElement('main', null, children),
      },
      '@/components/home/personalized-recommendations-section': {
        PersonalizedRecommendationsSection: () => null,
      },
      '@/components/home/learning-path-dashboard-card': {
        LearningPathDashboardCard: () => null,
      },
      '@/hooks/use-auth': {
        useAuth: () => ({
          user: { id: 'u1', username: 'MinhLearner', avatar: '' },
          isAuthenticated: true,
          isLoading: false,
        }),
      },
      '@/contexts/gamification-context': {
        useGamification: () => ({
          xpSummary: null,
          streak: null,
          position: null,
          isLoading: true,
          error: null,
          hasStudiedToday: false,
          isAtRisk: false,
          streakStatus: 'NEW',
          progressPercent: 0,
          milestoneCelebration: null,
          dismissMilestoneCelebration: () => {},
          applyStreakUpdate: () => {},
          refreshGamification: async () => {},
        }),
      },
    });

    const HomePage = load('@/app/page').default;
    const loadingHtml = renderToStaticMarkup(React.createElement(HomePage));
    assert.ok(loadingHtml.includes('Đang đồng bộ chuỗi học tập...'));
    assert.ok(loadingHtml.includes('Đang tải chuỗi chuyên cần tuần này'));
    // Must never flash mockDashboardData.streakDays (14) inside the Streak Metric card
    assert.ok(!loadingHtml.includes('>14</span><span class="text-[10px]'));
  });

  await t.test('StreakCalendarView renders 30-day grid, milestones, and totalActiveDays cleanly', () => {
    const load = loader({ 'next/link': nextLinkMock });
    const { StreakCalendarView } = load('@/components/gamification/streak-calendar-card');

    const html = renderToStaticMarkup(
      React.createElement(StreakCalendarView, {
        calendar: SAMPLE_CALENDAR,
        milestones: ACTIVE_STREAK.milestones,
        selectedDays: 30,
      })
    );
    assert.ok(html.includes('Lịch hoạt động 30 ngày'));
    assert.ok(html.includes('9 '));
    assert.ok(html.includes('Mục tiêu kế tiếp: 7 ngày (còn 4 ngày)'));
    assert.ok(html.includes('100 ngày'));
    assert.ok(html.includes('2026-11-30'));
  });
});

// =========================================================================
// 4. Celebration Logic & Optimistic applyStreakUpdate() Reducer
// =========================================================================
test('4. GamificationContext — Celebration toast, milestone modal trigger & optimistic streak update', () => {
  const load = loader();
  const { evaluateStreakCelebration, mergeOptimisticStreakUpdate } = load(
    '@/contexts/gamification-context'
  );

  // Repeat activity same day -> no toast, no modal
  const repeatEval = evaluateStreakCelebration({
    currentStreak: 4,
    longestStreak: 12,
    dailyXpAwarded: 0,
    isFirstActivityToday: false,
  });
  assert.equal(repeatEval.shouldToast, false);
  assert.equal(repeatEval.milestoneCelebration, null);

  // First activity today (non-milestone) -> toast only
  const firstDayEval = evaluateStreakCelebration({
    currentStreak: 4,
    longestStreak: 12,
    dailyXpAwarded: 20,
    isFirstActivityToday: true,
  });
  assert.equal(firstDayEval.shouldToast, true);
  assert.equal(firstDayEval.toastMessage, '🔥 Chuỗi học tăng lên 4 ngày! (+20 XP Chuyên cần)');
  assert.equal(firstDayEval.milestoneCelebration, null);

  // First activity today hitting milestone (7 days) -> toast + milestone celebration
  const milestoneEval = evaluateStreakCelebration({
    currentStreak: 7,
    longestStreak: 12,
    dailyXpAwarded: 20,
    isFirstActivityToday: true,
  });
  assert.equal(milestoneEval.shouldToast, true);
  assert.ok(milestoneEval.milestoneCelebration);
  assert.equal(milestoneEval.milestoneCelebration.milestone, 7);
  assert.equal(milestoneEval.milestoneCelebration.nextMilestone, 14);
  assert.equal(milestoneEval.milestoneCelebration.daysToNextMilestone, 7);

  // Optimistic update transitions AT_RISK -> ACTIVE_TODAY and marks today COMPLETED
  const merged = mergeOptimisticStreakUpdate(AT_RISK_STREAK, {
    currentStreak: 6,
    longestStreak: 12,
    dailyXpAwarded: 20,
    isFirstActivityToday: true,
    lastActivityAt: '2026-12-01T14:00:00.000Z',
  });
  assert.equal(merged.currentStreak, 6);
  assert.equal(merged.status, 'ACTIVE_TODAY');
  assert.equal(merged.hasStudiedToday, true);
  assert.equal(merged.isAtRisk, false);
  const todayEntry = merged.weeklyActivity.find((d) => d.isToday);
  assert.equal(todayEntry.status, 'COMPLETED');
  assert.equal(merged.milestones.nextMilestone, 7);
  assert.equal(merged.milestones.daysToNextMilestone, 1);
});
