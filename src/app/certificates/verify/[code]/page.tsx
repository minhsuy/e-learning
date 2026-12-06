'use client';

import React, { use } from 'react';
import { CertificateVerificationView } from '@/components/certificate/certificate-verification-view';

interface LegacyVerifyPageProps {
  params: Promise<{
    code: string;
  }>;
}

/**
 * Legacy Public Certificate Verification Route (`/certificates/verify/[code]`)
 * Renders <CertificateVerificationView /> directly without redirects so all previously
 * issued PDF QR links continue working seamlessly.
 */
export default function CertificateVerifyPage({ params }: LegacyVerifyPageProps) {
  const resolvedParams = use(params);
  const code = resolvedParams.code ? decodeURIComponent(resolvedParams.code).trim() : '';

  return <CertificateVerificationView key={code} code={code} />;
}
