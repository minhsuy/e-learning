// REM-V2 — Study Reminder V2 UI & Enrolled-Course Deep-Linking Automated Tests
// Verifies all 5 `/api/study-reminders/*` V2 endpoints (Bearer JWT, cache: no-store),
// `getNotificationTargetUrl()` for `STUDY_REMINDER` (/courses/:slug, open-redirect protection, NEVER /roadmap),
// unauthenticated zero-fetch guard, and SSR rendering of TargetPreview, HistoryList, SettingsForm, and Modal.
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

const SAMPLE_TARGET_PREVIEW = {
  hasEligibleCourse: true,
  eligibleCourseCount: 2,
  selectedCourse: {
    courseId: '00d7b29c-a915-5905-9592-b282bd2194dc',
    slug: 'nextjs-masterclass',
    title: 'Next.js Masterclass',
    image: 'https://cdn.example.com/nextjs.jpg',
    progress: 45,
    ctaUrl: '/courses/nextjs-masterclass',
    selectionTier: 'IN_PROGRESS',
    selectionReason:
      'Prioritized in-progress enrolled course (45%) with oldest course activity / least recent reminder.',
    enrolledAt: '2026-11-15T08:00:00.000Z',
    lastCourseActivityAt: '2026-11-26T09:00:00.000Z',
    lastRemindedAt: null,
  },
  projectedTriggerType: 'INACTIVITY_NUDGE',
  wouldSkipReason: null,
  selectionExplanation:
    'Prioritized in-progress enrolled course (45%) with oldest course activity / least recent reminder.',
};

const SAMPLE_SETTINGS = {
  id: '8a4f0a34-2e8c-4b75-9a90-2b305d213d9e',
  userId: '123e4567-e89b-12d3-a456-426614174000',
  isEnabled: true,
  reminderTime: '20:30',
  daysOfWeek: [1, 3, 5],
  timezone: 'Asia/Ho_Chi_Minh',
  channelInApp: true,
  channelEmail: true,
  streakAtRiskEnabled: true,
  inactivityDaysThreshold: 3,
  nextRunAt: '2026-12-01T13:30:00.000Z',
  lastRemindedAt: '2026-11-29T13:30:00.000Z',
  createdAt: '2026-11-20T12:15:00.000Z',
  updatedAt: '2026-11-30T12:15:00.000Z',
};

const SAMPLE_DELIVERIES = [
  {
    id: 'd2f1a812-3c44-4d0e-9a91-1f8e7724c001',
    settingId: SAMPLE_SETTINGS.id,
    userId: SAMPLE_SETTINGS.userId,
    selectedCourse: {
      id: '00d7b29c-a915-5905-9592-b282bd2194dc',
      title: 'Next.js Masterclass',
      slug: 'nextjs-masterclass',
      image: 'https://cdn.example.com/nextjs.jpg',
    },
    reminderType: 'INACTIVITY_NUDGE',
    channel: 'IN_APP',
    periodKey: 'INACTIVE:2026-11-30',
    status: 'DELIVERED',
    attemptCount: 1,
    skipOrFailureReason: null,
    metadata: {
      targetUrl: '/courses/nextjs-masterclass',
      courseSlug: 'nextjs-masterclass',
      courseTitle: 'Next.js Masterclass',
    },
    claimedAt: '2026-11-30T13:00:00.000Z',
    sentAt: '2026-11-30T13:00:01.000Z',
  },
  {
    id: 'd2f1a812-3c44-4d0e-9a91-1f8e7724c002',
    settingId: SAMPLE_SETTINGS.id,
    userId: SAMPLE_SETTINGS.userId,
    selectedCourse: {
      id: '00d7b29c-a915-5905-9592-b282bd2194dc',
      title: 'Next.js Masterclass',
      slug: 'nextjs-masterclass',
      image: '',
    },
    reminderType: 'DAILY_STUDY',
    channel: 'SYSTEM',
    periodKey: 'DAILY:2026-11-29',
    status: 'SKIPPED',
    attemptCount: 1,
    skipOrFailureReason: 'COURSE_STUDIED_TODAY',
    metadata: null,
    claimedAt: '2026-11-29T13:00:00.000Z',
    sentAt: null,
  },
  {
    id: 'd2f1a812-3c44-4d0e-9a91-1f8e7724c003',
    settingId: SAMPLE_SETTINGS.id,
    userId: SAMPLE_SETTINGS.userId,
    selectedCourse: {
      id: '00d7b29c-a915-5905-9592-b282bd2194dc',
      title: 'Next.js Masterclass',
      slug: 'nextjs-masterclass',
      image: '',
    },
    reminderType: 'STREAK_AT_RISK',
    channel: 'EMAIL',
    periodKey: 'STREAK:2026-11-28',
    status: 'FAILED',
    attemptCount: 2,
    skipOrFailureReason: 'SMTP timeout',
    metadata: {
      targetUrl: '/courses/nextjs-masterclass',
    },
    claimedAt: '2026-11-28T13:00:00.000Z',
    sentAt: null,
  },
];

