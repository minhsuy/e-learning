'use client';

import React, { useState } from 'react';
import Link from 'next/link';
import { PublicTeacherItem } from '@/services/user.service';

interface HomeTeachersSectionProps {
  teachers: PublicTeacherItem[];
  totalTeachersCount: number | null;
  isLoading: boolean;
  error: string | null;
  onRetry?: () => void;
}

function getTeacherInitials(name?: string): string {
  if (!name) return 'GV';
  const parts = name.trim().split(/\s+/);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[parts.length - 1][0]}`.toUpperCase();
  }
  return name.trim().slice(0, 2).toUpperCase();
}

function sanitizeExternalUrl(rawUrl?: string | null): string | null {
  if (!rawUrl) return null;
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  if (/^https?:\/\//i.test(trimmed)) {
    return trimmed;
  }
  return null;
}

function getTeacherCoursesCount(teacher: PublicTeacherItem): number | null {
  if (typeof teacher.coursesCount === 'number' && Number.isFinite(teacher.coursesCount)) {
    return teacher.coursesCount;
  }
  if (
    teacher._count &&
    typeof teacher._count.courses === 'number' &&
    Number.isFinite(teacher._count.courses)
  ) {
    return teacher._count.courses;
  }
  return null;
}

function TeacherCard({ teacher }: { teacher: PublicTeacherItem }) {
  const [avatarFailed, setAvatarFailed] = useState(false);

  const hasValidAvatar = Boolean(
    teacher.avatar &&
      teacher.avatar.trim().length > 0 &&
      teacher.avatar !== 'null' &&
      teacher.avatar !== 'undefined' &&
      !avatarFailed
  );

  const githubUrl = sanitizeExternalUrl(teacher.socialLinks?.github);
  const facebookUrl = sanitizeExternalUrl(teacher.socialLinks?.facebook);
  const instagramUrl = sanitizeExternalUrl(teacher.socialLinks?.instagram);
  const coursesCount = getTeacherCoursesCount(teacher);

  return (
    <article className="group bg-white dark:bg-[#1d1926] border border-[#E2E8F0] dark:border-[#2f2742] hover:border-[#4F46E5]/50 dark:hover:border-[#a5b4fc]/50 rounded-xl p-5 flex flex-col justify-between gap-4 transition-all hover:shadow-md">
      <div className="flex flex-col gap-3.5">
        {/* Avatar + Identity */}
        <div className="flex items-center gap-3.5">
          {hasValidAvatar ? (
            /* eslint-disable-next-line @next/next/no-img-element */
            <img
              src={teacher.avatar!}
              alt={teacher.username}
              onError={() => setAvatarFailed(true)}
              className="w-14 h-14 rounded-full object-cover ring-2 ring-[#EEF2FF] dark:ring-[#2f2742] shrink-0"
            />
          ) : (
            <div className="w-14 h-14 rounded-full bg-[#EEF2FF] dark:bg-indigo-950/70 text-[#4F46E5] dark:text-[#a5b4fc] font-bold text-base flex items-center justify-center ring-2 ring-[#EEF2FF] dark:ring-[#2f2742] shrink-0">
              {getTeacherInitials(teacher.username)}
            </div>
          )}

          <div className="min-w-0 flex-1">
            <h3 className="text-[15px] font-bold text-[#0F172A] dark:text-[#f4eeff] group-hover:text-[#4F46E5] dark:group-hover:text-[#a5b4fc] truncate transition-colors">
              {teacher.username}
            </h3>
            <div className="flex flex-wrap items-center gap-1.5 mt-1">
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#EEF2FF] dark:bg-indigo-950/60 text-[#4F46E5] dark:text-[#a5b4fc] text-[11px] font-semibold">
                <span className="material-symbols-outlined text-[13px]">verified</span>
                <span>Giảng viên</span>
              </span>
              {coursesCount !== null && (
                <span className="text-[11px] font-medium text-[#64748B] dark:text-[#a9a0b2] tabular-nums">
                  {coursesCount} khóa học
                </span>
              )}
            </div>
          </div>
        </div>

        {/* Bio (Real backend bio only — zero fabricated credentials) */}
        <p className="text-[13px] text-[#475569] dark:text-[#b4a9c7] leading-relaxed line-clamp-3 min-h-[3.75rem]">
          {teacher.bio?.trim()
            ? teacher.bio.trim()
            : 'Giảng viên trực tiếp biên soạn khóa học và đồng hành cùng học viên trên nền tảng TMdemy.'}
        </p>
      </div>

      {/* Footer: Optional Verified Social Links + Courses CTA */}
      <div className="pt-3 border-t border-[#F1F5F9] dark:border-[#2b2438] flex items-center justify-between gap-2">
        <div className="flex items-center gap-1.5">
          {githubUrl && (
            <a
              href={githubUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`GitHub của ${teacher.username}`}
              className="px-2 py-1 rounded-md bg-[#F8FAFC] dark:bg-[#221d2d] border border-[#E2E8F0] dark:border-[#352e43] text-[11px] font-semibold text-[#475569] dark:text-[#cdc3d4] hover:border-[#4F46E5] hover:text-[#4F46E5] transition-colors"
            >
              GitHub
            </a>
          )}
          {facebookUrl && (
            <a
              href={facebookUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Facebook của ${teacher.username}`}
              className="px-2 py-1 rounded-md bg-[#F8FAFC] dark:bg-[#221d2d] border border-[#E2E8F0] dark:border-[#352e43] text-[11px] font-semibold text-[#475569] dark:text-[#cdc3d4] hover:border-[#4F46E5] hover:text-[#4F46E5] transition-colors"
            >
              Facebook
            </a>
          )}
          {instagramUrl && (
            <a
              href={instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              aria-label={`Instagram của ${teacher.username}`}
              className="px-2 py-1 rounded-md bg-[#F8FAFC] dark:bg-[#221d2d] border border-[#E2E8F0] dark:border-[#352e43] text-[11px] font-semibold text-[#475569] dark:text-[#cdc3d4] hover:border-[#4F46E5] hover:text-[#4F46E5] transition-colors"
            >
              Instagram
            </a>
          )}
          {!githubUrl && !facebookUrl && !instagramUrl && (
            <span className="text-[11px] text-[#94A3B8] dark:text-[#7e758d]">
              Đang hoạt động
            </span>
          )}
        </div>

        <Link
          href="/courses"
          className="text-[12px] font-semibold text-[#4F46E5] dark:text-[#a5b4fc] hover:underline inline-flex items-center gap-0.5 shrink-0"
        >
          <span>Khóa học</span>
          <span className="material-symbols-outlined text-[15px]">chevron_right</span>
        </Link>
      </div>
    </article>
  );
}

