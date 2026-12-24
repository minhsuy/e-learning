// Messages Page Unauthenticated Guest Prompt & Auth Gate Tests
// Verifies /messages shows a clean "Hãy đăng nhập để xem tin nhắn của bạn" UI for guests,
// preserves ?conversationId=... in the /login?redirect=... link, blocks unauthenticated chat hooks/API calls,
// and keeps useSoundSetting SSR-safe without hydration mismatch.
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

test('1. /messages unauthenticated guest renders login prompt UI with /login?redirect=%2Fmessages and zero API/hook calls', () => {
  let conversationsFetched = 0;

  const load = loader({
    'next/link': {
      __esModule: true,
      default: ({ href, children, ...rest }) =>
        React.createElement('a', { href, ...rest }, children),
    },
    'next/navigation': {
      useRouter: () => ({ replace: () => {}, push: () => {} }),
      useSearchParams: () => new URLSearchParams(),
    },
    '@/components/layout/app-shell': {
      AppShell: ({ children }) => React.createElement('div', { 'data-testid': 'app-shell' }, children),
    },
    '@/hooks/use-auth': {
      useAuth: () => ({
        user: null,
        status: 'unauthenticated',
        isLoading: false,
        isAuthenticated: false,
        isLocked: false,
      }),
    },
    '@/hooks/use-socket': {
      useSocket: () => ({ socket: null, isConnected: false }),
    },
    '@/hooks/use-realtime-messages': {
      useRealtimeMessages: () => {
        throw new Error('useRealtimeMessages must NOT run when unauthenticated');
      },
    },
    '@/services/conversation.service': {
      conversationService: {
        getConversations: async () => {
          conversationsFetched += 1;
          return { success: true, data: [] };
        },
      },
    },
  });

  const { default: MessagesPage } = load('@/app/messages/page');
  const html = renderToStaticMarkup(React.createElement(MessagesPage));

  assert.equal(conversationsFetched, 0);
  assert.ok(html.includes('Hãy đăng nhập để xem tin nhắn của bạn'));
  assert.ok(html.includes('Đăng nhập ngay'));
  assert.ok(html.includes('/login?redirect=%2Fmessages'));
  assert.ok(html.includes('/register'));
  assert.ok(!html.includes('Tìm kiếm hội thoại'));
});

test('2. /messages unauthenticated guest preserves ?conversationId=... in login redirect link', () => {
  const load = loader({
    'next/link': {
      __esModule: true,
      default: ({ href, children, ...rest }) =>
        React.createElement('a', { href, ...rest }, children),
    },
    'next/navigation': {
      useRouter: () => ({ replace: () => {}, push: () => {} }),
      useSearchParams: () => new URLSearchParams('conversationId=conv-42'),
    },
    '@/components/layout/app-shell': {
      AppShell: ({ children }) => React.createElement('div', null, children),
    },
    '@/hooks/use-auth': {
      useAuth: () => ({
        user: null,
        status: 'unauthenticated',
        isLoading: false,
        isAuthenticated: false,
        isLocked: false,
      }),
    },
    '@/hooks/use-socket': {
      useSocket: () => ({ socket: null, isConnected: false }),
    },
    '@/hooks/use-realtime-messages': {
      useRealtimeMessages: () => {
        throw new Error('useRealtimeMessages must NOT run when unauthenticated');
      },
    },
  });

  const { default: MessagesPage } = load('@/app/messages/page');
  const html = renderToStaticMarkup(React.createElement(MessagesPage));

  assert.ok(html.includes('/login?redirect=%2Fmessages%3FconversationId%3Dconv-42'));
});

test('3. /messages loading auth state renders spinner without flashing chat UI', () => {
  const load = loader({
    'next/link': {
      __esModule: true,
      default: ({ href, children, ...rest }) =>
        React.createElement('a', { href, ...rest }, children),
    },
    'next/navigation': {
      useRouter: () => ({ replace: () => {}, push: () => {} }),
      useSearchParams: () => new URLSearchParams(),
    },
    '@/components/layout/app-shell': {
      AppShell: ({ children }) => React.createElement('div', null, children),
    },
    '@/hooks/use-auth': {
      useAuth: () => ({
        user: null,
        status: 'loading',
        isLoading: true,
        isAuthenticated: false,
        isLocked: false,
      }),
    },
    '@/hooks/use-socket': {
      useSocket: () => ({ socket: null, isConnected: false }),
    },
    '@/hooks/use-realtime-messages': {
      useRealtimeMessages: () => {
        throw new Error('useRealtimeMessages must NOT run while auth is loading');
      },
    },
  });

  const { default: MessagesPage } = load('@/app/messages/page');
  const html = renderToStaticMarkup(React.createElement(MessagesPage));

  assert.ok(html.includes('Đang kiểm tra trạng thái đăng nhập...'));
  assert.ok(!html.includes('Tìm kiếm hội thoại'));
});