const SAMPLE_TEST_RESULT = {
  userId: SAMPLE_SETTINGS.userId,
  settingId: SAMPLE_SETTINGS.id,
  periodKey: 'TEST:59e5a1d2-4d30-4c9a-9022-7c907f34e2a1',
  outcome: 'DELIVERED',
  reminderType: 'INACTIVITY_NUDGE',
  skipReason: null,
  selectedCourse: {
    courseId: '00d7b29c-a915-5905-9592-b282bd2194dc',
    slug: 'nextjs-masterclass',
    title: 'Next.js Masterclass',
    progress: 45,
    ctaUrl: '/courses/nextjs-masterclass',
    selectionTier: 'IN_PROGRESS',
  },
  channels: [
    {
      channel: 'IN_APP',
      status: 'DELIVERED',
      deliveryId: 'c1f8a220-1b2c-4d3e-8f90-1234567890ab',
      attemptCount: 1,
    },
  ],
};

// =========================================================================
// 1. All 5 Study Reminder V2 Service Methods (Bearer JWT + cache: no-store)
// =========================================================================
test('1. studyReminderService — Calls all 5 REM-V2 endpoints with Bearer JWT and cache: no-store', async (t) => {
  const storage = new Map([['tmdemy_access_token', 'jwt-rem-v2-token']]);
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
  const { studyReminderService } = load('@/services/study-reminder.service');

  await studyReminderService.getReminderSettings();
  await studyReminderService.updateReminderSettings({
    isEnabled: true,
    reminderTime: '20:30',
    daysOfWeek: [5, 1, 3, 1, 99],
    channelInApp: true,
    channelEmail: false,
    streakAtRiskEnabled: true,
    inactivityDaysThreshold: 3,
  });
  await studyReminderService.getReminderTargetPreview();
  await studyReminderService.getReminderHistory(); // default limit=20
  await studyReminderService.getReminderHistory(999); // clamped to 50
  await studyReminderService.triggerTestReminder();

  assert.equal(calls.length, 6);
  for (const call of calls) {
    assert.equal(call.options.cache, 'no-store');
    assert.equal(call.options.headers.get('Authorization'), 'Bearer jwt-rem-v2-token');
  }

  assert.equal(calls[0].options.method, 'GET');
  assert.ok(calls[0].url.endsWith('/api/study-reminders/settings'));

  assert.equal(calls[1].options.method, 'PUT');
  assert.ok(calls[1].url.endsWith('/api/study-reminders/settings'));
  assert.equal(calls[1].options.headers.get('Content-Type'), 'application/json');
  assert.deepEqual(JSON.parse(calls[1].options.body), {
    isEnabled: true,
    reminderTime: '20:30',
    daysOfWeek: [1, 3, 5],
    channelInApp: true,
    channelEmail: false,
    streakAtRiskEnabled: true,
    inactivityDaysThreshold: 3,
  });

  assert.equal(calls[2].options.method, 'GET');
  assert.ok(calls[2].url.endsWith('/api/study-reminders/preview-target'));

  assert.equal(calls[3].options.method, 'GET');
  assert.ok(calls[3].url.endsWith('/api/study-reminders/history?limit=20'));

  assert.equal(calls[4].options.method, 'GET');
  assert.ok(calls[4].url.endsWith('/api/study-reminders/history?limit=50'));

  assert.equal(calls[5].options.method, 'POST');
  assert.ok(calls[5].url.endsWith('/api/study-reminders/test-trigger'));
  assert.equal(calls[5].options.headers.get('Content-Type'), 'application/json');
  assert.equal(calls[5].options.body, '{}');
});

