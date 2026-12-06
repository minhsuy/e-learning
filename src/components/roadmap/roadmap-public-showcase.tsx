'use client';

import React from 'react';
import Link from 'next/link';
import { LogIn, Sparkles, UserPlus } from 'lucide-react';
import { mockRoadmapData } from '@/data/mock-roadmap';

/**
 * Unauthenticated Public Showcase for /roadmap.
 * Preserves TMdemy's public roadmap preview aesthetic with ZERO protected API calls,
 * paired with a clear CTA inviting visitors to sign in and generate a personalized AI path.
 */
export function RoadmapPublicShowcase() {
  const roadmap = mockRoadmapData;

  return (
    <div className="flex flex-col gap-8">
      {/* Guest Personalized AI Path CTA Banner */}
      <div className="relative overflow-hidden rounded-2xl bg-gradient-to-r from-[#4F46E5] via-[#6366F1] to-[#7240b8] p-6 md:p-8 text-white shadow-md">
        <div className="absolute -right-8 -bottom-8 w-60 h-60 rounded-full bg-white/10 blur-2xl pointer-events-none" />
        <div className="relative z-10 flex flex-col md:flex-row md:items-center justify-between gap-6">
          <div className="flex flex-col gap-2 max-w-2xl">
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-white/20 backdrop-blur-md text-xs font-bold text-white w-fit">
              <Sparkles className="w-3.5 h-3.5" />
              Lộ trình học AI cá nhân hóa theo năng lực
            </span>
            <h2 className="text-xl sm:text-2xl md:text-3xl font-extrabold tracking-tight text-white">
              Đăng nhập để AI thiết kế lộ trình học riêng cho bạn
            </h2>
            <p className="text-xs sm:text-sm text-white/90 leading-relaxed">
              Nhập mục tiêu nghề nghiệp, chọn trình độ và quỹ thời gian mỗi tuần — hệ thống AI của TMdemy sẽ tự động sắp xếp khóa học theo từng giai đoạn và đồng bộ tiến độ thực tế.
            </p>
          </div>

          <div className="shrink-0 flex flex-wrap items-center gap-2.5">
            <Link
              href="/login?redirect=/roadmap"
              className="px-5 py-3 rounded-xl bg-white text-[#4F46E5] font-bold text-xs md:text-sm hover:bg-indigo-50 transition-all inline-flex items-center gap-2 shadow-sm"
            >
              <LogIn className="w-4 h-4" />
              <span>Đăng nhập ngay</span>
            </Link>
            <Link
              href="/register"
              className="px-4 py-3 rounded-xl bg-white/15 hover:bg-white/25 text-white font-bold text-xs md:text-sm transition-all inline-flex items-center gap-1.5 border border-white/25"
            >
              <UserPlus className="w-4 h-4" />
              <span>Tạo tài khoản</span>
            </Link>
          </div>
        </div>
      </div>

      {/* Sample Public Roadmap Showcase (Preserved from original /roadmap design) */}
      <div className="flex flex-col gap-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
          <div className="flex items-center gap-2">
            <span className="material-symbols-outlined text-[#7240b8] dark:text-[#a87ffb] text-[24px]">
              timeline
            </span>
            <h3 className="text-lg font-bold text-[#1c192c] dark:text-[#f4eeff]">
              Lộ trình mẫu: {roadmap.trackName}
            </h3>
          </div>
          <span className="text-xs text-[#635a72] dark:text-[#a9a0b2]">
            Bản xem trước công khai • Đăng nhập để cá nhân hóa lộ trình của riêng bạn
          </span>
        </div>

        <div className="relative pl-6 md:pl-10 space-y-6 before:absolute before:left-3 md:before:left-5 before:top-4 before:bottom-4 before:w-0.5 before:bg-[#e6dffa] dark:before:bg-[#2f2742]">
          {roadmap.stages.slice(0, 3).map((stage) => (
            <div key={stage.id} className="relative">
              <div className="absolute -left-6 md:-left-10 top-3.5 w-6 h-6 md:w-8 md:h-8 rounded-full bg-[#4F46E5] text-white flex items-center justify-center font-bold text-xs shadow-xs">
                {stage.stepNumber}
              </div>

              <div className="rounded-2xl p-5 bg-white dark:bg-[#1d1926] border border-[#f1ebff] dark:border-[#2f2742] shadow-2xs space-y-4">
                <div className="pb-3 border-b border-[#f7f1ff] dark:border-[#2b2438]">
                  <span className="text-[10px] font-bold uppercase tracking-wider px-2.5 py-0.5 rounded-full bg-[#ebe5ff] dark:bg-[#2b2438] text-[#5b27a1] dark:text-[#c4a6ff]">
                    Giai đoạn {stage.stepNumber} • {stage.totalCourses} khóa học mẫu
                  </span>
                  <h4 className="text-base font-bold text-[#1c192c] dark:text-[#f4eeff] mt-1.5">
                    {stage.title}
                  </h4>
                  <p className="text-xs text-[#635a72] dark:text-[#a9a0b2] mt-0.5">
                    {stage.subtitle}
                  </p>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  {stage.courses.map((course) => (
                    <div
                      key={course.id}
                      className="p-3.5 rounded-xl border border-[#f1ebff] dark:border-[#2f2742] bg-[#fdfbff] dark:bg-[#17141f] flex flex-col justify-between gap-2.5"
                    >
                      <div>
                        <span className="text-[10px] font-bold px-2 py-0.5 rounded bg-[#ebe5ff] dark:bg-[#2b2438] text-[#4b4452] dark:text-[#cdc3d4]">
                          {course.level}
                        </span>
                        <p className="text-xs font-bold text-[#1c192c] dark:text-[#f4eeff] mt-1.5 line-clamp-2">
                          {course.title}
                        </p>
                        <p className="text-[11px] text-[#635a72] dark:text-[#a9a0b2] mt-1">
                          {course.duration} • {course.lessonCount} bài giảng
                        </p>
                      </div>
                      <Link
                        href="/courses"
                        className="text-[11px] font-bold text-[#4F46E5] dark:text-[#a5b4fc] hover:underline"
                      >
                        Khám phá danh mục khóa học →
                      </Link>
                    </div>
                  ))}
                </div>
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
