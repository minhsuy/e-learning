'use client';

import React from 'react';
import Link from 'next/link';
import { Logo } from '@/components/common/logo';

interface HomeAiCapabilitiesStripProps {
  isAuthenticated: boolean;
  heroClassroomUrl: string;
}

/**
 * Section 6: AI Learning Capabilities Strip (Stitch 3-column feature strip).
 * Links directly to real TMdemy routes without fabricated metrics.
 */
export function HomeAiCapabilitiesStrip({
  isAuthenticated,
  heroClassroomUrl,
}: HomeAiCapabilitiesStripProps) {
  const capabilities = [
    {
      icon: 'smart_toy',
      title: 'AI Tutor theo từng bài học',
      description:
        'Giải đáp thắc mắc ngay trong ngữ cảnh bài giảng hiện tại, giải thích khái niệm và định hướng tư duy từng bước.',
      href: isAuthenticated ? heroClassroomUrl : '/courses',
      cta: isAuthenticated ? 'Mở không gian học' : 'Khám phá khóa học',
    },
    {
      icon: 'difference',
      title: 'Coding Studio & Gợi ý tối ưu code',
      description:
        'Thực hành bài tập lập trình ngay trên trình duyệt, kiểm thử tự động và nhận đánh giá Clean Code cùng độ phức tạp Big-O.',
      href: isAuthenticated ? '/my-courses' : '/courses',
      cta: 'Thực hành ngay',
    },
    {
      icon: 'route',
      title: 'Lộ trình & Gợi ý cá nhân hóa',
      description:
        'Tự động xây dựng lộ trình khóa học theo mục tiêu nghề nghiệp, lịch sử học tập và quỹ thời gian hàng tuần của bạn.',
      href: '/roadmap',
      cta: 'Xem lộ trình AI',
    },
  ];

  return (
    <section
      id="ai-capabilities"
      aria-label="Trải nghiệm học tập thông minh"
      className="flex flex-col gap-4 pb-2"
    >
      <div>
        <h2 className="text-[20px] font-bold text-[#0F172A] dark:text-[#f4eeff]">
          Trải nghiệm học tập thông minh
        </h2>
        <p className="text-[13px] text-[#475569] dark:text-[#b4a9c7] mt-0.5">
          Tích hợp AI hỗ trợ trực tiếp trong từng bước học tập và thực hành
        </p>
      </div>

      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        {capabilities.map((cap) => (
          <Link
            key={cap.title}
            href={cap.href}
            className="group bg-white dark:bg-[#1d1926] border border-[#E2E8F0] dark:border-[#2f2742] hover:border-[#4F46E5]/50 dark:hover:border-[#a5b4fc]/50 rounded-xl p-5 flex flex-col justify-between gap-4 transition-all hover:shadow-sm"
          >
            <div className="flex flex-col gap-3">
              <div className="w-10 h-10 rounded-lg bg-[#EEF2FF] dark:bg-indigo-950/60 text-[#4F46E5] dark:text-[#a5b4fc] flex items-center justify-center">
                <span className="material-symbols-outlined text-[22px]">{cap.icon}</span>
              </div>
              <h3 className="text-[15px] font-semibold text-[#0F172A] dark:text-[#f4eeff] group-hover:text-[#4F46E5] dark:group-hover:text-[#a5b4fc] transition-colors">
                {cap.title}
              </h3>
              <p className="text-[13px] text-[#475569] dark:text-[#b4a9c7] leading-relaxed">
                {cap.description}
              </p>
            </div>

            <span className="inline-flex items-center gap-1 text-xs font-semibold text-[#4F46E5] dark:text-[#a5b4fc]">
              <span>{cap.cta}</span>
              <span className="material-symbols-outlined text-[15px] group-hover:translate-x-0.5 transition-transform">
                arrow_forward
              </span>
            </span>
          </Link>
        ))}
      </div>
    </section>
  );
}

/**
 * Clean SaaS Footer matching Stitch Homepage design, wired strictly to real TMdemy routes.
 */
