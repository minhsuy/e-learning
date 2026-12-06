// STEP 10.3 — Teacher Withdrawal & Admin Payout UI Automated Tests
// Verifies BigInt payout amount validation, strict query/body hygiene (zero teacherId on teacher routes),
// all 11 Payout HTTP client methods, STEP 10.2 error code translation, and SSR rendering.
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

const TEACHER_UUID = '11111111-1111-4111-8111-111111111111';
const PAYOUT_UUID = '44444444-4444-4444-8444-444444444444';

// =========================================================================
// 1. BigInt Payout Amount Validation & Bounds
// =========================================================================
test('1. teacher-payout.ts — Exact BigInt Payout Amount Validation', async (t) => {
  const load = loader();
  const payoutLib = load('@/lib/teacher-payout');

  const bounds = {
    minPayoutAmountVnd: '100000',
    maxPayoutAmountVnd: '9999999999',
    availableBalanceVnd: '500000',
  };

  await t.test('rejects amounts below minimum, above availableBalance, above maxPayout, and non-integers', () => {
    const belowMin = payoutLib.validatePayoutAmountBigInt({ ...bounds, rawAmount: '99999' });
    assert.equal(belowMin.valid, false);
    assert.ok(belowMin.error.includes('tối thiểu'));

    const aboveAvail = payoutLib.validatePayoutAmountBigInt({ ...bounds, rawAmount: '500001' });
    assert.equal(aboveAvail.valid, false);
    assert.ok(aboveAvail.error.includes('vượt quá số dư khả dụng'));

    const aboveMax = payoutLib.validatePayoutAmountBigInt({
      minPayoutAmountVnd: '100000',
      maxPayoutAmountVnd: '9999999999',
      availableBalanceVnd: '9007199254740993001',
      rawAmount: '10000000000',
    });
    assert.equal(aboveMax.valid, false);
    assert.ok(aboveMax.error.includes('tối đa'));

    const decimal = payoutLib.validatePayoutAmountBigInt({ ...bounds, rawAmount: '200000.5' });
    assert.equal(decimal.valid, false);

    const zero = payoutLib.validatePayoutAmountBigInt({ ...bounds, rawAmount: '0' });
    assert.equal(zero.valid, false);
  });

  await t.test('accepts valid whole-VND canonical decimal strings & computes BigInt max withdrawable', () => {
    const exactMin = payoutLib.validatePayoutAmountBigInt({ ...bounds, rawAmount: '100000' });
    assert.equal(exactMin.valid, true);
    assert.equal(exactMin.canonicalAmount, '100000');

    const exactAvail = payoutLib.validatePayoutAmountBigInt({ ...bounds, rawAmount: '500000' });
    assert.equal(exactAvail.valid, true);
    assert.equal(exactAvail.canonicalAmount, '500000');

    // Beyond Number.MAX_SAFE_INTEGER precision check
    assert.equal(
      payoutLib.computeMaxWithdrawableVnd('9007199254740993001', '9007199254740993000'),
      '9007199254740993000'
    );
    assert.equal(payoutLib.canTeacherRequestPayout('99999', '100000'), false);
    assert.equal(payoutLib.canTeacherRequestPayout('100000', '100000'), true);
  });
});

