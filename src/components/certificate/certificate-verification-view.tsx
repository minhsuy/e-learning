'use client';

import React, { useEffect, useState } from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Logo } from '@/components/common/logo';
import { certificateService } from '@/services/certificate.service';
import { ApiCertificatePublicVerification } from '@/types/certificate';
import { AppApiError } from '@/types/api';
import {
  downloadRichCertificatePdf,
  getCodeCertificatePdfUrl,
  printCertificateDocument,
} from '@/lib/certificate-url';
import {
  formatCertificateIssuedDate,
  getCanonicalCertificateVerifyPath,
  normalizeCertificateVerification,
} from '@/lib/certificate-verification';

export type CertificateVerificationViewState =
  | 'loading'
  | 'verified'
  | 'invalid'
  | 'revoked'
  | 'error';

export interface CertificateVerificationViewProps {
  code: string;
  initialData?: ApiCertificatePublicVerification | null;
  initialState?: CertificateVerificationViewState;
  initialError?: string | null;
}

const COURSE_LEVEL_LABELS: Record<string, string> = {
  BEGINNER: 'Cơ bản (Beginner)',
  INTERMEDIATE: 'Trung cấp (Intermediate)',
  ADVANCED: 'Nâng cao (Advanced)',
};

export const CertificateVerificationView: React.FC<CertificateVerificationViewProps> = ({
  code,
  initialData = null,
  initialState,
  initialError = null,
}) => {
  const normalizedInitial = initialData ? normalizeCertificateVerification(initialData) : null;

  const resolvedInitialState: CertificateVerificationViewState =
    initialState ??
    (normalizedInitial
      ? normalizedInitial.status === 'REVOKED'
        ? 'revoked'
        : normalizedInitial.isValid && normalizedInitial.status === 'VERIFIED'
        ? 'verified'
        : 'invalid'
      : code
      ? 'loading'
      : 'invalid');

  const [verificationData, setVerificationData] =
    useState<ApiCertificatePublicVerification | null>(normalizedInitial);
  const [viewState, setViewState] =
    useState<CertificateVerificationViewState>(resolvedInitialState);
  const [networkError, setNetworkError] = useState<string | null>(initialError);
  const [copiedLink, setCopiedLink] = useState(false);

  useEffect(() => {
    if (initialState || initialData || !code) return;

    let isMounted = true;
    const controller = new AbortController();

    async function verify() {
      try {
        const res = await certificateService.verifyCertificate(code, {
          signal: controller.signal,
        });

        if (!isMounted) return;

        if (res?.success && res.data) {
          const normalized = normalizeCertificateVerification(res.data);
          setVerificationData(normalized);
          if (normalized.status === 'REVOKED') {
            setViewState('revoked');
          } else if (normalized.isValid && normalized.status === 'VERIFIED') {
            setViewState('verified');
          } else {
            setViewState('invalid');
          }
        } else {
          setViewState('invalid');
        }
      } catch (err: unknown) {
        if (!isMounted) return;
        if (err instanceof Error && err.name === 'AbortError') return;

        if (err instanceof AppApiError && err.statusCode === 404) {
          setViewState('invalid');
        } else {
          const msg =
            err instanceof AppApiError
              ? err.message
              : 'Không thể kết nối đến máy chủ xác thực. Vui lòng kiểm tra lại kết nối mạng.';
          setNetworkError(msg);
          setViewState('error');
        }
      }
    }

    verify();

    return () => {
      isMounted = false;
      controller.abort();
    };
  }, [code, initialData, initialState]);

  const studentDisplayName =
    verificationData?.student.displayName ||
    verificationData?.student.username ||
    verificationData?.student.name ||
    'Học viên TMdemy';

  const instructorDisplayName =
    verificationData?.instructor?.displayName ||
    verificationData?.instructor?.username ||
    verificationData?.course?.author?.displayName ||
    verificationData?.course?.author?.name ||
    'Giảng viên TMdemy';

  const formattedIssuedDate = formatCertificateIssuedDate(
    verificationData?.issuedAt || verificationData?.issueDate
  );

  const courseImage = verificationData?.course.image || verificationData?.course.thumbnail || '';
  const techniques = verificationData?.course.techniques || [];
  const portfolioSlug = verificationData?.student.portfolioSlug || null;
  const canonicalVerifyPath = verificationData?.code
    ? getCanonicalCertificateVerifyPath(verificationData.code)
    : code
    ? getCanonicalCertificateVerifyPath(code)
    : '/verify';

  const handleCopyLink = async () => {
    if (typeof window === 'undefined') return;
    const shareUrl = `${window.location.origin}${canonicalVerifyPath}`;
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      // Fallback ignored if clipboard permission unavailable
    }
  };

  const handleDownload = () => {
    if (!verificationData) return;
    downloadRichCertificatePdf({
      certCode: verificationData.code,
      studentName: studentDisplayName,
      courseTitle: verificationData.course.title || 'Khóa học TMdemy',
      grade: verificationData.grade,
      issuedDate: formattedIssuedDate,
    });
  };

  const handlePrint = () => {
    if (!verificationData) return;
    printCertificateDocument({
      certCode: verificationData.code,
      studentName: studentDisplayName,
      courseTitle: verificationData.course.title || 'Khóa học TMdemy',
      grade: verificationData.grade,
      issuedDate: formattedIssuedDate,
    });
  };

  const courseLevelLabel = verificationData?.course.level
    ? COURSE_LEVEL_LABELS[verificationData.course.level.toUpperCase()] ||
      verificationData.course.level
    : null;

  return (
    <div className="min-h-screen bg-zinc-50 dark:bg-[#120e1a] text-zinc-900 dark:text-zinc-100 flex flex-col justify-between">
      {/* 1. TOP PUBLIC BRAND HEADER */}
      <header className="w-full border-b border-zinc-200 dark:border-[#2f2742] bg-white dark:bg-[#1a1528] sticky top-0 z-20 shadow-2xs">
        <div className="max-w-5xl mx-auto px-4 md:px-8 py-3.5 flex items-center justify-between">
          <Logo
            href="/"
            size="md"
            subtitle="Cổng Xác Thực Chứng Chỉ Số"
            textClassName="font-extrabold text-base tracking-tight leading-none text-zinc-900 dark:text-zinc-100"
            subtitleClassName="text-[10px] text-zinc-500 dark:text-zinc-400 font-semibold uppercase tracking-wider"
          />

          <div className="flex items-center gap-2">
            <Link
              href="/courses"
              className="px-3.5 py-1.5 rounded-xl border border-zinc-200 dark:border-[#2f2742] hover:bg-zinc-100 dark:hover:bg-[#282136] text-xs font-semibold text-zinc-700 dark:text-zinc-300 transition-colors"
            >
              Xem khóa học
            </Link>
            <Link
              href="/login"
              className="px-4 py-1.5 rounded-xl bg-primary hover:bg-[#8b5ad3] text-white text-xs font-bold transition-all shadow-xs"
            >
              Đăng nhập
            </Link>
          </div>
        </div>
      </header>

      {/* 2. MAIN VERIFICATION CONTENT */}
      <main className="flex-1 max-w-4xl w-full mx-auto px-4 md:px-8 py-10 flex flex-col items-center justify-center">
        {viewState === 'loading' ? (
          <div className="w-full max-w-2xl bg-white dark:bg-[#1a1528] rounded-3xl p-8 border border-zinc-200 dark:border-[#2f2742] shadow-xl animate-pulse space-y-6">
            <div className="flex items-center gap-4">
              <div className="w-16 h-16 rounded-2xl bg-zinc-200 dark:bg-zinc-800" />
              <div className="space-y-2 flex-1">
                <div className="h-6 bg-zinc-200 dark:bg-zinc-800 rounded w-1/2" />
                <div className="h-4 bg-zinc-200 dark:bg-zinc-800 rounded w-1/3" />
              </div>
            </div>
            <div className="space-y-3 pt-4 border-t border-zinc-100 dark:border-[#2f2742]">
              <div className="h-4 bg-zinc-200 dark:bg-zinc-800 rounded w-full" />
              <div className="h-4 bg-zinc-200 dark:bg-zinc-800 rounded w-4/5" />
              <div className="h-4 bg-zinc-200 dark:bg-zinc-800 rounded w-2/3" />
            </div>
            <div className="h-12 bg-zinc-200 dark:bg-zinc-800 rounded-2xl mt-6" />
          </div>
        ) : viewState === 'invalid' ? (
          <div className="w-full max-w-xl bg-white dark:bg-[#1a1528] rounded-3xl p-8 sm:p-10 border border-rose-200 dark:border-rose-900/60 shadow-xl text-center flex flex-col items-center gap-5 animate-in fade-in duration-300">
            <div className="w-20 h-20 rounded-full bg-rose-500/15 text-rose-600 dark:text-rose-400 flex items-center justify-center">
              <span className="material-symbols-outlined text-[44px]">cancel</span>
            </div>

            <div className="space-y-1.5">
              <span className="px-3 py-1 rounded-full bg-rose-500/10 text-rose-700 dark:text-rose-300 text-xs font-black uppercase tracking-wider border border-rose-500/20">
                Không tìm thấy / Không hợp lệ
              </span>
              <h1 className="text-xl sm:text-2xl font-extrabold text-zinc-900 dark:text-zinc-100 pt-2">
                Mã chứng chỉ không tồn tại hoặc không hợp lệ
              </h1>
              <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 max-w-md mx-auto pt-1 leading-relaxed">
                Hệ thống xác thực TMdemy không tìm thấy hồ sơ tốt nghiệp tương ứng với mã truy vấn:
              </p>
              <div className="pt-2">
                <code className="px-3 py-1.5 rounded-xl bg-zinc-100 dark:bg-zinc-800 font-mono text-sm font-bold text-rose-600 dark:text-rose-400 border border-zinc-200 dark:border-zinc-700">
                  {code || 'KHÔNG CÓ MÃ'}
                </code>
              </div>
            </div>

            <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-[#201930] border border-zinc-200 dark:border-[#2f2742] text-xs text-zinc-600 dark:text-zinc-400 text-left w-full space-y-1.5">
              <p className="font-bold text-zinc-900 dark:text-zinc-200 flex items-center gap-1.5">
                <span className="material-symbols-outlined text-amber-500 text-[18px]">
                  help
                </span>
                <span>Lưu ý khi tra cứu:</span>
              </p>
              <ul className="list-disc list-inside space-y-1 text-[11px] text-zinc-500 dark:text-zinc-400">
                <li>Kiểm tra lại từng ký tự trong đường link hoặc mã QR trên chứng chỉ gốc.</li>
                <li>Mã chứng chỉ TMdemy phân biệt chữ hoa, chữ thường và có dạng chuỗi ký tự chuẩn.</li>
                <li>Nếu nghi ngờ chứng chỉ giả mạo, vui lòng liên hệ ban kiểm định TMdemy.</li>
              </ul>
            </div>

            <div className="flex items-center gap-3 pt-2">
              <Link
                href="/courses"
                className="px-5 py-2.5 rounded-xl bg-primary hover:bg-[#8b5ad3] text-white text-xs font-bold transition-all shadow-xs"
              >
                Khám phá khóa học TMdemy
              </Link>
              <Link
                href="/"
                className="px-5 py-2.5 rounded-xl border border-zinc-200 dark:border-[#2f2742] hover:bg-zinc-100 dark:hover:bg-[#282136] text-xs font-semibold text-zinc-700 dark:text-zinc-300 transition-colors"
              >
                Về trang chủ
              </Link>
            </div>
          </div>
        ) : viewState === 'revoked' ? (
          <div className="w-full max-w-xl bg-white dark:bg-[#1a1528] rounded-3xl p-8 sm:p-10 border border-amber-300 dark:border-amber-800/70 shadow-xl text-center flex flex-col items-center gap-5 animate-in fade-in duration-300">
            <div className="w-20 h-20 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <span className="material-symbols-outlined text-[44px]">gpp_bad</span>
            </div>

            <div className="space-y-1.5">
              <span className="px-3 py-1 rounded-full bg-amber-500/15 text-amber-800 dark:text-amber-300 text-xs font-black uppercase tracking-wider border border-amber-500/30">
                Đã thu hồi
              </span>
              <h1 className="text-xl sm:text-2xl font-extrabold text-zinc-900 dark:text-zinc-100 pt-2">
                Chứng chỉ này đã bị thu hồi
              </h1>
              <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 max-w-md mx-auto pt-1 leading-relaxed">
                Chứng chỉ mang mã <code className="font-mono font-bold text-amber-700 dark:text-amber-300">{verificationData?.code || code}</code> không còn hiệu lực trên hệ thống kiểm định TMdemy.
              </p>
            </div>

            <Link
              href="/"
              className="px-5 py-2.5 rounded-xl border border-zinc-200 dark:border-[#2f2742] hover:bg-zinc-100 dark:hover:bg-[#282136] text-xs font-semibold text-zinc-700 dark:text-zinc-300 transition-colors"
            >
              Về trang chủ
            </Link>
          </div>
        ) : viewState === 'error' ? (
          <div className="w-full max-w-xl bg-white dark:bg-[#1a1528] rounded-3xl p-8 sm:p-10 border border-amber-200 dark:border-amber-900/60 shadow-xl text-center flex flex-col items-center gap-5 animate-in fade-in duration-300">
            <div className="w-20 h-20 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 flex items-center justify-center">
              <span className="material-symbols-outlined text-[44px]">cloud_off</span>
            </div>

            <div className="space-y-1.5">
              <span className="px-3 py-1 rounded-full bg-amber-500/10 text-amber-700 dark:text-amber-300 text-xs font-black uppercase tracking-wider border border-amber-500/20">
                LỖI KẾT NỐI MÁY CHỦ
              </span>
              <h1 className="text-xl sm:text-2xl font-extrabold text-zinc-900 dark:text-zinc-100 pt-2">
                Không thể tải dữ liệu xác thực lúc này
              </h1>
              <p className="text-xs sm:text-sm text-zinc-500 dark:text-zinc-400 max-w-md mx-auto pt-1 leading-relaxed">
                {networkError}
              </p>
            </div>

            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-5 py-2.5 rounded-xl bg-primary hover:bg-[#8b5ad3] text-white text-xs font-bold transition-all shadow-xs flex items-center gap-1.5 cursor-pointer"
            >
              <span className="material-symbols-outlined text-[18px]">refresh</span>
              <span>Thử lại</span>
            </button>
          </div>
        ) : verificationData ? (
          <div className="w-full max-w-2xl bg-white dark:bg-[#1a1528] rounded-3xl border border-zinc-200 dark:border-[#2f2742] shadow-2xl overflow-hidden animate-in fade-in duration-300">
            {/* Top Verified Banner */}
            <div className="p-6 sm:p-8 bg-gradient-to-r from-emerald-500/15 via-emerald-500/5 to-transparent border-b border-emerald-500/20 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div className="flex items-center gap-4">
                <div className="w-14 h-14 rounded-2xl bg-emerald-500 text-white flex items-center justify-center shadow-lg shadow-emerald-500/30 shrink-0">
                  <span className="material-symbols-outlined text-[32px]">verified</span>
                </div>
                <div>
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-500 text-white text-xs font-black tracking-wider shadow-xs">
                    <span className="material-symbols-outlined text-[15px]">check_circle</span>
                    <span>Chứng chỉ Hợp lệ — Verified by TMdemy</span>
                  </span>
                  <h1 className="text-xl sm:text-2xl font-black text-zinc-900 dark:text-zinc-100 tracking-tight mt-1.5">
                    Hồ Sơ Chứng Nhận Hoàn Thành
                  </h1>
                </div>
              </div>

              <div className="self-start sm:self-center text-left sm:text-right">
                <span className="text-[10px] text-zinc-500 dark:text-zinc-400 block font-semibold">
                  MÃ CHỨNG CHỈ CHÍNH THỨC
                </span>
                <code className="text-xs font-mono font-bold text-primary dark:text-[#a87ffb] break-all">
                  {verificationData.code}
                </code>
              </div>
            </div>

            {/* Information Grid */}
            <div className="p-6 sm:p-8 space-y-6">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
                {/* Student */}
                <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-[#201930] border border-zinc-200 dark:border-[#2f2742] space-y-2.5">
                  <span className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[16px] text-primary">person</span>
                    <span>Học viên tốt nghiệp</span>
                  </span>
                  <div className="flex items-center gap-3 pt-1">
                    {verificationData.student.avatar ? (
                      <div className="relative w-11 h-11 rounded-full overflow-hidden border border-zinc-200 dark:border-zinc-700 shrink-0">
                        <Image
                          src={verificationData.student.avatar}
                          alt={studentDisplayName}
                          fill
                          unoptimized
                          className="object-cover"
                        />
                      </div>
                    ) : (
                      <div className="w-11 h-11 rounded-full bg-primary/15 text-primary flex items-center justify-center font-bold text-base shrink-0">
                        {studentDisplayName.charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <h3 className="text-sm font-extrabold text-zinc-900 dark:text-zinc-100 truncate">
                        {studentDisplayName}
                      </h3>
                      <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-semibold">
                        Học viên chính thức TMdemy
                      </p>
                      {portfolioSlug && (
                        <Link
                          href={`/u/${encodeURIComponent(portfolioSlug)}`}
                          className="inline-flex items-center gap-1 mt-1 text-[11px] font-bold text-primary hover:underline"
                        >
                          <span className="material-symbols-outlined text-[14px]">badge</span>
                          <span>Xem hồ sơ công khai</span>
                        </Link>
                      )}
                    </div>
                  </div>
                </div>

                {/* Course Grade & Date */}
                <div className="p-4 rounded-2xl bg-zinc-50 dark:bg-[#201930] border border-zinc-200 dark:border-[#2f2742] space-y-2">
                  <span className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
                    <span className="material-symbols-outlined text-[16px] text-primary">school</span>
                    <span>Kết quả thẩm định</span>
                  </span>
                  <div className="flex items-center justify-between pt-1">
                    <div>
                      <span className="text-2xl font-black text-emerald-600 dark:text-emerald-400">
                        {verificationData.grade}
                      </span>
                      <span className="text-xs text-zinc-500 dark:text-zinc-400"> / 100 điểm</span>
                      <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Điểm tốt nghiệp</p>
                    </div>

                    <div className="text-right">
                      <span className="text-xs font-bold text-zinc-800 dark:text-zinc-200">
                        {formattedIssuedDate}
                      </span>
                      <p className="text-[11px] text-zinc-500 dark:text-zinc-400">Ngày cấp chứng chỉ</p>
                    </div>
                  </div>
                </div>
              </div>

              {/* Course Info Banner */}
              <div className="p-4 sm:p-5 rounded-2xl border border-zinc-200 dark:border-[#2f2742] bg-white dark:bg-[#1a1528] space-y-4">
                <div className="flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4">
                  <div className="flex items-start gap-3.5 min-w-0">
                    {courseImage && (
                      <div className="relative w-16 h-12 rounded-xl overflow-hidden border border-zinc-200 dark:border-zinc-700 shrink-0">
                        <Image
                          src={courseImage}
                          alt={verificationData.course.title}
                          fill
                          unoptimized
                          className="object-cover"
                        />
                      </div>
                    )}
                    <div className="space-y-1 min-w-0">
                      <div className="flex items-center gap-2 flex-wrap">
                        <span className="text-[10px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider">
                          Khóa học đào tạo
                        </span>
                        {verificationData.course.categoryName && (
                          <span className="px-2 py-0.5 rounded-md bg-purple-500/10 text-primary dark:text-[#c4a1ff] text-[10px] font-bold">
                            {verificationData.course.categoryName}
                          </span>
                        )}
                        {courseLevelLabel && (
                          <span className="px-2 py-0.5 rounded-md bg-zinc-100 dark:bg-zinc-800 text-zinc-600 dark:text-zinc-300 text-[10px] font-semibold">
                            {courseLevelLabel}
                          </span>
                        )}
                      </div>
                      <h2 className="text-base font-bold text-zinc-900 dark:text-zinc-100 leading-snug">
                        {verificationData.course.title}
                      </h2>
                      <p className="text-xs text-zinc-500 dark:text-zinc-400">
                        Đơn vị cấp: <strong className="text-zinc-700 dark:text-zinc-300">TMdemy</strong>
                        {' • '}
                        Giảng viên: <strong className="text-zinc-700 dark:text-zinc-300">{instructorDisplayName}</strong>
                      </p>
                    </div>
                  </div>

                  {verificationData.course.slug && (
                    <Link
                      href={`/courses/${verificationData.course.slug}`}
                      className="px-4 py-2 rounded-xl border border-zinc-200 dark:border-[#2f2742] hover:bg-zinc-50 dark:hover:bg-[#282136] text-xs font-semibold text-zinc-700 dark:text-zinc-200 transition-colors shrink-0"
                    >
                      Xem khóa học
                    </Link>
                  )}
                </div>

                {/* Techniques / Skills tags */}
                {techniques.length > 0 && (
                  <div className="pt-3 border-t border-zinc-100 dark:border-[#2f2742] space-y-2">
                    <span className="text-[11px] font-bold text-zinc-500 dark:text-zinc-400 uppercase tracking-wider block">
                      Kỹ năng & Công nghệ đạt chuẩn
                    </span>
                    <div className="flex flex-wrap gap-1.5">
                      {techniques.map((skill) => (
                        <span
                          key={skill}
                          className="px-2.5 py-1 rounded-lg bg-zinc-100 dark:bg-[#251e36] border border-zinc-200 dark:border-[#342a4a] text-zinc-700 dark:text-zinc-200 text-[11px] font-semibold"
                        >
                          {skill}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
              </div>

              {/* Public Actions */}
              <div className="pt-2 flex flex-col sm:flex-row flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={handleDownload}
                  className="w-full sm:flex-1 py-3 px-4 rounded-xl bg-primary hover:bg-[#8b5ad3] text-white text-xs font-bold transition-all shadow-md flex items-center justify-center gap-2 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">download</span>
                  <span>Tải tệp PDF về máy</span>
                </button>

                <button
                  type="button"
                  onClick={handleCopyLink}
                  className="w-full sm:w-auto py-3 px-4 rounded-xl border border-zinc-200 dark:border-[#2f2742] hover:bg-zinc-50 dark:hover:bg-[#282136] text-zinc-700 dark:text-zinc-200 text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">
                    {copiedLink ? 'check' : 'content_copy'}
                  </span>
                  <span>{copiedLink ? 'Đã sao chép link' : 'Sao chép link'}</span>
                </button>

                <button
                  type="button"
                  onClick={handlePrint}
                  className="w-full sm:w-auto py-3 px-4 rounded-xl border border-zinc-200 dark:border-[#2f2742] hover:bg-zinc-50 dark:hover:bg-[#282136] text-zinc-700 dark:text-zinc-200 text-xs font-semibold transition-colors flex items-center justify-center gap-1.5 cursor-pointer"
                >
                  <span className="material-symbols-outlined text-[18px]">print</span>
                  <span>In chứng chỉ</span>
                </button>

                {verificationData.code && (
                  <a
                    href={getCodeCertificatePdfUrl(verificationData.code, true)}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="w-full sm:w-auto py-3 px-4 rounded-xl border border-zinc-200 dark:border-[#2f2742] hover:bg-zinc-50 dark:hover:bg-[#282136] text-zinc-700 dark:text-zinc-200 text-xs font-semibold transition-colors flex items-center justify-center gap-1.5"
                  >
                    <span className="material-symbols-outlined text-[18px]">open_in_new</span>
                    <span>Xem bản gốc</span>
                  </a>
                )}
              </div>
            </div>

            {/* Zero-Leak Security Notice */}
            <div className="p-4 sm:p-5 bg-zinc-50 dark:bg-[#201930] border-t border-zinc-200 dark:border-[#2f2742] text-[11px] text-zinc-500 dark:text-zinc-400 flex items-start gap-2.5">
              <span className="material-symbols-outlined text-primary text-[18px] shrink-0 mt-0.5">
                security
              </span>
              <p className="leading-relaxed">
                <strong>Chuẩn an toàn Zero-Leak Security:</strong> Cổng xác thực công khai TMdemy chỉ hiển thị các dữ liệu chứng chỉ công khai (họ tên hiển thị, khóa học, kỹ năng, điểm tốt nghiệp và ngày cấp). Mọi thông tin định danh nội bộ, email, số điện thoại và dữ liệu tài chính đều được bảo vệ nghiêm ngặt.
              </p>
            </div>
          </div>
        ) : null}
      </main>

      {/* 3. FOOTER */}
      <footer className="w-full border-t border-zinc-200 dark:border-[#2f2742] bg-white dark:bg-[#1a1528] py-4 text-center text-xs text-zinc-500 dark:text-zinc-400">
        <div className="max-w-5xl mx-auto px-4 flex flex-col sm:flex-row items-center justify-between gap-2">
          <span>© 2026 TMdemy Inc. Cổng xác thực chứng chỉ tốt nghiệp trực tuyến.</span>
          <span>Bảo mật bằng mã QR chuẩn ISO/IEC 18004 & Mã xác thực 96-bit</span>
        </div>
      </footer>
    </div>
  );
};