export function HomeFooter() {
  return (
    <footer className="bg-white dark:bg-[#17141f] border-t border-[#E2E8F0] dark:border-[#2b2438] mt-8">
      <div className="max-w-[1360px] mx-auto px-4 md:px-8 py-10">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8">
          {/* Brand & Short Description */}
          <div className="md:col-span-5 flex flex-col gap-3">
            <Logo href="/" size="md" />
            <p className="text-[13px] text-[#475569] dark:text-[#b4a9c7] leading-relaxed max-w-sm">
              Nền tảng học lập trình thực chiến cùng AI Tutor, lộ trình cá nhân hóa và không gian thực hành trực tiếp trên trình duyệt.
            </p>
          </div>

          {/* 3 Compact Link Columns */}
          <div className="md:col-span-7 grid grid-cols-2 sm:grid-cols-3 gap-6">
            <div className="flex flex-col gap-2.5">
              <h3 className="text-[13px] font-semibold text-[#0F172A] dark:text-[#f4eeff]">
                Khám phá
              </h3>
              <ul className="flex flex-col gap-2 text-[13px] text-[#475569] dark:text-[#b4a9c7]">
                <li>
                  <Link href="/roadmap" className="hover:text-[#4F46E5] dark:hover:text-[#a5b4fc] transition-colors">
                    Lộ trình học tập
                  </Link>
                </li>
                <li>
                  <Link href="/courses?type=free" className="hover:text-[#4F46E5] dark:hover:text-[#a5b4fc] transition-colors">
                    Khóa học miễn phí
                  </Link>
                </li>
                <li>
                  <Link href="/courses" className="hover:text-[#4F46E5] dark:hover:text-[#a5b4fc] transition-colors">
                    Tất cả khóa học
                  </Link>
                </li>
                <li>
                  <a href="#ai-capabilities" className="hover:text-[#4F46E5] dark:hover:text-[#a5b4fc] transition-colors">
                    AI Tutor &amp; Coding Studio
                  </a>
                </li>
              </ul>
            </div>

            <div className="flex flex-col gap-2.5">
              <h3 className="text-[13px] font-semibold text-[#0F172A] dark:text-[#f4eeff]">
                Học tập
              </h3>
              <ul className="flex flex-col gap-2 text-[13px] text-[#475569] dark:text-[#b4a9c7]">
                <li>
                  <Link href="/my-courses" className="hover:text-[#4F46E5] dark:hover:text-[#a5b4fc] transition-colors">
                    Khóa học của tôi
                  </Link>
                </li>
                <li>
                  <Link href="/certificates" className="hover:text-[#4F46E5] dark:hover:text-[#a5b4fc] transition-colors">
                    Chứng chỉ
                  </Link>
                </li>
                <li>
                  <Link href="/leaderboard" className="hover:text-[#4F46E5] dark:hover:text-[#a5b4fc] transition-colors">
                    Bảng xếp hạng
                  </Link>
                </li>
                <li>
                  <Link href="/profile" className="hover:text-[#4F46E5] dark:hover:text-[#a5b4fc] transition-colors">
                    Hồ sơ cá nhân
                  </Link>
                </li>
              </ul>
            </div>

            <div className="flex flex-col gap-2.5">
              <h3 className="text-[13px] font-semibold text-[#0F172A] dark:text-[#f4eeff]">
                Tài khoản
              </h3>
              <ul className="flex flex-col gap-2 text-[13px] text-[#475569] dark:text-[#b4a9c7]">
                <li>
                  <Link href="/settings" className="hover:text-[#4F46E5] dark:hover:text-[#a5b4fc] transition-colors">
                    Cài đặt
                  </Link>
                </li>
                <li>
                  <Link href="/messages" className="hover:text-[#4F46E5] dark:hover:text-[#a5b4fc] transition-colors">
                    Tin nhắn
                  </Link>
                </li>
                <li>
                  <Link href="/login" className="hover:text-[#4F46E5] dark:hover:text-[#a5b4fc] transition-colors">
                    Đăng nhập
                  </Link>
                </li>
                <li>
                  <Link href="/register" className="hover:text-[#4F46E5] dark:hover:text-[#a5b4fc] transition-colors">
                    Đăng ký miễn phí
                  </Link>
                </li>
              </ul>
            </div>
          </div>
        </div>

        <div className="mt-8 pt-6 border-t border-[#F1F5F9] dark:border-[#2b2438] flex flex-col sm:flex-row items-center justify-between gap-2 text-[12px] text-[#64748B] dark:text-[#a9a0b2]">
          <span>© 2026 TMdemy. Bảo lưu mọi quyền.</span>
          <span>Học lập trình thực chiến cùng AI Tutor</span>
        </div>
      </div>
    </footer>
  );
}
