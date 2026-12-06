'use client';

import React, { useCallback, useEffect, useState } from 'react';
import Link from 'next/link';
import {
  Wallet,
  BarChart3,
  ListOrdered,
  BookOpenCheck,
  ArrowUpRight,
  ExternalLink,
} from 'lucide-react';
import { extractCommissionApiError, NormalizedCommissionError } from '@/lib/commission-earnings';
import { teacherEarningsService } from '@/services/teacher-earnings.service';
import { teacherPayoutService } from '@/services/teacher-payout.service';
import { teacherStatisticsService } from '@/services/teacher-statistics.service';
import { TeacherEarningsOverviewData } from '@/types/commission-earnings';
import { TeacherPayoutSummaryData } from '@/types/teacher-payout';
import { TeacherWalletOverview } from './teacher-wallet-overview';
import { TeacherEarningsStatistics } from './teacher-earnings-statistics';
import { TeacherEarningsTable } from './teacher-earnings-table';
import { TeacherTransactionsPanel } from './teacher-transactions-panel';
import { TeacherPayoutsPanel } from './teacher-payouts-panel';
import { TeacherWithdrawalModal } from './teacher-withdrawal-modal';

type ActiveTab = 'statistics' | 'earnings' | 'payouts' | 'transactions';

interface CourseOption {
  id: string;
  title: string;
}

