// MENTOR-02 & Dedicated Split-Pane Coding Studio Automated Tests
// Verifies requestAiMentorFeedback (POST), getAiMentorFeedback (GET hit + data: null miss),
// getLessonCodingProgress with Bearer JWT + cache: no-store, 429/502/503 error normalization,
// redesigned editorial AICodeMentorPanel (zero AI clichés, spoiler-guarded nextStepHint,
// SOCRATIC_DEBUG & CLEAN_CODE_REVIEW), StudentCodingView split-pane studio SSR,
// and /learn/[slug]/coding route + classroom navigation wiring.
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

const EXERCISE_ID = 'c1d2e3f4-0000-4000-8000-000000000003';
const SUBMISSION_ID = 'a1b2c3d4-0000-4000-8000-000000000002';
const LESSON_ID = '832a4406-9f45-5e54-9dc4-dc5b05bd10fa';

const SOCRATIC_FEEDBACK = {
  id: 'b1f2c3d4-0000-4000-8000-000000000001',
  submissionId: SUBMISSION_ID,
  exerciseId: EXERCISE_ID,
  cached: true,
  mode: 'SOCRATIC_DEBUG',
  diagnosis: {
    summary:
      'Hàm hiện tại dùng hai vòng lặp lồng nhau nên dễ vượt quá giới hạn thời gian khi đầu vào lớn.',
    errorCategory: 'ALGORITHMIC_COMPLEXITY',
    suspectedArea: {
      lineRange: 'L3-L9',
      construct: 'Vòng lặp for lồng nhau tìm cặp tổng',
    },
  },
  socraticQuestions: [
    'Khi đang xét phần tử x, có cấu trúc dữ liệu nào giúp kiểm tra (target - x) đã xuất hiện chưa trong O(1) không?',
    'Nếu mảng chứa hai phần tử giống nhau cùng tạo thành target, bạn nên kiểm tra bảng băm trước hay ghi vào bảng băm trước?',
  ],
  nextStepHint:
    'SPOILER_GUARDED_HINT_USE_MAP_SINGLE_PASS: Thử lưu các giá trị đã đi qua kèm chỉ số vào một Map trong một lần duyệt duy nhất.',
  complexity: {
    currentTime: 'O(n^2)',
    currentSpace: 'O(1)',
    targetTime: 'O(n)',
    targetSpace: 'O(n)',
  },
  bonusXp: {
    eligible: false,
    awarded: 0,
    alreadyClaimed: false,
  },
  meta: {
    modelId: 'gemini-3.1-flash-lite',
    promptVersion: 'v1',
    latencyMs: 1420,
    createdAt: '2026-12-02T12:55:00.000Z',
    dailyQuotaUsed: 1,
    dailyQuotaLimit: 25,
  },
};

const CLEAN_CODE_FEEDBACK = {
  id: 'b1f2c3d4-0000-4000-8000-000000000010',
  submissionId: SUBMISSION_ID,
  exerciseId: EXERCISE_ID,
  cached: false,
  mode: 'CLEAN_CODE_REVIEW',
  scorecard: {
    cleanCodeScore: 9,
    maxScore: 10,
    isOptimalComplexity: true,
    estimatedTimeComplexity: 'O(n)',
    estimatedSpaceComplexity: 'O(n)',
    summary: 'Lời giải đạt độ phức tạp tối ưu O(n), cấu trúc rõ ràng và xử lý tốt trường hợp biên.',
  },
  strengths: [
    'Sử dụng Map để giảm độ phức tạp thời gian xuống O(n).',
    'Kiểm tra điều kiện rỗng gọn gàng ngay đầu hàm.',
  ],
  refactoringSuggestions: [
    {
      title: 'Đặt tên biến tường minh hơn',
      detail: "Đổi tên biến 'm' thành 'indexByValue' để tăng khả năng đọc hiểu.",
      lineRange: 'L2-L6',
    },
  ],
  bonusXp: {
    eligible: true,
    awarded: 10,
    alreadyClaimed: false,
    reason: 'Đạt Clean Code Score >= 8/10 và độ phức tạp tối ưu (+10 XP)!',
  },
  meta: {
    modelId: 'gemini-3.1-flash-lite',
    promptVersion: 'v1',
    latencyMs: 1280,
    createdAt: '2026-12-02T12:56:00.000Z',
    dailyQuotaUsed: 2,
    dailyQuotaLimit: 25,
  },
};

