// PORTFOLIO-01 — Frontend Certificate Download SSRF Security & Verification Contract Tests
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

const nextImageMock = {
  __esModule: true,
  default: ({ src, alt, ...rest }) => {
    const clean = { ...rest };
    delete clean.fill;
    delete clean.unoptimized;
    return React.createElement('img', { src, alt, ...clean });
  },
};

const logoMock = {
  __esModule: true,
  Logo: ({ subtitle }) => React.createElement('div', { 'data-testid': 'logo' }, `TMdemy ${subtitle || ''}`),
};

// =========================================================================
// 1. SSRF Allowlist & Hardcoded Secret Elimination (PRT-02)
// =========================================================================
test('1. PRT-02 — Certificate Download SSRF Allowlist & Zero Hardcoded Secrets', async (t) => {
  const load = loader();
  const sec = load('@/lib/certificate-download-security');

  await t.test('download route source contains ZERO hardcoded Cloudinary keys or secrets', () => {
    const routePath = path.join(root, 'src', 'app', 'api', 'certificates', 'download', 'route.ts');
    const source = fs.readFileSync(routePath, 'utf8');
    assert.equal(source.includes('116242874491284'), false, 'Hardcoded CLOUDINARY_API_KEY must be removed');
    assert.equal(source.includes('mQhK02-LzSgJ5ct4Iv0Egw0FeSA'), false, 'Hardcoded CLOUDINARY_API_SECRET must be removed');
    assert.equal(source.includes('dxostp23y'), false, 'Hardcoded Cloudinary cloud name must be removed');
    assert.ok(source.includes('process.env.CLOUDINARY_API_KEY'), 'Must read CLOUDINARY_API_KEY from process.env');
    assert.ok(source.includes('process.env.CLOUDINARY_API_SECRET'), 'Must read CLOUDINARY_API_SECRET from process.env');
  });

  await t.test('accepts strictly valid HTTPS res.cloudinary.com certificate PDF URLs for configured cloud', () => {
    const valid1 = sec.validateCertificateDownloadUrl(
      'https://res.cloudinary.com/tmdemycloud/raw/upload/v1730000000/certificates/certificate_user1_course1.pdf',
      'tmdemycloud'
    );
    assert.equal(valid1.ok, true);
    assert.equal(valid1.publicId, 'certificates/certificate_user1_course1.pdf');

    const valid2 = sec.validateCertificateDownloadUrl(
      'https://res.cloudinary.com/tmdemycloud/raw/upload/certificates/certificate_abc-123.pdf',
      'tmdemycloud'
    );
    assert.equal(valid2.ok, true);
    assert.equal(valid2.publicId, 'certificates/certificate_abc-123.pdf');
  });

  await t.test('rejects non-Cloudinary hosts, private IPs, HTTP, wrong cloud, and path traversal with 400', () => {
    const maliciousCases = [
      // HTTP downgrade
      'http://res.cloudinary.com/tmdemycloud/raw/upload/certificates/cert.pdf',
      // Arbitrary external domain
      'https://evil.example.com/tmdemycloud/raw/upload/certificates/cert.pdf',
      // Subdomain spoof
      'https://res.cloudinary.com.evil.com/tmdemycloud/raw/upload/certificates/cert.pdf',
      // AWS metadata & loopback IPs
      'https://169.254.169.254/latest/meta-data/',
      'http://127.0.0.1:3002/api/admin/users',
      'https://localhost/tmdemycloud/raw/upload/certificates/cert.pdf',
      'https://[::1]/tmdemycloud/raw/upload/certificates/cert.pdf',
      // Different Cloudinary cloud name
      'https://res.cloudinary.com/attackercloud/raw/upload/certificates/cert.pdf',
      // Non-certificates bucket path
      'https://res.cloudinary.com/tmdemycloud/raw/upload/private/secrets.pdf',
      // Raw path traversal
      'https://res.cloudinary.com/tmdemycloud/raw/upload/certificates/../private/secrets.pdf',
      // Percent-encoded path traversal
      'https://res.cloudinary.com/tmdemycloud/raw/upload/certificates/%2e%2e/private/secrets.pdf',
      'https://res.cloudinary.com/tmdemycloud/raw/upload/certificates/..%2fprivate%2fsecrets.pdf',
      // Backslash & embedded authority / port
      'https://res.cloudinary.com/tmdemycloud/raw/upload/certificates\\..\\secrets.pdf',
      'https://user:pass@res.cloudinary.com/tmdemycloud/raw/upload/certificates/cert.pdf',
      'https://res.cloudinary.com:8443/tmdemycloud/raw/upload/certificates/cert.pdf',
      // Non-PDF file
      'https://res.cloudinary.com/tmdemycloud/raw/upload/certificates/payload.html',
    ];

    for (const url of maliciousCases) {
      const res = sec.validateCertificateDownloadUrl(url, 'tmdemycloud');
      assert.equal(res.ok, false, `Expected rejection for URL: ${url}`);
      assert.equal(res.status, 400, `Expected 400 for URL: ${url}, got ${res.status}`);
    }
  });

  await t.test('download route GET rejects SSRF URLs with 400 and supports ?code= lookup via backend verify API', async () => {
    const prevCloud = process.env.CLOUDINARY_CLOUD_NAME;
    const prevKey = process.env.CLOUDINARY_API_KEY;
    const prevSecret = process.env.CLOUDINARY_API_SECRET;
    const origFetch = globalThis.fetch;

    try {
      process.env.CLOUDINARY_CLOUD_NAME = 'tmdemycloud';
      delete process.env.CLOUDINARY_API_KEY;
      delete process.env.CLOUDINARY_API_SECRET;

      const fetchCalls = [];
      globalThis.fetch = async (url, init) => {
        fetchCalls.push({ url: String(url), init });
        if (String(url).includes('/api/public/certificates/TMDEMY-CERT-2026-AABBCCDD/verify')) {
          return new Response(
            JSON.stringify({
              success: true,
              data: {
                certificateUrl:
                  'https://res.cloudinary.com/tmdemycloud/raw/upload/v1/certificates/certificate_1_2.pdf',
              },
            }),
            { status: 200, headers: { 'Content-Type': 'application/json' } }
          );
        }
        return new Response(Buffer.from('%PDF-1.4\nfake-pdf'), {
          status: 200,
          headers: { 'Content-Type': 'application/pdf' },
        });
      };

      const nextServerMock = {
        NextResponse: {
          json: (body, init = {}) =>
            new Response(JSON.stringify(body), {
              status: init.status || 200,
              headers: { 'Content-Type': 'application/json' },
            }),
        },
      };

      const routeLoad = loader({ 'next/server': nextServerMock });
      const route = routeLoad('@/app/api/certificates/download/route');

      // 1) Malicious SSRF URL must return 400 with ZERO outbound fetch calls
      const ssrfRes = await route.GET({
        url: 'http://localhost:3000/api/certificates/download?url=http%3A%2F%2F169.254.169.254%2Flatest%2Fmeta-data%2F',
      });
      assert.equal(ssrfRes.status, 400);
      assert.equal(fetchCalls.length, 0, 'SSRF URL must be blocked BEFORE any outbound fetch');

      // 2) Code-only lookup resolves via /api/public/certificates/:code/verify and streams PDF
      const codeRes = await route.GET({
        url: 'http://localhost:3000/api/certificates/download?code=TMDEMY-CERT-2026-AABBCCDD&inline=true',
      });
      assert.equal(codeRes.status, 200);
      assert.equal(codeRes.headers.get('content-type'), 'application/pdf');
      assert.ok(codeRes.headers.get('content-disposition')?.includes('inline'));
      assert.equal(fetchCalls.length, 2);
      assert.ok(fetchCalls[0].url.includes('/api/public/certificates/TMDEMY-CERT-2026-AABBCCDD/verify'));
      assert.equal(fetchCalls[1].init?.redirect, 'error', 'Upstream fetch must disable redirects');
    } finally {
      if (prevCloud === undefined) delete process.env.CLOUDINARY_CLOUD_NAME;
      else process.env.CLOUDINARY_CLOUD_NAME = prevCloud;
      if (prevKey === undefined) delete process.env.CLOUDINARY_API_KEY;
      else process.env.CLOUDINARY_API_KEY = prevKey;
      if (prevSecret === undefined) delete process.env.CLOUDINARY_API_SECRET;
      else process.env.CLOUDINARY_API_SECRET = prevSecret;
      globalThis.fetch = origFetch;
    }
  });
});