export function TeacherEarningsView() {
  const [activeTab, setActiveTab] = useState<ActiveTab>('statistics');
  const [overview, setOverview] = useState<TeacherEarningsOverviewData | null>(null);
  const [payoutSummary, setPayoutSummary] = useState<TeacherPayoutSummaryData | null>(null);
  const [overviewLoading, setOverviewLoading] = useState(true);
  const [overviewError, setOverviewError] = useState<NormalizedCommissionError | null>(null);
  const [courses, setCourses] = useState<CourseOption[]>([]);
  const [withdrawalModalOpen, setWithdrawalModalOpen] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);

  const loadWalletAndPayoutSummary = useCallback(async (signal?: AbortSignal) => {
    setOverviewLoading(true);
    setOverviewError(null);
    try {
      const [overviewRes, payoutRes] = await Promise.all([
        teacherEarningsService.getOverview({ signal }),
        teacherPayoutService.getTeacherPayoutSummary({ signal }).catch(() => null),
      ]);
      if (!signal?.aborted) {
        setOverview(overviewRes.data);
        if (payoutRes?.data) {
          setPayoutSummary(payoutRes.data);
        }
      }
    } catch (err) {
      if ((err as { name?: string })?.name === 'AbortError') return;
      setOverviewError(extractCommissionApiError(err, 'Không thể tải tổng quan ví hoa hồng.'));
    } finally {
      if (!signal?.aborted) setOverviewLoading(false);
    }
  }, []);

  useEffect(() => {
    const controller = new AbortController();
    void Promise.resolve().then(() => {
      if (!controller.signal.aborted) void loadWalletAndPayoutSummary(controller.signal);
    });

    // Fetch teacher's own courses for optional courseId filter dropdown
    teacherStatisticsService
      .getCoursesStats({ page: 1, limit: 100 }, { signal: controller.signal })
      .then((res) => {
        const list = (res.data?.courses || [])
          .map((c) => ({
            id: c.id || c._id || '',
            title: c.title,
          }))
          .filter((c) => c.id.length > 0);
        setCourses(list);
      })
      .catch(() => {
        // Non-blocking optional filter list
      });

    return () => controller.abort();
  }, [loadWalletAndPayoutSummary]);

  const handleWalletMutated = () => {
    void loadWalletAndPayoutSummary();
    setRefreshKey((k) => k + 1);
  };

  const openPayoutsCount =
    (payoutSummary?.payoutCounts.requested ?? 0) + (payoutSummary?.payoutCounts.approved ?? 0);

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6">
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div className="flex items-start gap-3">
          <div className="p-2.5 rounded-2xl bg-[#f7f1ff] dark:bg-[#2b2438] text-[#7240b8] dark:text-[#a87ffb] shrink-0">
            <Wallet className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-extrabold text-[#1c192c] dark:text-[#f4eeff] tracking-tight">
              Ví & Thu nhập hoa hồng
            </h1>
            <p className="text-xs sm:text-sm text-[#635a72] dark:text-[#a9a0b2] mt-0.5">
              Theo dõi số dư chuẩn sổ cái, yêu cầu rút tiền về ngân hàng và lịch sử mở khóa thu nhập.
            </p>
          </div>
        </div>

        <Link
          href="/teacher/analytics"
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#e5daf7] dark:border-[#342c44] bg-white dark:bg-[#17141f] hover:bg-[#f7f1ff] dark:hover:bg-[#221d2d] text-xs font-semibold text-[#7240b8] dark:text-[#c4a6ff] self-start md:self-auto transition-colors"
        >
          <span>Xem Thống kê Doanh thu Bán hàng</span>
          <ExternalLink className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* Authoritative Wallet Overview & Live Withdrawal Button */}
      <TeacherWalletOverview
        data={overview}
        payoutSummary={payoutSummary}
        loading={overviewLoading}
        error={overviewError}
        onRetry={() => loadWalletAndPayoutSummary()}
        onRequestWithdrawal={() => setWithdrawalModalOpen(true)}
      />

      {/* Section Tabs */}
      <div className="border-b border-[#f1ebff] dark:border-[#2b2438] flex items-center gap-1 overflow-x-auto">
        {[
          { id: 'statistics' as const, label: 'Biểu đồ & Phân bổ', icon: BarChart3 },
          { id: 'earnings' as const, label: 'Danh sách thu nhập', icon: ListOrdered },
          {
            id: 'payouts' as const,
            label: 'Lịch sử rút tiền',
            icon: ArrowUpRight,
            badge: openPayoutsCount > 0 ? String(openPayoutsCount) : undefined,
          },
          { id: 'transactions' as const, label: 'Lịch sử sổ cái', icon: BookOpenCheck },
        ].map((tab) => {
          const Icon = tab.icon;
          const active = activeTab === tab.id;
          return (
            <button
              key={tab.id}
              type="button"
              onClick={() => setActiveTab(tab.id)}
              className={`inline-flex items-center gap-2 px-4 py-2.5 text-xs sm:text-sm font-semibold border-b-2 transition-colors whitespace-nowrap cursor-pointer ${
                active
                  ? 'border-[#7240b8] text-[#7240b8] dark:border-[#a87ffb] dark:text-[#c4a6ff]'
                  : 'border-transparent text-[#635a72] dark:text-[#a9a0b2] hover:text-[#1c192c] dark:hover:text-[#f4eeff]'
              }`}
            >
              <Icon className="w-4 h-4" />
              <span>{tab.label}</span>
              {tab.badge && (
                <span className="px-1.5 py-0.5 rounded-full text-[10px] font-bold bg-[#f7f1ff] dark:bg-[#2b2438] text-[#7240b8] dark:text-[#c4a6ff]">
                  {tab.badge}
                </span>
              )}
            </button>
          );
        })}
      </div>

      {/* Tab Content */}
      {activeTab === 'statistics' && <TeacherEarningsStatistics courses={courses} />}
      {activeTab === 'earnings' && <TeacherEarningsTable courses={courses} />}
      {activeTab === 'payouts' && (
        <TeacherPayoutsPanel refreshKey={refreshKey} onPayoutMutated={handleWalletMutated} />
      )}
      {activeTab === 'transactions' && <TeacherTransactionsPanel refreshKey={refreshKey} />}

      {/* Live Withdrawal Request Modal */}
      {overview && (
        <TeacherWithdrawalModal
          key={withdrawalModalOpen ? 'open' : 'closed'}
          open={withdrawalModalOpen}
          availableBalance={payoutSummary?.availableBalance ?? overview.currentBalances.availableBalance}
          minPayoutAmountVnd={payoutSummary?.minPayoutAmountVnd ?? '100000'}
          maxPayoutAmountVnd={payoutSummary?.maxPayoutAmountVnd ?? '9999999999'}
          onClose={() => setWithdrawalModalOpen(false)}
          onSuccess={() => {
            handleWalletMutated();
            setActiveTab('payouts');
          }}
        />
      )}
    </div>
  );
}