// =========================================================================
// 1. codingExerciseService — POST & GET AI Mentor + Lesson Coding Progress
// =========================================================================
test('1. codingExerciseService — AI Mentor (POST/GET) & Lesson Coding Progress (Bearer + no-store)', async (t) => {
  const storage = new Map([['tmdemy_access_token', 'jwt-mentor-token']]);
  const originalWindow = global.window;
  const originalStorage = global.localStorage;
  global.window = { localStorage: storage, dispatchEvent() {} };
  global.localStorage = {
    getItem: (k) => storage.get(k) ?? null,
    setItem: (k, v) => storage.set(k, v),
    removeItem: (k) => storage.delete(k),
  };

  const calls = [];
  let mentorGetCount = 0;
  t.mock.method(global, 'fetch', async (url, options) => {
    const urlStr = String(url);
    calls.push({ url: urlStr, options });
    if (urlStr.endsWith('/progress')) {
      return Response.json({
        success: true,
        statusCode: 200,
        data: {
          lessonId: LESSON_ID,
          totalExercises: 1,
          completedExercises: 1,
          completionPercentage: 100,
          exercises: [
            {
              exerciseId: EXERCISE_ID,
              title: 'Two Sum',
              difficulty: 'EASY',
              completed: true,
            },
          ],
        },
      });
    }
    if (options.method === 'POST') {
      return Response.json({ success: true, statusCode: 200, data: CLEAN_CODE_FEEDBACK });
    }
    mentorGetCount++;
    if (mentorGetCount === 1) {
      return Response.json({ success: true, statusCode: 200, data: SOCRATIC_FEEDBACK });
    }
    return Response.json({
      success: true,
      statusCode: 200,
      message: 'No AI Mentor feedback cached for this submission yet',
      data: null,
    });
  });
  t.after(() => {
    global.window = originalWindow;
    global.localStorage = originalStorage;
  });

  const load = loader();
  const { codingExerciseService } = load('@/services/coding-exercise.service');

  const postRes = await codingExerciseService.requestAiMentorFeedback(EXERCISE_ID, SUBMISSION_ID);
  const getHitRes = await codingExerciseService.getAiMentorFeedback(EXERCISE_ID, SUBMISSION_ID);
  const getMissRes = await codingExerciseService.getAiMentorFeedback(EXERCISE_ID, SUBMISSION_ID);
  const progRes = await codingExerciseService.getLessonCodingProgress(LESSON_ID);

  assert.equal(calls.length, 4);
  for (const call of calls) {
    assert.equal(call.options.cache, 'no-store');
    assert.equal(call.options.headers.get('Authorization'), 'Bearer jwt-mentor-token');
  }

  assert.equal(calls[0].options.method, 'POST');
  assert.ok(
    calls[0].url.endsWith(`/api/coding-exercises/${EXERCISE_ID}/submissions/${SUBMISSION_ID}/ai-mentor`)
  );
  assert.equal(postRes.data.mode, 'CLEAN_CODE_REVIEW');
  assert.equal(postRes.data.bonusXp.awarded, 10);

  assert.equal(calls[1].options.method, 'GET');
  assert.equal(getHitRes.data.mode, 'SOCRATIC_DEBUG');
  assert.equal(getHitRes.data.cached, true);

  assert.equal(calls[2].options.method, 'GET');
  assert.equal(getMissRes.data, null);

  assert.equal(calls[3].options.method, 'GET');
  assert.ok(calls[3].url.endsWith(`/api/coding-exercises/lesson/${LESSON_ID}/progress`));
  assert.equal(progRes.data.completedExercises, 1);
  assert.equal(progRes.data.exercises[0].completed, true);
});