// =========================================================================
// 2. Strict Payload & Query Hygiene + Error Code Mapping
// =========================================================================
test('2. Strict Zod .strict() Hygiene & STEP 10.2 Error Code Translation', async (t) => {
  const load = loader();
  const payoutLib = load('@/lib/teacher-payout');
  const commLib = load('@/lib/commission-earnings');
  const { AppApiError } = load('@/types/api');

  await t.test('strips empty optional fields and NEVER attaches teacherId to teacher payout calls', () => {
    const listQ = payoutLib.buildTeacherPayoutsListQuery({
      page: 1,
      limit: 10,
      status: '',
      from: '   ',
      to: undefined,
      teacherId: TEACHER_UUID,
      extra: 'forbidden',
    });
    assert.equal('teacherId' in listQ, false);
    assert.equal('extra' in listQ, false);
    assert.equal('status' in listQ, false);
    assert.equal('from' in listQ, false);
    assert.equal(listQ.page, 1);

    const createBody = payoutLib.buildCreateTeacherPayoutBody({
      amount: '200000',
      bankName: ' Vietcombank ',
      bankAccountNumber: ' 0123456789 ',
      bankAccountHolder: ' NGUYEN VAN A ',
      bankBranch: '   ',
      teacherNote: '',
      teacherId: TEACHER_UUID,
    });
    assert.equal('teacherId' in createBody, false);
    assert.equal('bankBranch' in createBody, false);
    assert.equal('teacherNote' in createBody, false);
    assert.equal(createBody.amount, '200000');
    assert.equal(createBody.bankName, 'Vietcombank');

    const markPaidBody = payoutLib.buildAdminMarkPayoutPaidBody({
      paymentReference: ' FT26326000888999 ',
      paymentProofUrl: '   ',
      adminNote: '',
    });
    assert.deepEqual(markPaidBody, { paymentReference: 'FT26326000888999' });
  });

  await t.test('translates all STEP 10.2 errorCodes (409 DUPLICATE_PAYMENT_REFERENCE, state transitions, 403)', () => {
    const codes = [
      'PAYOUT_AMOUNT_BELOW_MINIMUM',
      'PAYOUT_AMOUNT_EXCEEDS_MAXIMUM',
      'INSUFFICIENT_AVAILABLE_BALANCE',
      'PAYOUT_CANNOT_BE_CANCELED',
      'PAYOUT_CANNOT_BE_APPROVED',
      'PAYOUT_CANNOT_BE_REJECTED',
      'PAYOUT_CANNOT_BE_MARKED_PAID',
      'DUPLICATE_PAYMENT_REFERENCE',
      'TEACHER_PAYOUT_FORBIDDEN',
      'ADMIN_PAYOUT_FORBIDDEN',
    ];

    for (const code of codes) {
      const normalized = commLib.extractCommissionApiError(
        new AppApiError({
          statusCode: code.includes('FORBIDDEN') ? 403 : code.includes('CANNOT') || code.includes('DUPLICATE') ? 409 : 400,
          message: 'raw backend msg',
          raw: { errorCode: code },
        })
      );
      assert.equal(normalized.errorCode, code);
      assert.notEqual(normalized.message, 'raw backend msg', `Expected localized message for ${code}`);
    }
  });
});

// =========================================================================
// 3. All 11 Teacher & Admin Payout Service Endpoints
// =========================================================================
test('3. All 11 Teacher & Admin Payout API Client Calls (Bearer JWT, no-store, Strict Bodies)', async (t) => {
  const storage = new Map([['tmdemy_access_token', 'jwt-step103-token']]);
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
    return Response.json({ success: true, data: {} }, { status: 200 });
  });
  t.after(() => {
    global.window = originalWindow;
    global.localStorage = originalStorage;
  });

  const load = loader();
  const { teacherPayoutService } = load('@/services/teacher-payout.service');
  const { adminPayoutService } = load('@/services/admin-payout.service');

  // 5 Teacher Payout endpoints
  await teacherPayoutService.getTeacherPayoutSummary();
  await teacherPayoutService.getTeacherPayouts({
    page: 1,
    limit: 10,
    status: 'requested',
    teacherId: TEACHER_UUID,
  });
  await teacherPayoutService.createTeacherPayout({
    amount: '200000',
    bankName: 'Vietcombank',
    bankAccountNumber: '0123456789',
    bankAccountHolder: 'NGUYEN VAN A',
    bankBranch: '',
    teacherNote: 'Monthly',
    teacherId: TEACHER_UUID,
  });
  await teacherPayoutService.getTeacherPayoutById(PAYOUT_UUID);
  await teacherPayoutService.cancelTeacherPayout(PAYOUT_UUID);

  // 6 Admin Payout endpoints
  await adminPayoutService.getAdminPayoutSummary();
  await adminPayoutService.getAdminPayouts({
    page: 1,
    limit: 10,
    status: 'requested',
    code: 'PO-2026',
    teacherId: TEACHER_UUID,
  });
  await adminPayoutService.getAdminPayoutById(PAYOUT_UUID);
  await adminPayoutService.approveAdminPayout(PAYOUT_UUID, { adminNote: 'OK' });
  await adminPayoutService.rejectAdminPayout(PAYOUT_UUID, { rejectionReason: 'Invalid bank' });
  await adminPayoutService.markAdminPayoutPaid(PAYOUT_UUID, {
    paymentReference: 'FT26326000888999',
    paymentProofUrl: 'https://cdn.tmdemy.vn/payouts/ft.png',
  });

  assert.equal(calls.length, 11);

  for (const call of calls) {
    assert.equal(call.options.cache, 'no-store');
    assert.equal(call.options.headers.get('Authorization'), 'Bearer jwt-step103-token');
  }

  // First 5 calls are Teacher Payout routes -> NEVER include teacherId in URL or body
  for (let i = 0; i < 5; i++) {
    assert.ok(!calls[i].url.includes('teacherId'), `Teacher URL ${calls[i].url} must NEVER include teacherId`);
    if (calls[i].options.body) {
      assert.ok(!String(calls[i].options.body).includes('teacherId'), 'Teacher body must NEVER include teacherId');
    }
  }

  assert.ok(calls[0].url.endsWith('/api/teacher/payouts/summary'));
  assert.ok(calls[1].url.includes('/api/teacher/payouts?'));
  assert.equal(calls[2].options.method, 'POST');
  assert.ok(calls[2].url.endsWith('/api/teacher/payouts'));
  assert.deepEqual(JSON.parse(calls[2].options.body), {
    amount: '200000',
    bankName: 'Vietcombank',
    bankAccountNumber: '0123456789',
    bankAccountHolder: 'NGUYEN VAN A',
    teacherNote: 'Monthly',
  });
  assert.ok(calls[3].url.endsWith(`/api/teacher/payouts/${PAYOUT_UUID}`));
  assert.equal(calls[4].options.method, 'POST');
  assert.ok(calls[4].url.endsWith(`/api/teacher/payouts/${PAYOUT_UUID}/cancel`));
  assert.equal(calls[4].options.body, '{}');

  assert.ok(calls[5].url.endsWith('/api/admin/payouts/summary'));
  assert.ok(calls[6].url.includes('/api/admin/payouts?'));
  assert.ok(calls[6].url.includes('code=PO-2026'));
  assert.ok(calls[7].url.endsWith(`/api/admin/payouts/${PAYOUT_UUID}`));
  assert.ok(calls[8].url.endsWith(`/api/admin/payouts/${PAYOUT_UUID}/approve`));
  assert.ok(calls[9].url.endsWith(`/api/admin/payouts/${PAYOUT_UUID}/reject`));
  assert.ok(calls[10].url.endsWith(`/api/admin/payouts/${PAYOUT_UUID}/mark-paid`));
});