test('1b. studyReminderService — Auto-refreshes JWT on 401 jwt expired and replays PUT /settings & POST /test-trigger', async (t) => {
  const storage = new Map([
    ['tmdemy_access_token', 'expired-access-token'],
    ['tmdemy_refresh_token', 'valid-refresh-token'],
  ]);
  const originalWindow = global.window;
  const originalStorage = global.localStorage;
  global.window = { localStorage: storage, dispatchEvent() {} };
  global.localStorage = {
    getItem: (k) => storage.get(k) ?? null,
    setItem: (k, v) => storage.set(k, v),
    removeItem: (k) => storage.delete(k),
  };

  const seenAuthHeaders = [];
  t.mock.method(global, 'fetch', async (url, options) => {
    if (String(url).endsWith('/api/users/access_token')) {
      return Response.json(
        { success: true, access_token: 'fresh-access-token' },
        { status: 200 }
      );
    }
    const auth = options.headers.get('Authorization');
    seenAuthHeaders.push({ method: options.method, url: String(url), auth });
    if (auth === 'Bearer expired-access-token') {
      return Response.json({ success: false, error: 'jwt expired' }, { status: 401 });
    }
    return Response.json({ success: true, data: SAMPLE_SETTINGS }, { status: 200 });
  });
  t.after(() => {
    global.window = originalWindow;
    global.localStorage = originalStorage;
  });

  const load = loader();
  const { studyReminderService } = load('@/services/study-reminder.service');
  const { normalizeStudyReminderError } = load('@/types/study-reminder');
  const { AppApiError } = load('@/types/api');

  const putRes = await studyReminderService.updateReminderSettings({ isEnabled: true });
  assert.equal(putRes.success, true);

  const postRes = await studyReminderService.triggerTestReminder();
  assert.equal(postRes.success, true);

  // PUT failed once with expired token, refreshed, replayed with fresh token; POST then used fresh token
  assert.equal(seenAuthHeaders[0].auth, 'Bearer expired-access-token');
  assert.equal(seenAuthHeaders[1].auth, 'Bearer fresh-access-token');
  assert.equal(seenAuthHeaders[2].auth, 'Bearer fresh-access-token');

  // Verify error normalizer never misclassifies 400/404/500/network as session-expired
  assert.ok(
    !normalizeStudyReminderError(
      new AppApiError({ statusCode: 400, message: 'reminderTime invalid' })
    ).includes('Phiên đăng nhập')
  );
  assert.ok(
    !normalizeStudyReminderError(
      new AppApiError({ statusCode: 0, message: 'Network error' })
    ).includes('Phiên đăng nhập')
  );
  assert.ok(
    normalizeStudyReminderError(
      new AppApiError({ statusCode: 401, message: 'Unauthorized', raw: { message: 'Unauthorized' } })
    ).includes('HTTP 401')
  );
  assert.ok(
    normalizeStudyReminderError(
      new AppApiError({ statusCode: 401, message: 'jwt expired', raw: { error: 'jwt expired' } })
    ).includes('Phiên đăng nhập đã hết hạn')
  );
});