// =========================================================================
// 2. Contract Normalization & Date Formatting (PRT-04)
// =========================================================================
test('2. PRT-04 — Verification Contract Normalization & Safe Date Formatting', async (t) => {
  const load = loader();
  const helpers = load('@/lib/certificate-verification');

  await t.test('normalizes canonical backend payload with issuedAt, student.displayName, instructor, and techniques', () => {
    const normalized = helpers.normalizeCertificateVerification({
      isValid: true,
      status: 'VERIFIED',
      code: 'TMDEMY-CERT-2026-A1B2C3D4E5F60718293A4B5C',
      grade: 98.5,
      issuedAt: '2026-10-21T14:00:07.757Z',
      certificateUrl: 'https://res.cloudinary.com/demo/raw/upload/certificates/cert.pdf',
      verifyUrl: 'http://localhost:3000/verify/TMDEMY-CERT-2026-A1B2C3D4E5F60718293A4B5C',
      student: {
        displayName: 'Thai Minh',
        username: 'Thai Minh',
        avatar: 'https://res.cloudinary.com/demo/image/upload/avatar.png',
        portfolioSlug: 'thai-minh',
      },
      course: {
        title: 'TypeScript Systems Architecture',
        slug: 'typescript-systems-architecture',
        image: 'https://res.cloudinary.com/demo/image/upload/course.png',
        level: 'ADVANCED',
        categoryName: 'Backend Engineering',
        techniques: ['TypeScript', 'PostgreSQL', 'Security'],
      },
      instructor: {
        displayName: 'Dr. Nguyen',
        username: 'Dr. Nguyen',
      },
    });

    assert.equal(normalized.status, 'VERIFIED');
    assert.equal(normalized.isValid, true);
    assert.equal(normalized.issuedAt, '2026-10-21T14:00:07.757Z');
    assert.equal(normalized.issueDate, '2026-10-21T14:00:07.757Z');
    assert.equal(normalized.student.displayName, 'Thai Minh');
    assert.equal(normalized.student.portfolioSlug, 'thai-minh');
    assert.equal(normalized.instructor.displayName, 'Dr. Nguyen');
    assert.deepEqual(normalized.course.techniques, ['TypeScript', 'PostgreSQL', 'Security']);

    const formatted = helpers.formatCertificateIssuedDate(normalized.issuedAt);
    assert.equal(formatted.includes('Invalid Date'), false);
    assert.ok(formatted.includes('2026'), `Expected 2026 in formatted date, got ${formatted}`);
  });

  await t.test('falls back cleanly on legacy payloads and never returns "Invalid Date"', () => {
    const legacy = helpers.normalizeCertificateVerification({
      code: 'TMDEMY-CERT-2026-F865686A',
      grade: 100,
      issueDate: '2026-03-01T11:00:00.000Z',
      student: { username: 'Legacy Learner' },
      course: { title: 'Legacy Course', slug: 'legacy-course', thumbnail: 'https://img/a.png', author: { name: 'Legacy Teacher' } },
    });

    assert.equal(legacy.student.displayName, 'Legacy Learner');
    assert.equal(legacy.instructor.displayName, 'Legacy Teacher');
    assert.equal(legacy.issuedAt, '2026-03-01T11:00:00.000Z');
    assert.equal(legacy.student.portfolioSlug, null);

    assert.equal(helpers.formatCertificateIssuedDate(undefined), 'Chưa cập nhật');
    assert.equal(helpers.formatCertificateIssuedDate('not-a-date'), 'Chưa cập nhật');
    assert.equal(helpers.formatCertificateIssuedDate(''), 'Chưa cập nhật');
  });

  await t.test('certificateService.verifyCertificate calls /api/public/certificates/:code/verify with skipAuth: true', async () => {
    const calls = [];
    const apiClientMock = {
      apiClient: {
        get: async (endpoint, options) => {
          calls.push({ endpoint, options });
          return {
            success: true,
            message: 'Certificate verified successfully',
            data: {
              isValid: true,
              status: 'VERIFIED',
              code: 'TMDEMY-CERT-2026-F865686A',
              grade: 92,
              issuedAt: '2026-10-21T14:00:07.757Z',
              certificateUrl: 'https://res.cloudinary.com/demo/raw/upload/certificates/a.pdf',
              student: { displayName: 'Minh', username: 'Minh', portfolioSlug: null },
              course: { title: 'Course X', slug: 'course-x', image: '', techniques: ['Node.js'] },
              instructor: { displayName: 'Teacher A', username: 'Teacher A' },
            },
          };
        },
      },
    };
    const svcLoad = loader({ '@/lib/api/client': apiClientMock });
    const { certificateService } = svcLoad('@/services/certificate.service');

    const res = await certificateService.verifyCertificate('TMDEMY-CERT-2026-F865686A');
    assert.equal(calls.length, 1);
    assert.equal(calls[0].endpoint, '/api/public/certificates/TMDEMY-CERT-2026-F865686A/verify');
    assert.equal(calls[0].options?.skipAuth, true);
    assert.equal(res.data.student.displayName, 'Minh');
    assert.equal(res.data.status, 'VERIFIED');
  });
});

