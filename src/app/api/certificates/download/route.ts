import { NextRequest, NextResponse } from 'next/server';
import {
  buildSignedCloudinaryDownloadUrl,
  isValidCertificateCodeParam,
  resolveConfiguredCloudName,
  validateCertificateDownloadUrl,
} from '@/lib/certificate-download-security';

/**
 * TMDEMY — Secure Certificate PDF Proxy & Download Route (PORTFOLIO-01 / PRT-02)
 *
 * Security hardening:
 * - Zero hardcoded Cloudinary credentials (reads strictly from process.env).
 * - Strict Cloudinary URL allowlist (HTTPS, res.cloudinary.com, configured cloudName + /certificates/*.pdf).
 * - Optional `?code=<certCode>` lookup via backend `/api/public/certificates/:code/verify`
 *   so clients do not need to supply raw external URLs.
 * - Upstream fetches disable redirects (`redirect: 'error'`) to block redirect-based SSRF.
 */

const BACKEND_API_BASE = (process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3002').replace(/\/+$/, '');

async function resolveCertificateUrlByCode(
  code: string
): Promise<{ ok: true; url: string } | { ok: false; status: number; error: string }> {
  const verifyEndpoint = `${BACKEND_API_BASE}/api/public/certificates/${encodeURIComponent(code)}/verify`;

  try {
    const res = await fetch(verifyEndpoint, {
      method: 'GET',
      cache: 'no-store',
      headers: { Accept: 'application/json' },
    });

    if (res.status === 404) {
      return { ok: false, status: 404, error: 'Certificate not found for the supplied code' };
    }
    if (res.status === 429) {
      return { ok: false, status: 429, error: 'Too many certificate lookup requests. Please try again shortly.' };
    }
    if (!res.ok) {
      return { ok: false, status: 502, error: 'Failed to resolve certificate from verification service' };
    }

    const body = (await res.json()) as {
      success?: boolean;
      data?: { certificateUrl?: unknown };
    };
    const resolvedUrl = typeof body?.data?.certificateUrl === 'string' ? body.data.certificateUrl.trim() : '';

    if (!body?.success || !resolvedUrl) {
      return { ok: false, status: 404, error: 'Certificate PDF URL is not available' };
    }

    return { ok: true, url: resolvedUrl };
  } catch {
    return { ok: false, status: 502, error: 'Verification service is currently unreachable' };
  }
}

export async function GET(request: NextRequest) {
  const { searchParams } = new URL(request.url);
  const rawTargetUrl = searchParams.get('url')?.trim() || '';
  const rawCode = searchParams.get('code')?.trim() || '';
  const isInline = searchParams.get('inline') === 'true';

  if (!rawTargetUrl && !rawCode) {
    return NextResponse.json(
      { error: 'Missing certificate URL or certificate code' },
      { status: 400 }
    );
  }

  let candidateUrl = rawTargetUrl;

  // Optional `?code=<certCode>` lookup when no raw external URL is supplied
  if (!candidateUrl && rawCode) {
    if (!isValidCertificateCodeParam(rawCode)) {
      return NextResponse.json({ error: 'Invalid certificate code format' }, { status: 400 });
    }
    const lookup = await resolveCertificateUrlByCode(rawCode);
    if (!lookup.ok) {
      return NextResponse.json({ error: lookup.error }, { status: lookup.status });
    }
    candidateUrl = lookup.url;
  }

  const allowedCloudName = resolveConfiguredCloudName(process.env);
  const validation = validateCertificateDownloadUrl(candidateUrl, allowedCloudName);
  if (!validation.ok) {
    return NextResponse.json({ error: validation.error }, { status: validation.status });
  }

  const cleanCode = (rawCode || 'TMdemy').replace(/[^a-zA-Z0-9_-]/g, '_');
  const filename = `Certificate_${cleanCode}.pdf`;

  try {
    const apiKey = (process.env.CLOUDINARY_API_KEY || '').trim();
    const apiSecret = (process.env.CLOUDINARY_API_SECRET || '').trim();

    const fetchUrl =
      apiKey && apiSecret
        ? buildSignedCloudinaryDownloadUrl({
            cloudName: validation.cloudName,
            publicId: validation.publicId,
            apiKey,
            apiSecret,
          })
        : validation.normalizedUrl;

    const upstreamRes = await fetch(fetchUrl, {
      redirect: 'error',
      cache: 'no-store',
    });

    if (!upstreamRes.ok) {
      console.error(
        `Upstream certificate PDF fetch failed: status=${upstreamRes.status} publicId=${validation.publicId}`
      );
      return NextResponse.json(
        { error: 'Failed to retrieve certificate from storage server' },
        { status: upstreamRes.status === 404 ? 404 : 502 }
      );
    }

    const pdfBuffer = await upstreamRes.arrayBuffer();

    return new Response(pdfBuffer, {
      status: 200,
      headers: {
        'Content-Type': 'application/pdf',
        'Content-Disposition': `${isInline ? 'inline' : 'attachment'}; filename="${filename}"`,
        'Content-Length': pdfBuffer.byteLength.toString(),
        'X-Content-Type-Options': 'nosniff',
        'Cache-Control': 'private, max-age=3600',
      },
    });
  } catch {
    return NextResponse.json(
      { error: 'Internal server error while retrieving certificate PDF' },
      { status: 500 }
    );
  }
}