// =========================================================================
// 4. SSR Rendering — Teacher Withdrawal CTA & Admin Payouts Tab
// =========================================================================
test('4. SSR Rendering — Teacher Wallet Withdrawal CTA & Admin Payouts Tab', async (t) => {
  await t.test('TeacherWalletOverview enables withdrawal when available >= min and disables when below min', () => {
    const load = loader();
    const { TeacherWalletOverview } = load('@/components/teacher/earnings/teacher-wallet-overview');

    const baseOverview = {
      currency: 'VND',
      balanceAsOf: '2026-11-22T12:00:00.000Z',
      activePolicy: {
        version: 1,
        name: 'Standard 70/30',
        teacherRateBps: 7000,
        platformRateBps: 3000,
        holdingPeriodDays: 7,
      },
      currentBalances: {
        lifetimeRecognized: '500000',
        pendingBalance: '100000',
        availableBalance: '250000',
        reservedBalance: '100000',
        paidOutBalance: '50000',
      },
      counts: { totalEarnings: 2, pendingEarnings: 1, availableEarnings: 1 },
    };

    const enabledHtml = renderToStaticMarkup(
      React.createElement(TeacherWalletOverview, {
        data: baseOverview,
        payoutSummary: {
          currency: 'VND',
          balanceAsOf: '2026-11-22T12:00:00.000Z',
          availableBalance: '250000',
          reservedBalance: '100000',
          paidOutBalance: '50000',
          pendingBalance: '100000',
          minPayoutAmountVnd: '100000',
          maxPayoutAmountVnd: '9999999999',
          payoutCounts: { requested: 1, approved: 0, paid: 1, rejected: 0, canceled: 0, total: 2 },
        },
        loading: false,
        error: null,
        onRetry: () => {},
        onRequestWithdrawal: () => {},
      })
    );
    assert.ok(enabledHtml.includes('Yêu cầu rút tiền'));
    assert.ok(enabledHtml.includes('đủ điều kiện rút tối thiểu'));
    assert.ok(!enabledHtml.includes('disabled=""'));

    const disabledHtml = renderToStaticMarkup(
      React.createElement(TeacherWalletOverview, {
        data: {
          ...baseOverview,
          currentBalances: { ...baseOverview.currentBalances, availableBalance: '50000' },
        },
        payoutSummary: {
          currency: 'VND',
          balanceAsOf: '2026-11-22T12:00:00.000Z',
          availableBalance: '50000',
          reservedBalance: '0',
          paidOutBalance: '0',
          pendingBalance: '100000',
          minPayoutAmountVnd: '100000',
          maxPayoutAmountVnd: '9999999999',
          payoutCounts: { requested: 0, approved: 0, paid: 0, rejected: 0, canceled: 0, total: 0 },
        },
        loading: false,
        error: null,
        onRetry: () => {},
        onRequestWithdrawal: () => {},
      })
    );
    assert.ok(disabledHtml.includes('Cần tối thiểu'));
    assert.ok(disabledHtml.includes('disabled'));
  });

  await t.test('AdminCommissionsView mounts the "Quản lý Rút tiền" tab alongside Commission tabs', () => {
    const load = loader({
      'next/link': nextLinkMock,
      '@/components/admin/commissions/admin-earnings-explorer': {
        AdminEarningsExplorer: () => React.createElement('div', null, 'Explorer'),
      },
      '@/components/admin/commissions/admin-policy-panel': {
        AdminPolicyPanel: () => React.createElement('div', null, 'Policies'),
      },
      '@/components/admin/commissions/admin-activation-panel': {
        AdminActivationPanel: () => React.createElement('div', null, 'Activation'),
      },
      '@/components/admin/commissions/admin-reconciliation-panel': {
        AdminReconciliationPanel: () => React.createElement('div', null, 'Reconciliation'),
      },
      '@/components/admin/commissions/admin-payouts-panel': {
        AdminPayoutsPanel: () => React.createElement('div', null, 'Payouts'),
      },
      [path.join(root, 'src', 'components', 'admin', 'commissions', 'admin-telegram-linking-card')]: {
        AdminTelegramLinkingCard: () => React.createElement('div', null, 'AdminTelegramCard'),
      },
    });
    const { AdminCommissionsView } = load('@/components/admin/commissions/admin-commissions-view');
    const html = renderToStaticMarkup(React.createElement(AdminCommissionsView));
    assert.ok(html.includes('Quản lý Rút tiền'));
    assert.ok(html.includes('AdminTelegramCard'));
    assert.ok(html.includes('Tổng quan &amp; Thu nhập'));
    assert.ok(html.includes('Chính sách hoa hồng'));
    assert.ok(html.includes('Đối soát tài chính'));
  });
});