// =========================================================================
// 3. <CertificateVerificationView /> Rendering & Canonical Routes (PRT-11)
// =========================================================================
test('3. PRT-11 — CertificateVerificationView Rendering (VERIFIED, INVALID, REVOKED) & Canonical Routes', async (t) => {
  const load = loader({
    'next/link': nextLinkMock,
    'next/image': nextImageMock,
    '@/components/common/logo': logoMock,
  });
  const { CertificateVerificationView } = load('@/components/certificate/certificate-verification-view');

  await t.test('renders VERIFIED state with all metadata, skills, valid date, and conditional /u/ portfolio link', () => {
    const htmlWithPortfolio = renderToStaticMarkup(
      React.createElement(CertificateVerificationView, {
        code: 'TMDEMY-CERT-2026-A1B2C3D4E5F60718293A4B5C',
        initialState: 'verified',
        initialData: {
          isValid: true,
          status: 'VERIFIED',
          code: 'TMDEMY-CERT-2026-A1B2C3D4E5F60718293A4B5C',
          grade: 96,
          issuedAt: '2026-10-21T14:00:07.757Z',
          issueDate: '2026-10-21T14:00:07.757Z',
          certificateUrl: 'https://res.cloudinary.com/demo/raw/upload/certificates/cert.pdf',
          student: {
            displayName: 'Thai Minh',
            username: 'Thai Minh',
            avatar: '',
            portfolioSlug: 'thai-minh',
          },
          course: {
            title: 'Next.js Production Mastery',
            slug: 'nextjs-production-mastery',
            image: '',
            level: 'ADVANCED',
            categoryName: 'Frontend',
            techniques: ['Next.js', 'React 19', 'TypeScript'],
          },
          instructor: {
            displayName: 'Coach Lan',
            username: 'Coach Lan',
          },
        },
      })
    );

    assert.ok(htmlWithPortfolio.includes('Chứng chỉ Hợp lệ — Verified by TMdemy'));
    assert.ok(htmlWithPortfolio.includes('Thai Minh'));
    assert.ok(htmlWithPortfolio.includes('Next.js Production Mastery'));
    assert.ok(htmlWithPortfolio.includes('Coach Lan'));
    assert.ok(htmlWithPortfolio.includes('TMdemy'));
    assert.ok(htmlWithPortfolio.includes('96'));
    assert.ok(htmlWithPortfolio.includes('2026'));
    assert.equal(htmlWithPortfolio.includes('Invalid Date'), false);
    assert.ok(htmlWithPortfolio.includes('Next.js'));
    assert.ok(htmlWithPortfolio.includes('React 19'));
    assert.ok(htmlWithPortfolio.includes('href="/u/thai-minh"'), 'Must render /u/:slug link when portfolioSlug is present');

    // When portfolioSlug is null, /u/ link must NOT be rendered
    const htmlWithoutPortfolio = renderToStaticMarkup(
      React.createElement(CertificateVerificationView, {
        code: 'TMDEMY-CERT-2026-F865686A',
        initialState: 'verified',
        initialData: {
          isValid: true,
          status: 'VERIFIED',
          code: 'TMDEMY-CERT-2026-F865686A',
          grade: 90,
          issuedAt: '2026-10-21T14:00:07.757Z',
          certificateUrl: '',
          student: { displayName: 'Nguyen Van B', username: 'Nguyen Van B', portfolioSlug: null },
          course: { title: 'SQL Mastery', slug: 'sql-mastery', techniques: [] },
          instructor: { displayName: 'Coach Minh', username: 'Coach Minh' },
        },
      })
    );
    assert.equal(htmlWithoutPortfolio.includes('href="/u/'), false, 'Must NOT render /u/ link when portfolioSlug is null');
  });

  await t.test('renders INVALID and REVOKED states cleanly', () => {
    const invalidHtml = renderToStaticMarkup(
      React.createElement(CertificateVerificationView, {
        code: 'TMDEMY-CERT-INVALID-9999',
        initialState: 'invalid',
      })
    );
    assert.ok(invalidHtml.includes('Không tìm thấy / Không hợp lệ'));
    assert.ok(invalidHtml.includes('TMDEMY-CERT-INVALID-9999'));

    const revokedHtml = renderToStaticMarkup(
      React.createElement(CertificateVerificationView, {
        code: 'TMDEMY-CERT-REVOKED-1111',
        initialState: 'revoked',
      })
    );
    assert.ok(revokedHtml.includes('Đã thu hồi'));
    assert.ok(revokedHtml.includes('TMDEMY-CERT-REVOKED-1111'));
  });

  await t.test('canonical /verify/[code] and legacy /certificates/verify/[code] are public and cards share /verify/', () => {
    const canonicalPage = fs.readFileSync(path.join(root, 'src', 'app', 'verify', '[code]', 'page.tsx'), 'utf8');
    const legacyPage = fs.readFileSync(
      path.join(root, 'src', 'app', 'certificates', 'verify', '[code]', 'page.tsx'),
      'utf8'
    );
    const cardSource = fs.readFileSync(
      path.join(root, 'src', 'components', 'certificate', 'certificate-card.tsx'),
      'utf8'
    );
    const modalSource = fs.readFileSync(
      path.join(root, 'src', 'components', 'certificate', 'certificate-viewer-modal.tsx'),
      'utf8'
    );

    assert.equal(
      /<\s*RouteGuard\b|import\s+.*RouteGuard/.test(canonicalPage),
      false,
      '/verify/[code] must be strictly public without RouteGuard'
    );
    assert.ok(canonicalPage.includes('CertificateVerificationView'));
    assert.equal(
      /<\s*RouteGuard\b|import\s+.*RouteGuard/.test(legacyPage),
      false,
      '/certificates/verify/[code] must be strictly public without RouteGuard'
    );
    assert.ok(legacyPage.includes('CertificateVerificationView'));
    assert.equal(cardSource.includes('/certificates/verify/'), false, 'certificate-card must share /verify/ canonical URL');
    assert.equal(modalSource.includes('/certificates/verify/'), false, 'certificate-viewer-modal must share /verify/ canonical URL');
  });
});