test('4. /messages authenticated user renders chat workspace with SSR-safe useSoundSetting', () => {
  const load = loader({
    'next/link': {
      __esModule: true,
      default: ({ href, children, ...rest }) =>
        React.createElement('a', { href, ...rest }, children),
    },
    'next/navigation': {
      useRouter: () => ({ replace: () => {}, push: () => {} }),
      useSearchParams: () => new URLSearchParams(),
    },
    '@/components/layout/app-shell': {
      AppShell: ({ children }) => React.createElement('div', null, children),
    },
    '@/hooks/use-auth': {
      useAuth: () => ({
        user: { id: 'user-1', username: 'student1', role: 'user', status: 'ACTIVE' },
        status: 'authenticated',
        isLoading: false,
        isAuthenticated: true,
        isLocked: false,
      }),
    },
    '@/hooks/use-socket': {
      useSocket: () => ({ socket: null, isConnected: false }),
    },
    '@/hooks/use-realtime-messages': {
      useRealtimeMessages: () => ({
        messages: [],
        isLoadingMessages: false,
        error: null,
        isOtherTyping: false,
        isConnected: false,
        sendMessage: () => {},
        editMessage: () => {},
        deleteMessage: () => {},
        sendTyping: () => {},
        sendStopTyping: () => {},
        reloadMessages: () => {},
      }),
    },
  });

  const { default: MessagesPage } = load('@/app/messages/page');
  const html = renderToStaticMarkup(React.createElement(MessagesPage));

  assert.ok(html.includes('Tin nhắn'));
  assert.ok(html.includes('Chọn cuộc trò chuyện để bắt đầu'));
  assert.ok(html.includes('volume_up'));
});

test('5. /profile unauthenticated guest renders login prompt UI with /login?redirect=%2Fprofile and zero API calls', () => {
  let apiCalls = 0;

  const load = loader({
    'next/link': {
      __esModule: true,
      default: ({ href, children, ...rest }) =>
        React.createElement('a', { href, ...rest }, children),
    },
    '@/components/layout/app-shell': {
      AppShell: ({ children }) => React.createElement('div', null, children),
    },
    '@/hooks/use-auth': {
      useAuth: () => ({
        user: null,
        status: 'unauthenticated',
        isLoading: false,
        isAuthenticated: false,
        isLocked: false,
        refreshUser: async () => null,
      }),
    },
    '@/services/user.service': {
      userService: {
        getMe: async () => {
          apiCalls += 1;
          return null;
        },
      },
    },
    '@/services/enrollment.service': {
      enrollmentService: {
        getMyEnrollments: async () => {
          apiCalls += 1;
          return { success: true, data: [] };
        },
      },
    },
    '@/components/profile/edit-profile-modal': {
      EditProfileModal: () => null,
    },
    '@/components/profile/account-security-card': {
      AccountSecurityCard: () => null,
    },
    '@/components/gamification/streak-calendar-card': {
      ProfileStreakCalendarSection: () => {
        throw new Error('ProfileStreakCalendarSection must NOT mount when unauthenticated');
      },
    },
  });

  const { default: ProfilePage } = load('@/app/profile/page');
  const html = renderToStaticMarkup(React.createElement(ProfilePage));

  assert.equal(apiCalls, 0);
  assert.ok(html.includes('Hãy đăng nhập để xem hồ sơ cá nhân của bạn'));
  assert.ok(html.includes('Đăng nhập ngay'));
  assert.ok(html.includes('/login?redirect=%2Fprofile'));
  assert.ok(html.includes('/register'));
});

test('6. /profile loading auth state renders spinner without mounting ProfileContent', () => {
  const load = loader({
    'next/link': {
      __esModule: true,
      default: ({ href, children, ...rest }) =>
        React.createElement('a', { href, ...rest }, children),
    },
    '@/components/layout/app-shell': {
      AppShell: ({ children }) => React.createElement('div', null, children),
    },
    '@/hooks/use-auth': {
      useAuth: () => ({
        user: null,
        status: 'loading',
        isLoading: true,
        isAuthenticated: false,
        isLocked: false,
        refreshUser: async () => null,
      }),
    },
    '@/components/profile/edit-profile-modal': {
      EditProfileModal: () => null,
    },
    '@/components/profile/account-security-card': {
      AccountSecurityCard: () => null,
    },
    '@/components/gamification/streak-calendar-card': {
      ProfileStreakCalendarSection: () => {
        throw new Error('ProfileStreakCalendarSection must NOT mount while auth is loading');
      },
    },
  });

  const { default: ProfilePage } = load('@/app/profile/page');
  const html = renderToStaticMarkup(React.createElement(ProfilePage));

  assert.ok(html.includes('Đang kiểm tra trạng thái đăng nhập...'));
});