// =========================================================================
// 2. Notification Deep-Linking for STUDY_REMINDER (Enrolled Course Only)
// =========================================================================
test('2. notification-utils — Resolves STUDY_REMINDER strictly to /courses/:slug, blocks open redirects & never falls back to /roadmap', () => {
  const load = loader();
  const { getNotificationTargetUrl, getNotificationTypeMeta } = load('@/lib/notification-utils');

  const meta = getNotificationTypeMeta('STUDY_REMINDER');
  assert.equal(meta.label, 'Nhắc nhở học tập');
  assert.equal(meta.icon, 'alarm');

  assert.equal(
    getNotificationTargetUrl({
      id: 'n1',
      type: 'STUDY_REMINDER',
      message: 'Tiếp tục học Next.js Masterclass!',
      isRead: false,
      createdAt: '2026-11-30T13:00:00.000Z',
      metadata: {
        reminderType: 'INACTIVITY_NUDGE',
        targetUrl: '/courses/nextjs-masterclass',
        courseSlug: 'nextjs-masterclass',
      },
    }),
    '/courses/nextjs-masterclass'
  );

  // Resolves from courseSlug if targetUrl is missing
  assert.equal(
    getNotificationTargetUrl('STUDY_REMINDER', null, { courseSlug: 'react-pro' }),
    '/courses/react-pro'
  );

  // Never falls back to /roadmap (even if legacy metadata had /roadmap)
  assert.equal(
    getNotificationTargetUrl('STUDY_REMINDER', null, { targetUrl: '/roadmap' }),
    '/my-courses'
  );
  assert.equal(
    getNotificationTargetUrl({
      id: 'n2',
      type: 'STUDY_REMINDER',
      message: 'Đến giờ học rồi!',
      isRead: false,
      createdAt: '2026-11-30T13:00:00.000Z',
      metadata: null,
    }),
    '/my-courses'
  );

  // Blocks external & protocol-relative open redirects
  assert.equal(
    getNotificationTargetUrl('STUDY_REMINDER', null, { targetUrl: 'https://evil.example/phish' }),
    '/my-courses'
  );
  assert.equal(
    getNotificationTargetUrl('STUDY_REMINDER', null, { targetUrl: '//evil.example/phish' }),
    '/my-courses'
  );

  // Handles JSON-stringified metadata & ctaUrl cleanly
  assert.equal(
    getNotificationTargetUrl(
      'STUDY_REMINDER',
      null,
      JSON.stringify({ targetUrl: '/courses/typescript-deep-dive' })
    ),
    '/courses/typescript-deep-dive'
  );
  assert.equal(
    getNotificationTargetUrl('STUDY_REMINDER', null, { ctaUrl: '/courses/prisma-essentials' }),
    '/courses/prisma-essentials'
  );
});

test('2b. /roadmap & Home Learning Path — Strictly ZERO residual reminder UI/references', () => {
  const checkedFiles = [
    path.join(root, 'src', 'app', 'roadmap', 'page.tsx'),
    path.join(root, 'src', 'hooks', 'use-learning-path.ts'),
    path.join(root, 'src', 'components', 'home', 'learning-path-dashboard-card.tsx'),
    ...fs
      .readdirSync(path.join(root, 'src', 'components', 'roadmap'))
      .map((f) => path.join(root, 'src', 'components', 'roadmap', f)),
  ];

  const forbidden = /study-reminders|StudyReminder|Nhắc nhở|nhắc nhở|\breminder\b/i;
  for (const filePath of checkedFiles) {
    const content = fs.readFileSync(filePath, 'utf8');
    assert.ok(
      !forbidden.test(content),
      `Residual reminder reference found in ${path.relative(root, filePath)}`
    );
  }
});