// =========================================================================
// 2. Contract Helpers & 429 / 502 / 503 Error Normalization
// =========================================================================
test('2. coding-exercise.ts — Status helpers, XP/execTime extractors & 429/503 error translation', () => {
  const load = loader();
  const {
    isAcceptedStatus,
    isMentorEligibleStatus,
    getSubmissionXpAwarded,
    getSubmissionExecutionTimeMs,
    normalizeCodingMentorError,
  } = load('@/types/coding-exercise');
  const { AppApiError } = load('@/types/api');

  assert.equal(isAcceptedStatus('ACCEPTED'), true);
  assert.equal(isAcceptedStatus('PASSED'), true);
  assert.equal(isAcceptedStatus('WRONG_ANSWER'), false);
  assert.equal(isAcceptedStatus(null), false);

  assert.equal(isMentorEligibleStatus('ACCEPTED'), true);
  assert.equal(isMentorEligibleStatus('WRONG_ANSWER'), true);
  assert.equal(isMentorEligibleStatus('PENDING'), false);
  assert.equal(isMentorEligibleStatus('RUNNING'), false);
  assert.equal(isMentorEligibleStatus('INTERNAL_ERROR'), false);

  assert.equal(
    getSubmissionXpAwarded({
      rewards: { codingXpAwarded: 30, dailyStreakXpAwarded: 20, totalXpAwarded: 50 },
      awardedXp: 30,
    }),
    50
  );
  assert.equal(getSubmissionXpAwarded({ awardedXp: 25 }), 25);
  assert.equal(getSubmissionExecutionTimeMs({ executionTime: 42, totalExecutionTimeMs: 0 }), 42);
  assert.equal(getSubmissionExecutionTimeMs({ totalExecutionTimeMs: 118 }), 118);

  const burstMsg = normalizeCodingMentorError(
    new AppApiError({ statusCode: 429, message: 'Too many requests' })
  );
  assert.ok(burstMsg.includes('quá nhanh'));

  const dailyMsg = normalizeCodingMentorError(
    new AppApiError({ statusCode: 429, message: 'Daily AI Code Mentor quota exceeded' })
  );
  assert.ok(dailyMsg.includes('hạn mức'));
  assert.ok(dailyMsg.includes('hôm nay'));

  const busyMsg = normalizeCodingMentorError(
    new AppApiError({ statusCode: 503, message: 'Service Unavailable' })
  );
  assert.ok(busyMsg.includes('Gemini'));
  assert.ok(busyMsg.includes('502/503'));
});

