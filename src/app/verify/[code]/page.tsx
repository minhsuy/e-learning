'use client';

import React, { use } from 'react';
import { CertificateVerificationView } from '@/components/certificate/certificate-verification-view';

interface CanonicalVerifyPageProps {
  params: Promise<{
    code: string;
  }>;
}

/**
 * Canonical Public Certificate Verification Route (`/verify/[code]`)
 * Strictly public — accessible to unauthenticated recruiters and QR scanners without auth guard.
 */
export default function PublicVerifyCertificatePage({ params }: CanonicalVerifyPageProps) {
  const resolvedParams = use(params);
  const code = resolvedParams.code ? decodeURIComponent(resolvedParams.code).trim() : '';

  return <CertificateVerificationView key={code} code={code} />;
}
