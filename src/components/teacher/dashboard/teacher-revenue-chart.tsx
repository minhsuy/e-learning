'use client';

import React, { useMemo, useState } from 'react';
import { TeacherRevenueData, TeacherRevenuePeriod } from '@/types/teacher-statistics';
import { formatCompactVND } from '@/lib/teacher-analytics';

interface TeacherRevenueChartProps {
  data?: TeacherRevenueData | null;
  isLoading?: boolean;
  period: TeacherRevenuePeriod;
  onPeriodChange: (period: TeacherRevenuePeriod) => void;
}

function formatVND(amount?: number): string {
  if (amount === undefined || amount === null) return '0 ₫';
  return new Intl.NumberFormat('vi-VN', {
    style: 'currency',
    currency: 'VND',
    maximumFractionDigits: 0,
  }).format(amount);
}

function formatDateLabel(dateStr: string): string {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}`;
  }
  if (parts.length === 2) {
    return `T${parts[1]}`;
  }
  return dateStr;
}

function formatTooltipDate(dateStr: string): string {
  if (!dateStr) return '';
  const parts = dateStr.split('-');
  if (parts.length === 3) {
    return `${parts[2]}/${parts[1]}/${parts[0]}`;
  }
  if (parts.length === 2) {
    return `Tháng ${parts[1]}/${parts[0]}`;
  }
  return dateStr;
}

/**
 * Picks evenly spaced X-axis tick indices when rendering dense timelines (e.g. 30 days)
 * so labels never overlap or overflow past the card boundary.
 */
function getVisibleTickIndices(length: number): number[] {
  if (length <= 0) return [];
  if (length <= 12) {
    return Array.from({ length }, (_, idx) => idx);
  }

  const targetTicks = 6;
  const step = Math.max(1, Math.ceil((length - 1) / (targetTicks - 1)));
  const indices: number[] = [];

  for (let i = 0; i < length; i += step) {
    indices.push(i);
  }

  const lastIdx = length - 1;
  if (indices[indices.length - 1] !== lastIdx) {
    // Avoid crowding the last label if the previous tick is too close
    if (indices.length > 1 && lastIdx - indices[indices.length - 1] < Math.ceil(step / 2)) {
      indices[indices.length - 1] = lastIdx;
    } else {
      indices.push(lastIdx);
    }
  }

  return indices;
}

export function TeacherRevenueChart({
  data,
  isLoading,
  period,
  onPeriodChange,
}: TeacherRevenueChartProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const timeline = useMemo(() => data?.timeline || [], [data?.timeline]);
  const summary = data?.summary;

  const maxRevenue = useMemo(
    () => Math.max(...timeline.map((item) => Number(item.revenue) || 0), 0),
    [timeline]
  );

  // Leave ~15% headroom above the tallest bar so peak bars sit cleanly inside the plot
  const yMax = maxRevenue > 0 ? maxRevenue * 1.15 : 100_000;
  const yTicks = useMemo(
    () => [1, 0.75, 0.5, 0.25, 0].map((ratio) => Math.round(yMax * ratio)),
    [yMax]
  );

  const isDense = timeline.length > 12;
  const visibleTickIndices = useMemo(
    () => getVisibleTickIndices(timeline.length),
    [timeline.length]
  );

  return (
    <div className="min-w-0 w-full rounded-2xl bg-white dark:bg-[#1d1926] border border-[#ECEAF3] dark:border-[#352e43] p-5 sm:p-6 space-y-5 shadow-xs">
      {/* Header with timeframe filter */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-3 border-b border-[#f1ebff] dark:border-[#2b2438]">
        <div className="min-w-0">
          <h2 className="text-base sm:text-lg font-bold text-[#1c192c] dark:text-[#f4eeff]">
            Biểu đồ Doanh thu
          </h2>
          <p className="text-xs text-[#635a72] dark:text-[#a9a0b2] mt-0.5">
            Tổng thu nhập giai đoạn này:{' '}
            <strong className="text-[#7240b8] dark:text-[#a87ffb] font-bold tabular-nums">
              {formatVND(summary?.totalRevenue)}
            </strong>
          </p>
        </div>

        {/* Period Selector */}
        <div className="flex items-center gap-1 p-1 rounded-xl bg-[#f7f1ff] dark:bg-[#2b2438] border border-[#f1ebff] dark:border-[#352e43] self-start sm:self-auto shrink-0">
          {(
            [
              { id: '7days', label: '7 ngày' },
              { id: '30days', label: '30 ngày' },
              { id: '12months', label: '12 tháng' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onPeriodChange(item.id)}
              className={`px-3 py-1 text-xs font-semibold rounded-lg transition-all cursor-pointer ${
                period === item.id
                  ? 'bg-white dark:bg-[#1d1926] text-[#7240b8] dark:text-[#a87ffb] shadow-xs'
                  : 'text-[#635a72] dark:text-[#a9a0b2] hover:text-[#1c192c] dark:hover:text-[#f4eeff]'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* Chart Canvas */}
      {isLoading ? (
        <div className="h-64 flex items-end gap-2 pt-6 pb-4 animate-pulse">
          {[40, 65, 30, 80, 55, 90, 70, 45, 60, 75, 85, 50].map((h, i) => (
            <div key={i} className="flex-1 min-w-0 h-full flex flex-col justify-end items-center gap-2">
              <div
                className="w-full max-w-[20px] bg-[#f1ebff] dark:bg-[#2b2438] rounded-t-md"
                style={{ height: `${h}%` }}
              />
              <div className="w-7 h-2 bg-[#f1ebff] dark:bg-[#2b2438] rounded" />
            </div>
          ))}
        </div>
      ) : timeline.length === 0 ? (
        <div className="h-64 flex flex-col items-center justify-center text-center p-6 text-[#635a72] dark:text-[#a9a0b2]">
          <span className="material-symbols-outlined text-4xl text-[#cdc3d4] dark:text-[#4b4359] mb-2">
            bar_chart
          </span>
          <p className="text-sm font-semibold text-[#1c192c] dark:text-[#f4eeff]">
            Chưa có dữ liệu doanh thu
          </p>
          <p className="text-xs text-[#7c7483] dark:text-[#968e9e] mt-1 max-w-sm">
            Khi học viên hoàn tất thanh toán khóa học trong chu kỳ này, biểu đồ sẽ tự động cập nhật doanh số.
          </p>
        </div>
      ) : (
        <div className="space-y-4">
          {/* Plot Container: Y-Axis + Separated Bar Track & X-Axis */}
          <div className="flex items-start gap-2 sm:gap-3 pt-4">
            {/* Y-Axis Scale Labels */}
            <div
              aria-hidden="true"
              className="w-11 sm:w-14 shrink-0 h-56 flex flex-col justify-between text-right pr-1 text-[10px] font-medium text-[#7c7483] dark:text-[#968e9e] tabular-nums select-none"
            >
              {yTicks.map((tickVal, idx) => (
                <span key={idx} className="leading-none -translate-y-1 last:translate-y-0">
                  {idx === yTicks.length - 1 ? '0' : formatCompactVND(tickVal)}
                </span>
              ))}
            </div>

            {/* Right Column: Bar Plot Area + Dedicated X-Axis Row */}
            <div className="flex-1 min-w-0 flex flex-col">
              {/* Row 1: Strictly Bounded Bar Track (all bars sit flush on bottom baseline) */}
              <div className="relative h-56 w-full border-b border-[#e6dffa] dark:border-[#352e43]">
                {/* Horizontal Dashed Guide Lines */}
                <div className="pointer-events-none absolute inset-x-0 top-0 border-t border-dashed border-[#f1ebff] dark:border-[#2b2438]" />
                <div className="pointer-events-none absolute inset-x-0 top-1/4 border-t border-dashed border-[#f1ebff] dark:border-[#2b2438]" />
                <div className="pointer-events-none absolute inset-x-0 top-2/4 border-t border-dashed border-[#f1ebff] dark:border-[#2b2438]" />
                <div className="pointer-events-none absolute inset-x-0 top-3/4 border-t border-dashed border-[#f1ebff] dark:border-[#2b2438]" />

                {/* Interactive Bars */}
                <div
                  className={`relative z-10 w-full h-full flex items-end ${
                    isDense ? 'gap-[2px] sm:gap-1' : 'gap-2 sm:gap-3'
                  }`}
                >
                  {timeline.map((item, index) => {
                    const revenue = Number(item.revenue) || 0;
                    const hasRevenue = revenue > 0;
                    const heightPercent = hasRevenue
                      ? Math.min(Math.max((revenue / yMax) * 100, 4), 100)
                      : 0;
                    const isHovered = hoveredIndex === index;

                    // Clamp tooltip horizontal alignment near chart edges so it never clips
                    const tooltipPositionClass =
                      index <= 2
                        ? 'left-0'
                        : index >= timeline.length - 3
                        ? 'right-0'
                        : 'left-1/2 -translate-x-1/2';

                    return (
                      <div
                        key={item.date}
                        tabIndex={0}
                        aria-label={`${formatTooltipDate(item.date)}: ${formatVND(revenue)} (${item.ordersCount || 0} đơn hàng)`}
                        className="relative flex-1 min-w-0 h-full flex items-end justify-center group cursor-pointer rounded-t-md transition-colors hover:bg-[#f7f1ff]/60 dark:hover:bg-[#2b2438]/40 focus:outline-none focus-visible:bg-[#f7f1ff]/80"
                        onMouseEnter={() => setHoveredIndex(index)}
                        onMouseLeave={() => setHoveredIndex(null)}
                        onFocus={() => setHoveredIndex(index)}
                        onBlur={() => setHoveredIndex(null)}
                      >
                        {/* Edge-Safe Floating Tooltip */}
                        {isHovered && (
                          <div
                            className={`absolute -top-2 -translate-y-full z-30 ${tooltipPositionClass} bg-[#1c192c] dark:bg-[#f4eeff] text-white dark:text-[#1c192c] px-2.5 py-1.5 rounded-lg text-xs font-semibold shadow-lg whitespace-nowrap pointer-events-none flex flex-col items-center`}
                          >
                            <span className="text-[10px] opacity-80">
                              {formatTooltipDate(item.date)}
                            </span>
                            <span className="font-bold tabular-nums">{formatVND(revenue)}</span>
                            <span
                              className={`text-[10px] ${
                                item.ordersCount > 0
                                  ? 'text-emerald-400 dark:text-emerald-700'
                                  : 'opacity-70'
                              }`}
                            >
                              {item.ordersCount > 0
                                ? `${item.ordersCount} đơn hàng`
                                : 'Không có giao dịch'}
                            </span>
                          </div>
                        )}

                        {/* Bar Pill (flush with bottom baseline) */}
                        <div
                          className={`w-full ${
                            isDense ? 'max-w-[14px]' : 'max-w-[28px]'
                          } rounded-t-md transition-all duration-200 ${
                            hasRevenue
                              ? isHovered
                                ? 'bg-[#5e3299] dark:bg-[#d6c4ff] ring-2 ring-[#7240b8]/35'
                                : 'bg-[#7240b8] dark:bg-[#a87ffb]'
                              : isHovered
                              ? 'bg-[#d9c8ff] dark:bg-[#43375a]'
                              : 'bg-[#efe8ff] dark:bg-[#2b2438]'
                          }`}
                          style={{
                            height: hasRevenue ? `${heightPercent}%` : '6px',
                          }}
                        />
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* Row 2: Dedicated X-Axis Tick Row (never pushes bars off baseline) */}
              {!isDense ? (
                <div className="w-full flex items-center gap-2 sm:gap-3 mt-2">
                  {timeline.map((item, index) => {
                    const isHovered = hoveredIndex === index;
                    return (
                      <span
                        key={item.date}
                        className={`flex-1 min-w-0 text-center text-[10px] sm:text-[11px] font-medium whitespace-nowrap select-none transition-colors ${
                          isHovered
                            ? 'text-[#7240b8] dark:text-[#a87ffb] font-bold'
                            : 'text-[#7c7483] dark:text-[#968e9e]'
                        }`}
                      >
                        {formatDateLabel(item.date)}
                      </span>
                    );
                  })}
                </div>
              ) : (
                <div className="relative w-full h-5 mt-2">
                  {visibleTickIndices.map((idx) => {
                    const item = timeline[idx];
                    if (!item) return null;
                    const leftPercent = ((idx + 0.5) / timeline.length) * 100;
                    const alignClass =
                      idx === 0
                        ? 'translate-x-0'
                        : idx === timeline.length - 1
                        ? '-translate-x-full'
                        : '-translate-x-1/2';
                    const isHovered = hoveredIndex === idx;

                    return (
                      <span
                        key={item.date}
                        style={{
                          left:
                            idx === 0
                              ? '0%'
                              : idx === timeline.length - 1
                              ? '100%'
                              : `${leftPercent}%`,
                        }}
                        className={`absolute top-0 ${alignClass} text-[10px] sm:text-[11px] font-medium whitespace-nowrap select-none tabular-nums transition-colors ${
                          isHovered
                            ? 'text-[#7240b8] dark:text-[#a87ffb] font-bold'
                            : 'text-[#7c7483] dark:text-[#968e9e]'
                        }`}
                      >
                        {formatDateLabel(item.date)}
                      </span>
                    );
                  })}
                </div>
              )}
            </div>
          </div>

          {/* Footer Legend */}
          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-[#635a72] dark:text-[#a9a0b2] pt-3 border-t border-[#f1ebff] dark:border-[#2b2438]">
            <div className="flex flex-wrap items-center gap-4">
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#7240b8] dark:bg-[#a87ffb]" />
                Doanh thu thực tế
              </span>
              <span className="flex items-center gap-1.5">
                <span className="w-2.5 h-2.5 rounded-full bg-[#efe8ff] dark:bg-[#2b2438]" />
                Ngày không có giao dịch
              </span>
            </div>
            <span className="font-semibold text-emerald-600 dark:text-emerald-400 tabular-nums">
              {summary?.totalOrders || 0} đơn hàng trong chu kỳ
            </span>
          </div>
        </div>
      )}
    </div>
  );
}