// =========================================================================
// 3. Redesigned Editorial AICodeMentorPanel (Zero AI Clichés + Spoiler Guard)
// =========================================================================
test('3. AICodeMentorPanel — Editorial PR Review layout, zero AI clichés & spoiler-guarded hint', () => {
  const load = loader({
    '@/contexts/gamification-context': {
      useGamification: () => ({
        refreshGamification: async () => {},
      }),
    },
  });
  const { AICodeMentorPanel } = load('@/components/coding-exercise/ai-code-mentor-panel');

  const panelSource = fs.readFileSync(
    path.join(root, 'src', 'components', 'coding-exercise', 'ai-code-mentor-panel.tsx'),
    'utf8'
  );
  for (const forbidden of ['✨', '🤖', '🪄', '🏆', '💡', 'bg-gradient-to-']) {
    assert.ok(
      !panelSource.includes(forbidden),
      `AICodeMentorPanel must not contain AI cliché token: ${forbidden}`
    );
  }

  // Ineligible status renders nothing
  assert.equal(
    renderToStaticMarkup(
      React.createElement(AICodeMentorPanel, {
        exerciseId: EXERCISE_ID,
        submissionId: SUBMISSION_ID,
        submissionStatus: 'RUNNING',
      })
    ),
    ''
  );

  // Failed submission idle CTA
  const failedCtaHtml = renderToStaticMarkup(
    React.createElement(AICodeMentorPanel, {
      exerciseId: EXERCISE_ID,
      submissionId: SUBMISSION_ID,
      submissionStatus: 'WRONG_ANSWER',
    })
  );
  assert.ok(failedCtaHtml.includes('Phân tích lỗi &amp; Gợi ý hướng giải'));
  assert.ok(failedCtaHtml.includes('Xem gợi ý hướng giải'));

  // Accepted submission idle CTA
  const acceptedCtaHtml = renderToStaticMarkup(
    React.createElement(AICodeMentorPanel, {
      exerciseId: EXERCISE_ID,
      submissionId: SUBMISSION_ID,
      submissionStatus: 'ACCEPTED',
    })
  );
  assert.ok(acceptedCtaHtml.includes('Đánh giá chất lượng code &amp; Độ phức tạp'));
  assert.ok(acceptedCtaHtml.includes('Đánh giá bài làm'));
  assert.ok(acceptedCtaHtml.includes('+Bonus XP'));

  // Mode 1: SOCRATIC_DEBUG — spoiler-guarded nextStepHint must NOT appear in initial DOM!
  const socraticHtml = renderToStaticMarkup(
    React.createElement(AICodeMentorPanel, {
      exerciseId: EXERCISE_ID,
      submissionId: SUBMISSION_ID,
      submissionStatus: 'TIME_LIMIT_EXCEEDED',
      initialFeedback: SOCRATIC_FEEDBACK,
    })
  );
  assert.ok(socraticHtml.includes('Lượt phân tích hôm nay: 1/25'));
  assert.ok(socraticHtml.includes('Đã lưu'));
  assert.ok(socraticHtml.includes('Độ phức tạp thuật toán'));
  assert.ok(socraticHtml.includes('L3-L9'));
  assert.ok(socraticHtml.includes('O(n^2)'));
  assert.ok(socraticHtml.includes('O(n)'));
  assert.ok(socraticHtml.includes('Câu hỏi gợi mở tư duy'));
  assert.ok(socraticHtml.includes('>01<'));
  assert.ok(socraticHtml.includes('>02<'));
  assert.ok(socraticHtml.includes('Xem gợi ý bước tiếp theo'));
  assert.ok(
    !socraticHtml.includes('SPOILER_GUARDED_HINT_USE_MAP_SINGLE_PASS'),
    'nextStepHint must stay collapsed & hidden from DOM until user toggles reveal'
  );

  // Mode 2: CLEAN_CODE_REVIEW — Scorecard + Strengths + PR Refactoring Cards + Bonus XP
  const cleanCodeHtml = renderToStaticMarkup(
    React.createElement(AICodeMentorPanel, {
      exerciseId: EXERCISE_ID,
      submissionId: SUBMISSION_ID,
      submissionStatus: 'ACCEPTED',
      initialFeedback: CLEAN_CODE_FEEDBACK,
    })
  );
  assert.ok(cleanCodeHtml.includes('>9<'));
  assert.ok(cleanCodeHtml.includes('/10'));
  assert.ok(cleanCodeHtml.includes('Độ phức tạp tối ưu'));
  assert.ok(cleanCodeHtml.includes('Time: O(n)'));
  assert.ok(cleanCodeHtml.includes('Space: O(n)'));
  assert.ok(cleanCodeHtml.includes('+10 XP Tối ưu'));
  assert.ok(cleanCodeHtml.includes('Điểm tốt'));
  assert.ok(cleanCodeHtml.includes('Đề xuất cải thiện'));
  assert.ok(cleanCodeHtml.includes('Đặt tên biến tường minh hơn'));
  assert.ok(cleanCodeHtml.includes('L2-L6'));
  assert.ok(cleanCodeHtml.includes('Lượt phân tích hôm nay: 2/25'));
});

