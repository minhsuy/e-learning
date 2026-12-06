import crypto from 'crypto';

/**
 * TMDEMY — Certificate Download SSRF Allowlist & Signed Cloudinary Helper (PORTFOLIO-01 / PRT-02)
 *
 * Security invariants:
 * - ZERO hardcoded Cloudinary API keys or secrets (strictly read from process.env).
 * - Strict URL allowlist: HTTPS only, hostname MUST be `res.cloudinary.com`,
 *   pathname MUST stay inside `/${cloudName}/.../certificates/<file>.pdf`.
 * - Rejects private IPs, arbitrary domains, embedded credentials, non-standard ports,
 *   and any raw or percent-encoded path traversal sequences with 400 Bad Request.
 */

export interface ValidatedCloudinaryCertificateUrl {
  ok: true;
  normalizedUrl: string;
  cloudName: string;
  publicId: string;
}

export interface RejectedCertificateDownloadUrl {
  ok: false;
  status: 400 | 500;
  error: string;
}

export type CertificateUrlValidationResult =
  | ValidatedCloudinaryCertificateUrl
  | RejectedCertificateDownloadUrl;

function escapeRegex(value: string): string {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

export function resolveConfiguredCloudName(env: NodeJS.ProcessEnv = process.env): string {
  const direct = (env.CLOUDINARY_CLOUD_NAME || env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME || '').trim();
  if (direct) return direct;

  const cloudinaryUrl = (env.CLOUDINARY_URL || '').trim();
  if (cloudinaryUrl) {
    const match = cloudinaryUrl.match(/@([a-zA-Z0-9_-]+)/);
    if (match?.[1]) return match[1];
  }

  return '';
}

export function isValidCertificateCodeParam(code: string): boolean {
  const trimmed = code.trim();
  return /^[a-zA-Z0-9_-]{3,100}$/.test(trimmed);
}

export function validateCertificateDownloadUrl(
  rawUrl: string,
  allowedCloudName: string
): CertificateUrlValidationResult {
  if (!rawUrl || typeof rawUrl !== 'string') {
    return { ok: false, status: 400, error: 'Missing certificate URL' };
  }

  const trimmedCloud = (allowedCloudName || '').trim();
  if (!trimmedCloud || !/^[a-zA-Z0-9_-]+$/.test(trimmedCloud)) {
    return {
      ok: false,
      status: 500,
      error: 'Certificate storage cloud name is not configured',
    };
  }

  const trimmedUrl = rawUrl.trim();

  // Reject raw or encoded path traversal, backslashes, or null bytes before URL parsing
  if (
    /(?:^|[\\/])\.\.(?:[\\/]|$)/.test(trimmedUrl) ||
    /%2e/i.test(trimmedUrl) ||
    /%2f/i.test(trimmedUrl) ||
    /%5c/i.test(trimmedUrl) ||
    /%00/i.test(trimmedUrl) ||
    trimmedUrl.includes('\\') ||
    trimmedUrl.includes('\0')
  ) {
    return { ok: false, status: 400, error: 'Invalid certificate URL path' };
  }

  let parsed: URL;
  try {
    parsed = new URL(trimmedUrl);
  } catch {
    return { ok: false, status: 400, error: 'Malformed certificate URL' };
  }

  if (parsed.protocol !== 'https:') {
    return { ok: false, status: 400, error: 'Certificate URL must use HTTPS' };
  }

  if (parsed.username || parsed.password || parsed.port) {
    return { ok: false, status: 400, error: 'Certificate URL contains disallowed authority components' };
  }

  if (parsed.hostname.toLowerCase() !== 'res.cloudinary.com') {
    return { ok: false, status: 400, error: 'Certificate URL host is not allowlisted' };
  }

  let decodedPathname: string;
  try {
    decodedPathname = decodeURIComponent(parsed.pathname);
  } catch {
    return { ok: false, status: 400, error: 'Malformed percent-encoding in certificate URL' };
  }

  if (
    decodedPathname.includes('..') ||
    decodedPathname.includes('\\') ||
    decodedPathname.includes('\0') ||
    decodedPathname.includes('//')
  ) {
    return { ok: false, status: 400, error: 'Path traversal is not permitted in certificate URL' };
  }

  const cloudPrefix = `/${trimmedCloud}/`;
  if (!decodedPathname.startsWith(cloudPrefix) || !decodedPathname.includes('/certificates/')) {
    return {
      ok: false,
      status: 400,
      error: 'Certificate URL must belong to the configured TMdemy certificates bucket',
    };
  }

  // Strictly validate Cloudinary upload path layout for certificate PDFs
  const pathPattern = new RegExp(
    `^/${escapeRegex(trimmedCloud)}/(?:raw|image)/upload/(?:(?:fl_[a-zA-Z0-9_:-]+|v\\d+)/)*(certificates/[a-zA-Z0-9._-]+\\.pdf)$`,
    'i'
  );
  const match = decodedPathname.match(pathPattern);
  if (!match?.[1]) {
    return {
      ok: false,
      status: 400,
      error: 'Certificate URL does not match allowed Cloudinary certificate PDF path',
    };
  }

  const publicId = match[1];
  const normalizedUrl = `https://res.cloudinary.com${parsed.pathname}`;

  return {
    ok: true,
    normalizedUrl,
    cloudName: trimmedCloud,
    publicId,
  };
}

export function buildSignedCloudinaryDownloadUrl(params: {
  cloudName: string;
  publicId: string;
  apiKey: string;
  apiSecret: string;
  timestamp?: number;
}): string {
  const { cloudName, publicId, apiKey, apiSecret } = params;
  const timestamp = params.timestamp ?? Math.floor(Date.now() / 1000);
  const stringToSign = `public_id=${publicId}&timestamp=${timestamp}&type=upload${apiSecret}`;
  const signature = crypto.createHash('sha1').update(stringToSign).digest('hex');

  return `https://api.cloudinary.com/v1_1/${encodeURIComponent(
    cloudName
  )}/raw/download?api_key=${encodeURIComponent(apiKey)}&public_id=${encodeURIComponent(
    publicId
  )}&signature=${signature}&timestamp=${timestamp}&type=upload`;
}