/**
 * Dedicated Homepage Section: "Đội ngũ Giảng viên" powered strictly by `GET /api/users/teachers`.
 * Zero fabricated names, ratings, or bios; covers loading, empty, error, and success states.
 */
export function HomeTeachersSection({
  teachers,
  totalTeachersCount,
  isLoading,
  error,
  onRetry,
}: HomeTeachersSectionProps) {
  const visibleTeachers = teachers.slice(0, 8);

  return (
    <section
      id="featured-teachers"
      aria-label="Đội ngũ giảng viên"
      className="flex flex-col gap-4"
    >
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="text-[20px] font-bold text-[#0F172A] dark:text-[#f4eeff]">
              Đội ngũ Giảng viên
            </h2>
            {totalTeachersCount !== null && totalTeachersCount > 0 && (
              <span className="px-2.5 py-0.5 rounded-full bg-[#EEF2FF] dark:bg-indigo-950/60 text-[#4F46E5] dark:text-[#a5b4fc] text-xs font-semibold tabular-nums">
                {totalTeachersCount.toLocaleString('vi-VN')} giảng viên
              </span>
            )}
          </div>
          <p className="text-[13px] text-[#475569] dark:text-[#b4a9c7] mt-0.5">
            Đồng hành cùng các giảng viên trực tiếp xây dựng lộ trình và bài tập thực chiến trên TMdemy
          </p>
        </div>

        <Link
          href="/courses"
          className="text-[13px] font-semibold text-[#4F46E5] dark:text-[#a5b4fc] hover:underline flex items-center gap-1 shrink-0 w-fit"
        >
          <span>Khám phá khóa học</span>
          <span className="material-symbols-outlined text-[17px]">chevron_right</span>
        </Link>
      </div>

      {/* Loading Skeleton */}
      {isLoading ? (
        <div
          aria-label="Đang tải danh sách giảng viên"
          className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5"
        >
          {Array.from({ length: 4 }).map((_, idx) => (
            <div
              key={idx}
              className="bg-white dark:bg-[#1d1926] border border-[#E2E8F0] dark:border-[#2f2742] rounded-xl p-5 flex flex-col gap-4 animate-pulse"
            >
              <div className="flex items-center gap-3.5">
                <div className="w-14 h-14 rounded-full bg-[#EEF2FF] dark:bg-[#282136] shrink-0" />
                <div className="flex-1 space-y-2">
                  <div className="h-4 w-28 rounded bg-[#E2E8F0] dark:bg-[#342a47]" />
                  <div className="h-3 w-20 rounded bg-[#F1F5F9] dark:bg-[#282136]" />
                </div>
              </div>
              <div className="space-y-2">
                <div className="h-3 w-full rounded bg-[#F1F5F9] dark:bg-[#282136]" />
                <div className="h-3 w-4/5 rounded bg-[#F1F5F9] dark:bg-[#282136]" />
              </div>
            </div>
          ))}
        </div>
      ) : error ? (
        /* Local Non-blocking Error State */
        <div className="bg-white dark:bg-[#1d1926] border border-[#E2E8F0] dark:border-[#2f2742] rounded-xl p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3 shadow-2xs">
          <div className="flex items-center gap-3">
            <span className="material-symbols-outlined text-amber-500 text-[22px]">info</span>
            <div>
              <p className="text-sm font-semibold text-[#0F172A] dark:text-[#f4eeff]">
                Chưa tải được danh sách giảng viên
              </p>
              <p className="text-xs text-[#475569] dark:text-[#b4a9c7]">{error}</p>
            </div>
          </div>
          {onRetry && (
            <button
              type="button"
              onClick={onRetry}
              className="px-3.5 py-2 rounded-lg bg-[#4F46E5] hover:bg-[#4338CA] text-white text-xs font-semibold transition-colors cursor-pointer shrink-0"
            >
              Thử lại
            </button>
          )}
        </div>
      ) : visibleTeachers.length === 0 ? (
        /* Clean Empty State */
        <div className="bg-white dark:bg-[#1d1926] border border-[#E2E8F0] dark:border-[#2f2742] rounded-xl p-8 text-center flex flex-col items-center gap-2.5 shadow-2xs">
          <div className="w-12 h-12 rounded-full bg-[#EEF2FF] dark:bg-[#282136] text-[#4F46E5] dark:text-[#a5b4fc] flex items-center justify-center">
            <span className="material-symbols-outlined text-[26px]">school</span>
          </div>
          <p className="text-sm font-semibold text-[#0F172A] dark:text-[#f4eeff]">
            Danh sách giảng viên đang được cập nhật
          </p>
          <p className="text-xs text-[#475569] dark:text-[#b4a9c7] max-w-md">
            Bạn có thể khám phá ngay các khóa học đã được phê duyệt trên hệ thống.
          </p>
        </div>
      ) : (
        /* Real 4-Column Teachers Grid */
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {visibleTeachers.map((teacher) => (
            <TeacherCard key={teacher.id || teacher._id || teacher.username} teacher={teacher} />
          ))}
        </div>
      )}
    </section>
  );
}