// =========================================================================
// 4. Dedicated Split-Pane Coding Studio UI & /learn/[slug]/coding Wiring
// =========================================================================
test('4. StudentCodingView studioMode SSR & /learn/[slug]/coding navigation wiring', () => {
  const load = loader({
    'next/link': {
      __esModule: true,
      default: ({ href, children, ...rest }) =>
        React.createElement('a', { href, ...rest }, children),
    },
    '@/contexts/gamification-context': {
      useGamification: () => ({
        xpSummary: { xpTotal: 420 },
        streak: { currentStreak: 5 },
        applyStreakUpdate: () => {},
        refreshGamification: async () => {},
      }),
    },
  });
  const { StudentCodingView } = load('@/components/coding-exercise/student-coding-view');

  const studioHtml = renderToStaticMarkup(
    React.createElement(StudentCodingView, {
      studioMode: true,
      courseId: 'course-1',
      courseSlug: 'algorithms-101',
      courseTitle: 'Thuật toán & Cấu trúc dữ liệu',
      lessonId: LESSON_ID,
      returnLessonId: LESSON_ID,
      isEnrolled: true,
      initialSolvedIds: [EXERCISE_ID],
      preloadedExercises: [
        {
          id: EXERCISE_ID,
          lessonId: LESSON_ID,
          title: 'Two Sum',
          slug: 'two-sum',
          description: 'Tìm hai chỉ số có tổng bằng target.',
          difficulty: 'EASY',
          programmingLanguage: 'javascript',
          status: 'PUBLISHED',
          starterCode: 'function twoSum(nums, target) {\n  return [];\n}',
          testCases: [
            {
              id: 'tc-1',
              isPublic: true,
              isHidden: false,
              input: [[2, 7, 11, 15], 9],
              expectedOutput: [0, 1],
            },
          ],
        },
      ],
    })
  );

  // Top studio toolbar
  assert.ok(studioHtml.includes('Quay lại bài học'));
  assert.ok(studioHtml.includes(`/learn/algorithms-101?lesson=${LESSON_ID}`));
  assert.ok(studioHtml.includes('Thuật toán &amp; Cấu trúc dữ liệu'));
  assert.ok(studioHtml.includes('Two Sum'));
  assert.ok(studioHtml.includes('Dễ'));
  assert.ok(studioHtml.includes('5 ngày'));
  assert.ok(studioHtml.includes('420 XP'));
  assert.ok(studioHtml.includes('Chạy thử'));
  assert.ok(studioHtml.includes('Nộp bài'));

  // Left pane tabs & copyable example
  assert.ok(studioHtml.includes('Đề bài'));
  assert.ok(studioHtml.includes('Lịch sử nộp (0)'));
  assert.ok(studioHtml.includes('2000ms'));
  assert.ok(studioHtml.includes('Sao chép'));

  // Right pane editor & segmented console
  assert.ok(studioHtml.includes('Khôi phục code mẫu'));
  assert.ok(studioHtml.includes('Kết quả kiểm thử'));
  assert.ok(studioHtml.includes('Gợi ý &amp; Đánh giá'));

  // Route file & classroom redirect/navigation wiring
  const codingPagePath = path.join(root, 'src', 'app', 'learn', '[slug]', 'coding', 'page.tsx');
  assert.equal(fs.existsSync(codingPagePath), true, '/learn/[slug]/coding/page.tsx must exist');
  const codingPageSrc = fs.readFileSync(codingPagePath, 'utf8');
  assert.ok(codingPageSrc.includes('StudentCodingView'));
  assert.ok(codingPageSrc.includes('studioMode'));
  assert.ok(codingPageSrc.includes('router.replace(`/courses/${slug}`)'));

  const learnPageSrc = fs.readFileSync(
    path.join(root, 'src', 'app', 'learn', '[slug]', 'page.tsx'),
    'utf8'
  );
  assert.ok(learnPageSrc.includes('/learn/${slug}/coding'));
  assert.ok(learnPageSrc.includes("tabParam === 'coding'"));
  assert.ok(learnPageSrc.includes('handleOpenCodingStudio'));
});