// =========================================================================
// 3. Unauthenticated Guard & Modular V2 Component SSR Rendering
// =========================================================================
test('3. Study Reminder V2 UI — Unauthenticated zero-fetch guard & SSR states', async (t) => {
  await t.test('StudyReminderQuickTrigger renders null with ZERO fetch calls when unauthenticated', () => {
    let fetchCalls = 0;
    t.mock.method(global, 'fetch', async () => {
      fetchCalls++;
      return Response.json({});
    });

    const load = loader({
      'next/link': nextLinkMock,
      '@/hooks/use-auth': {
        useAuth: () => ({
          user: null,
          isAuthenticated: false,
          isLoading: false,
        }),
      },
    });

    const { StudyReminderQuickTrigger } = load(
      '@/components/study-reminders/study-reminder-quick-trigger'
    );
    const html = renderToStaticMarkup(React.createElement(StudyReminderQuickTrigger));
    assert.equal(html, '');
    assert.equal(fetchCalls, 0);
  });

  await t.test('StudyReminderTargetPreview renders eligible enrolled course card & NO_ELIGIBLE_ENROLLMENT empty state with zero /roadmap links', () => {
    const load = loader({ 'next/link': nextLinkMock });
    const { StudyReminderTargetPreview } = load(
      '@/components/study-reminders/study-reminder-target-preview'
    );

    const eligibleHtml = renderToStaticMarkup(
      React.createElement(StudyReminderTargetPreview, {
        targetPreview: SAMPLE_TARGET_PREVIEW,
      })
    );
    assert.ok(eligibleHtml.includes('Next.js Masterclass'));
    assert.ok(eligibleHtml.includes('https://cdn.example.com/nextjs.jpg'));
    assert.ok(eligibleHtml.includes('45%'));
    assert.ok(eligibleHtml.includes('Đang học (45%)'));
    assert.ok(eligibleHtml.includes('Nhắc quay lại khóa học'));
    assert.ok(eligibleHtml.includes('Prioritized in-progress enrolled course'));
    assert.ok(eligibleHtml.includes('href="/courses/nextjs-masterclass"'));
    assert.ok(!eligibleHtml.includes('/roadmap'));

    const emptyHtml = renderToStaticMarkup(
      React.createElement(StudyReminderTargetPreview, {
        targetPreview: {
          hasEligibleCourse: false,
          eligibleCourseCount: 0,
          selectedCourse: null,
          projectedTriggerType: null,
          wouldSkipReason: 'NO_ELIGIBLE_ENROLLMENT',
        },
      })
    );
    assert.ok(emptyHtml.includes('Chưa có khóa học đã ghi danh nào đang học dở'));
    assert.ok(emptyHtml.includes('href="/courses"'));
    assert.ok(emptyHtml.includes('href="/my-courses"'));
    assert.ok(!emptyHtml.includes('/roadmap'));
  });

  await t.test('StudyReminderHistoryList renders selectedCourse links, DELIVERED, SKIPPED (COURSE_STUDIED_TODAY) & FAILED states', () => {
    const load = loader({ 'next/link': nextLinkMock });
    const { StudyReminderHistoryList } = load(
      '@/components/study-reminders/study-reminder-history-list'
    );

    const html = renderToStaticMarkup(
      React.createElement(StudyReminderHistoryList, {
        deliveries: SAMPLE_DELIVERIES,
        onRefresh: async () => {},
      })
    );

    assert.ok(html.includes('Next.js Masterclass'));
    assert.ok(html.includes('href="/courses/nextjs-masterclass"'));
    assert.ok(html.includes('Đã gửi'));
    assert.ok(html.includes('Đã bỏ qua'));
    assert.ok(html.includes('Bạn đã học khóa mục tiêu trong hôm nay'));
    assert.ok(html.includes('Thất bại'));
    assert.ok(html.includes('SMTP timeout'));
    assert.ok(!html.includes('/roadmap'));
  });

  await t.test('StudyReminderSettingsForm renders V2 settings, validation block, DELIVERED & SKIPPED test-trigger outcomes', () => {
    const load = loader({ 'next/link': nextLinkMock });
    const { StudyReminderSettingsForm } = load(
      '@/components/study-reminders/study-reminder-settings-form'
    );

    const validHtml = renderToStaticMarkup(
      React.createElement(StudyReminderSettingsForm, {
        settings: SAMPLE_SETTINGS,
        targetPreview: SAMPLE_TARGET_PREVIEW,
        deliveries: SAMPLE_DELIVERIES,
        lastTestResult: SAMPLE_TEST_RESULT,
        isSaving: false,
        isTesting: false,
        error: null,
        onSave: async () => SAMPLE_SETTINGS,
        onTestTrigger: async () => SAMPLE_TEST_RESULT,
        onRefreshHistory: async () => SAMPLE_DELIVERIES,
      })
    );
    assert.ok(validHtml.includes('aria-checked="true"'));
    assert.ok(validHtml.includes('20:30'));
    assert.ok(validHtml.includes('T2–T4–T6'));
    assert.ok(validHtml.includes('Đã gửi nhắc nhở thử'));
    assert.ok(validHtml.includes('href="/courses/nextjs-masterclass"'));

    // Channel validation blocks saving when isEnabled=true and both channels are false
    const invalidHtml = renderToStaticMarkup(
      React.createElement(StudyReminderSettingsForm, {
        settings: { ...SAMPLE_SETTINGS, isEnabled: true, channelInApp: false, channelEmail: false },
        targetPreview: null,
        deliveries: [],
        isSaving: false,
        isTesting: false,
        error: null,
        onSave: async () => null,
        onTestTrigger: async () => null,
      })
    );
    assert.ok(invalidHtml.includes('role="alert"'));
    const submitChunk = invalidHtml
      .split('<button')
      .find((chunk) => chunk.includes('Lưu cài đặt nhắc nhở'));
    assert.ok(submitChunk && submitChunk.slice(0, submitChunk.indexOf('>')).includes('disabled=""'));

    // SKIPPED test-trigger outcome (NO_ELIGIBLE_ENROLLMENT)
    const skippedTestHtml = renderToStaticMarkup(
      React.createElement(StudyReminderSettingsForm, {
        settings: SAMPLE_SETTINGS,
        targetPreview: null,
        deliveries: [],
        lastTestResult: {
          ...SAMPLE_TEST_RESULT,
          outcome: 'SKIPPED',
          reminderType: 'NONE',
          skipReason: 'NO_ELIGIBLE_ENROLLMENT',
          selectedCourse: null,
          channels: [{ channel: 'SYSTEM', status: 'SKIPPED', skipReason: 'NO_ELIGIBLE_ENROLLMENT' }],
        },
        isSaving: false,
        isTesting: false,
        error: null,
        onSave: async () => null,
        onTestTrigger: async () => null,
      })
    );
    assert.ok(skippedTestHtml.includes('Đã bỏ qua: Chưa có khóa học đã ghi danh nào đang học dở'));
  });

  await t.test('StudyReminderSettingsModal renders closed empty & open dialog states', () => {
    const load = loader({ 'next/link': nextLinkMock });
    const { StudyReminderSettingsModal } = load(
      '@/components/study-reminders/study-reminder-settings-modal'
    );

    assert.equal(
      renderToStaticMarkup(
        React.createElement(StudyReminderSettingsModal, {
          isOpen: false,
          onClose: () => {},
          settings: SAMPLE_SETTINGS,
          targetPreview: SAMPLE_TARGET_PREVIEW,
          deliveries: [],
          isSaving: false,
          isTesting: false,
          error: null,
          onSave: async () => null,
          onTestTrigger: async () => null,
        })
      ),
      ''
    );

    const openHtml = renderToStaticMarkup(
      React.createElement(StudyReminderSettingsModal, {
        isOpen: true,
        onClose: () => {},
        settings: SAMPLE_SETTINGS,
        targetPreview: SAMPLE_TARGET_PREVIEW,
        deliveries: SAMPLE_DELIVERIES,
        isSaving: false,
        isTesting: false,
        error: null,
        onSave: async () => null,
        onTestTrigger: async () => null,
      })
    );
    assert.ok(openHtml.includes('role="dialog"'));
    assert.ok(openHtml.includes('aria-modal="true"'));
    assert.ok(openHtml.includes('Next.js Masterclass'));
  });
});