// =========================================================================
// 5. Admin Telegram Linking Service & Card SSR
// =========================================================================
test('5. Admin Telegram Linking Service (3 endpoints) & Card States', async (t) => {
  await t.test('adminTelegramService calls all 3 endpoints with Bearer JWT and cache: no-store', async () => {
    const storage = new Map([['tmdemy_access_token', 'jwt-admin-tg-token']]);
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
      return Response.json({ success: true, statusCode: 200, data: { isLinked: false, account: null } });
    });
    t.after(() => {
      global.window = originalWindow;
      global.localStorage = originalStorage;
    });

    const load = loader();
    const { adminTelegramService } = load('@/services/admin-telegram.service');

    await adminTelegramService.getAdminTelegramStatus();
    await adminTelegramService.createAdminTelegramLinkToken();
    await adminTelegramService.unlinkAdminTelegram();

    assert.equal(calls.length, 3);
    for (const call of calls) {
      assert.equal(call.options.cache, 'no-store');
      assert.equal(call.options.headers.get('Authorization'), 'Bearer jwt-admin-tg-token');
    }
    assert.equal(calls[0].options.method, 'GET');
    assert.ok(calls[0].url.endsWith('/api/admin/telegram/status'));
    assert.equal(calls[1].options.method, 'POST');
    assert.ok(calls[1].url.endsWith('/api/admin/telegram/link-token'));
    assert.equal(calls[2].options.method, 'DELETE');
    assert.ok(calls[2].url.endsWith('/api/admin/telegram/unlink'));
  });

  await t.test('AdminTelegramLinkingCard renders unlinked CTA and linked green badge cleanly', () => {
    const load = loader();
    const { AdminTelegramLinkingCard } = load(
      '@/components/admin/commissions/admin-telegram-linking-card'
    );

    const unlinkedHtml = renderToStaticMarkup(
      React.createElement(AdminTelegramLinkingCard, {
        initialStatus: { isLinked: false, account: null },
      })
    );
    assert.ok(unlinkedHtml.includes('Liên kết Telegram nhận thông báo'));
    assert.ok(unlinkedHtml.includes('Yêu cầu rút tiền mới'));

    const linkedHtml = renderToStaticMarkup(
      React.createElement(AdminTelegramLinkingCard, {
        initialStatus: {
          isLinked: true,
          account: {
            id: 'a1',
            userId: 'u1',
            telegramUserId: '987654321',
            telegramChatId: '987654321',
            telegramUsername: 'tmdemy_admin',
            telegramFirstName: 'Admin',
            linkedAt: '2026-11-22T12:00:00.000Z',
            updatedAt: '2026-11-22T12:00:00.000Z',
          },
        },
      })
    );
    assert.ok(linkedHtml.includes('✅ Đã liên kết Telegram (@tmdemy_admin / ID: 987654321)'));
    assert.ok(linkedHtml.includes('Hủy liên kết'));
  });
});