// =========================================================================
// 5. Strict Per-Lesson Coding Exercise Scoping (Lesson A, Lesson B, Empty Lesson C)
// =========================================================================
test('5. Per-lesson scoping — Lesson A, Lesson B & Empty Lesson C never leak cross-lesson exercises', () => {
  const load = loader({
    'next/link': {
      __esModule: true,
      default: ({ href, children, ...rest }) =>
        React.createElement('a', { href, ...rest }, children),
    },
    '@/contexts/gamification-context': {
      useGamification: () => ({
        xpSummary: { xpTotal: 420 },
        streak: { currentStreak: 5 },
        applyStreakUpdate: () => {},
        refreshGamification: async () => {},
      }),
    },
  });
  const { filterExercisesByLesson } = load('@/types/coding-exercise');
  const { StudentCodingView } = load('@/components/coding-exercise/student-coding-view');

  const exerciseA = {
    id: 'ex-a',
    lessonId: 'lesson-a',
    title: 'Bài tập Mảng (Lesson A)',
    slug: 'bai-tap-mang',
    description: 'Tính tổng mảng.',
    difficulty: 'EASY',
    programmingLanguage: 'javascript',
    status: 'PUBLISHED',
    starterCode: 'function sumArray(arr) { return 0; }',
  };
  const exerciseB = {
    id: 'ex-b',
    lessonId: 'lesson-b',
    title: 'Bài tập Chuỗi (Lesson B)',
    slug: 'bai-tap-chuoi',
    description: 'Đảo ngược chuỗi.',
    difficulty: 'MEDIUM',
    programmingLanguage: 'javascript',
    status: 'PUBLISHED',
    starterCode: 'function reverseStr(s) { return ""; }',
  };
  const allCourseExercises = [exerciseA, exerciseB];

  // Lesson A -> ONLY Exercise A
  const lessonAExercises = filterExercisesByLesson(allCourseExercises, 'lesson-a');
  assert.deepEqual(
    lessonAExercises.map((e) => e.id),
    ['ex-a']
  );

  // Lesson B -> ONLY Exercise B
  const lessonBExercises = filterExercisesByLesson(allCourseExercises, 'lesson-b');
  assert.deepEqual(
    lessonBExercises.map((e) => e.id),
    ['ex-b']
  );

  // Lesson C (no coding exercises) -> strictly empty []
  const lessonCExercises = filterExercisesByLesson(allCourseExercises, 'lesson-c');
  assert.deepEqual(lessonCExercises, []);

  // SSR Lesson A: shows Exercise A + lessonTitle breadcrumb, never leaks Exercise B, no dropdown
  const lessonAHtml = renderToStaticMarkup(
    React.createElement(StudentCodingView, {
      studioMode: true,
      courseId: 'course-1',
      courseSlug: 'algorithms-101',
      courseTitle: 'Thuật toán & Cấu trúc dữ liệu',
      lessonId: 'lesson-a',
      lessonTitle: 'Bài 1: Mảng một chiều',
      returnLessonId: 'lesson-a',
      isEnrolled: true,
      preloadedExercises: allCourseExercises,
    })
  );
  assert.ok(lessonAHtml.includes('Bài tập Mảng (Lesson A)'));
  assert.ok(lessonAHtml.includes('Bài 1: Mảng một chiều'));
  assert.ok(!lessonAHtml.includes('Bài tập Chuỗi (Lesson B)'));
  assert.ok(!lessonAHtml.includes('aria-expanded'));

  // SSR Lesson B: shows Exercise B + lessonTitle breadcrumb, never leaks Exercise A
  const lessonBHtml = renderToStaticMarkup(
    React.createElement(StudentCodingView, {
      studioMode: true,
      courseId: 'course-1',
      courseSlug: 'algorithms-101',
      courseTitle: 'Thuật toán & Cấu trúc dữ liệu',
      lessonId: 'lesson-b',
      lessonTitle: 'Bài 2: Xử lý chuỗi',
      returnLessonId: 'lesson-b',
      isEnrolled: true,
      preloadedExercises: allCourseExercises,
    })
  );
  assert.ok(lessonBHtml.includes('Bài tập Chuỗi (Lesson B)'));
  assert.ok(lessonBHtml.includes('Bài 2: Xử lý chuỗi'));
  assert.ok(!lessonBHtml.includes('Bài tập Mảng (Lesson A)'));

  // SSR Lesson C: renders empty state + return link to Lesson C, NEVER falls back to Exercise A or B
  const lessonCHtml = renderToStaticMarkup(
    React.createElement(StudentCodingView, {
      studioMode: true,
      courseId: 'course-1',
      courseSlug: 'algorithms-101',
      courseTitle: 'Thuật toán & Cấu trúc dữ liệu',
      lessonId: 'lesson-c',
      lessonTitle: 'Bài 3: Lý thuyết độ phức tạp',
      returnLessonId: 'lesson-c',
      isEnrolled: true,
      preloadedExercises: allCourseExercises,
    })
  );
  assert.ok(lessonCHtml.includes('Bài học này hiện chưa có bài tập lập trình'));
  assert.ok(lessonCHtml.includes('Quay lại bài học'));
  assert.ok(lessonCHtml.includes('/learn/algorithms-101?lesson=lesson-c'));
  assert.ok(!lessonCHtml.includes('Bài tập Mảng (Lesson A)'));
  assert.ok(!lessonCHtml.includes('Bài tập Chuỗi (Lesson B)'));

  // Verify coding/page.tsx enforces filterExercisesByLesson and renders strict empty state
  const codingPageSrc = fs.readFileSync(
    path.join(root, 'src', 'app', 'learn', '[slug]', 'coding', 'page.tsx'),
    'utf8'
  );
  assert.ok(codingPageSrc.includes('filterExercisesByLesson'));
  assert.ok(codingPageSrc.includes('Bài học này hiện chưa có bài tập lập trình'));
  assert.ok(codingPageSrc.includes('lessonTitle={resolvedLessonTitle}'));
});
