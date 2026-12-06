'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Banknote,
  ChevronLeft,
  ChevronRight,
  Eye,
  RefreshCw,
  Search,
} from 'lucide-react';
import {
  extractCommissionApiError,
  formatCommissionDateTime,
  isValidUuid,
  NormalizedCommissionError,
} from '@/lib/commission-earnings';
import { getPayoutStatusMeta } from '@/lib/teacher-payout';
import { formatVnd } from '@/lib/vndCurrency';
import { adminPayoutService } from '@/services/admin-payout.service';
import {
  AdminPayoutsListData,
  AdminPayoutSummaryData,
  PayoutStatus,
} from '@/types/teacher-payout';
import {
  AdminPayoutActionMode,
  AdminPayoutDetailModal,
} from './admin-payout-detail-modal';

export function AdminPayoutsPanel() {
  const [summary, setSummary] = useState<AdminPayoutSummaryData | null>(null);
  const [summaryLoading, setSummaryLoading] = useState(true);
  const [summaryError, setSummaryError] = useState<NormalizedCommissionError | null>(null);

  const [page, setPage] = useState(1);
  const [status, setStatus] = useState<'' | PayoutStatus>('');
  const [codeInput, setCodeInput] = useState('');
  const [teacherIdInput, setTeacherIdInput] = useState('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');
  const [filterError, setFilterError] = useState<string | null>(null);

  const [listData, setListData] = useState<AdminPayoutsListData | null>(null);
  const [listLoading, setListLoading] = useState(true);
  const [listError, setListError] = useState<NormalizedCommissionError | null>(null);

  const [selectedPayoutId, setSelectedPayoutId] = useState<string | null>(null);
  const [selectedInitialAction, setSelectedInitialAction] =
    useState<AdminPayoutActionMode>('none');

  const validTeacherId = teacherIdInput.trim()
    ? isValidUuid(teacherIdInput.trim())
      ? teacherIdInput.trim()
      : null
    : '';

  const fetchSummary = useCallback(async (signal?: AbortSignal) => {
    setSummaryLoading(true);
    setSummaryError(null);
    try {
      const res = await adminPayoutService.getAdminPayoutSummary({ signal });
      setSummary(res.data);
    } catch (err) {
      if ((err as { name?: string })?.name === 'AbortError') return;
      setSummaryError(extractCommissionApiError(err, 'Không thể tải tổng quan quỹ rút tiền.'));
    } finally {
      if (!signal?.aborted) setSummaryLoading(false);
    }
  }, []);

  const fetchList = useCallback(
    async (signal?: AbortSignal) => {
      if (validTeacherId === null) {
        setFilterError('Teacher ID phải là định dạng UUID hợp lệ.');
        setListLoading(false);
        return;
      }
      setFilterError(null);
      setListLoading(true);
      setListError(null);
      try {
        const res = await adminPayoutService.getAdminPayouts(
          {
            page,
            limit: 10,
            status: status || undefined,
            code: codeInput.trim() || undefined,
            teacherId: validTeacherId || undefined,
            from: from || undefined,
            to: to || undefined,
            timezone: 'Asia/Ho_Chi_Minh',
          },
          { signal }
        );
        setListData(res.data);
      } catch (err) {
        if ((err as { name?: string })?.name === 'AbortError') return;
        setListError(extractCommissionApiError(err, 'Không thể tải danh sách yêu cầu rút tiền.'));
      } finally {
        if (!signal?.aborted) setListLoading(false);
      }
    },
    [page, status, codeInput, validTeacherId, from, to]
  );

  useEffect(() => {
    const controller = new AbortController();
    void Promise.resolve().then(() => {
      if (!controller.signal.aborted) void fetchSummary(controller.signal);
    });
    return () => controller.abort();
  }, [fetchSummary]);

  useEffect(() => {
    const controller = new AbortController();
    void Promise.resolve().then(() => {
      if (!controller.signal.aborted) void fetchList(controller.signal);
    });
    return () => controller.abort();
  }, [fetchList]);

  const handleRefreshAll = () => {
    void fetchSummary();
    void fetchList();
  };

  const openModal = (id: string, action: AdminPayoutActionMode = 'none') => {
    setSelectedInitialAction(action);
    setSelectedPayoutId(id);
  };

  const totalPages = listData?.pagination.totalPages || 0;

  return (
    <div className="space-y-6">
      {summaryError && (
        <div className="rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60 p-4 flex items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
            <p className="text-xs text-rose-800 dark:text-rose-200">{summaryError.message}</p>
          </div>
          <button
            type="button"
            onClick={() => fetchSummary()}
            className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold cursor-pointer"
          >
            Thử lại
          </button>
        </div>
      )}

      {/* Platform Payout Summary KPIs */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {[
          {
            label: 'Đang tạm giữ chờ giải ngân (Reserved)',
            value: summary ? formatVnd(summary.totalReservedLiability) : '—',
            accent: 'text-[#7240b8] dark:text-[#c4a6ff]',
            sub: summary
              ? `${summary.countsByStatus.requested} chờ duyệt • ${summary.countsByStatus.approved} đã duyệt`
              : '',
          },
          {
            label: 'Tổng tiền đã giải ngân (Paid Out)',
            value: summary ? formatVnd(summary.totalPaidOutDisbursed) : '—',
            accent: 'text-emerald-700 dark:text-emerald-400',
            sub: summary ? `${summary.countsByStatus.paid} lệnh đã chi trả` : '',
          },
          {
            label: 'Khả dụng chưa rút (Unclaimed Available)',
            value: summary ? formatVnd(summary.availableUnclaimedLiability) : '—',
            accent: 'text-sky-600 dark:text-sky-400',
            sub: 'Sẵn sàng để giảng viên tạo lệnh rút',
          },
          {
            label: 'Đang giữ chu kỳ đối soát (Pending Hold)',
            value: summary ? formatVnd(summary.pendingHoldLiability) : '—',
            accent: 'text-amber-700 dark:text-amber-300',
            sub: summary ? `Cập nhật: ${formatCommissionDateTime(summary.asOf)}` : '',
          },
        ].map((kpi) => (
          <div
            key={kpi.label}
            className="rounded-2xl bg-white dark:bg-[#17141f] border border-[#f1ebff] dark:border-[#2b2438] p-4 shadow-2xs"
          >
            <p className="text-[11px] font-semibold text-[#635a72] dark:text-[#a9a0b2]">
              {kpi.label}
            </p>
            {summaryLoading ? (
              <div className="h-7 w-28 rounded bg-[#f1ebff] dark:bg-[#2b2438] animate-pulse mt-2" />
            ) : (
              <p className={`text-xl font-extrabold tabular-nums mt-1.5 ${kpi.accent}`}>
                {kpi.value}
              </p>
            )}
            <p className="text-[11px] text-[#7c7483] dark:text-[#968e9e] mt-1">{kpi.sub}</p>
          </div>
        ))}
      </div>

      {/* Quick Status Pill Strip */}
      {summary && (
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              { key: '' as const, label: 'Tất cả', count: summary.countsByStatus.total },
              { key: 'requested' as const, label: 'Chờ duyệt', count: summary.countsByStatus.requested },
              { key: 'approved' as const, label: 'Đã duyệt', count: summary.countsByStatus.approved },
              { key: 'paid' as const, label: 'Đã chi trả', count: summary.countsByStatus.paid },
              { key: 'rejected' as const, label: 'Từ chối', count: summary.countsByStatus.rejected },
              { key: 'canceled' as const, label: 'Đã hủy', count: summary.countsByStatus.canceled },
            ] as const
          ).map((pill) => {
            const active = status === pill.key;
            return (
              <button
                key={pill.key || 'all'}
                type="button"
                onClick={() => {
                  setStatus(pill.key);
                  setPage(1);
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold border transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#7240b8] text-white border-[#7240b8]'
                    : 'bg-white dark:bg-[#17141f] text-[#4b4452] dark:text-[#cdc3d4] border-[#e5daf7] dark:border-[#342c44] hover:bg-[#f7f1ff] dark:hover:bg-[#221d2d]'
                }`}
              >
                <span>{pill.label}</span>
                <span
                  className={`px-1.5 py-0.2 rounded-full text-[10px] font-bold tabular-nums ${
                    active
                      ? 'bg-white/20 text-white'
                      : 'bg-[#f7f1ff] dark:bg-[#2b2438] text-[#7240b8] dark:text-[#c4a6ff]'
                  }`}
                >
                  {pill.count}
                </span>
              </button>
            );
          })}
        </div>
      )}

      {/* Filter Bar */}
      <div className="rounded-2xl bg-white dark:bg-[#17141f] border border-[#f1ebff] dark:border-[#2b2438] p-4 shadow-2xs space-y-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#635a72] dark:text-[#a9a0b2] mb-1">
              Mã lệnh (Code)
            </label>
            <div className="relative">
              <Search className="w-3.5 h-3.5 text-[#7c7483] absolute left-2.5 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                maxLength={32}
                value={codeInput}
                onChange={(e) => {
                  setCodeInput(e.target.value);
                  setPage(1);
                }}
                placeholder="PO-2026..."
                className="w-full h-9 pl-8 pr-2.5 rounded-xl border border-[#e5daf7] dark:border-[#342c44] bg-[#fdfbff] dark:bg-[#1f1b29] text-xs font-mono"
              />
            </div>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#635a72] dark:text-[#a9a0b2] mb-1">
              Teacher UUID
            </label>
            <input
              type="text"
              value={teacherIdInput}
              onChange={(e) => {
                setTeacherIdInput(e.target.value);
                setPage(1);
              }}
              placeholder="UUID giảng viên..."
              className="w-full h-9 px-2.5 rounded-xl border border-[#e5daf7] dark:border-[#342c44] bg-[#fdfbff] dark:bg-[#1f1b29] text-xs font-mono"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#635a72] dark:text-[#a9a0b2] mb-1">
              Trạng thái
            </label>
            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value as '' | PayoutStatus);
                setPage(1);
              }}
              className="w-full h-9 px-2.5 rounded-xl border border-[#e5daf7] dark:border-[#342c44] bg-[#fdfbff] dark:bg-[#1f1b29] text-xs"
            >
              <option value="">Tất cả</option>
              <option value="requested">REQUESTED</option>
              <option value="approved">APPROVED</option>
              <option value="paid">PAID</option>
              <option value="rejected">REJECTED</option>
              <option value="canceled">CANCELED</option>
            </select>
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#635a72] dark:text-[#a9a0b2] mb-1">
              Từ ngày
            </label>
            <input
              type="date"
              value={from}
              onChange={(e) => {
                setFrom(e.target.value);
                setPage(1);
              }}
              className="w-full h-9 px-2.5 rounded-xl border border-[#e5daf7] dark:border-[#342c44] bg-[#fdfbff] dark:bg-[#1f1b29] text-xs"
            />
          </div>

          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#635a72] dark:text-[#a9a0b2] mb-1">
              Đến ngày
            </label>
            <input
              type="date"
              value={to}
              onChange={(e) => {
                setTo(e.target.value);
                setPage(1);
              }}
              className="w-full h-9 px-2.5 rounded-xl border border-[#e5daf7] dark:border-[#342c44] bg-[#fdfbff] dark:bg-[#1f1b29] text-xs"
            />
          </div>

          <div className="flex items-end gap-2">
            <button
              type="button"
              onClick={() => {
                setStatus('');
                setCodeInput('');
                setTeacherIdInput('');
                setFrom('');
                setTo('');
                setPage(1);
              }}
              className="flex-1 h-9 px-3 rounded-xl border border-[#e5daf7] dark:border-[#342c44] text-xs font-semibold text-[#635a72] cursor-pointer"
            >
              Đặt lại
            </button>
            <button
              type="button"
              onClick={handleRefreshAll}
              aria-label="Làm mới danh sách rút tiền"
              className="h-9 px-3 rounded-xl bg-[#7240b8] hover:bg-[#5e3299] text-white cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>

        {filterError && (
          <p className="text-xs font-medium text-amber-700 dark:text-amber-300 bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/50 rounded-xl px-3 py-2">
            {filterError}
          </p>
        )}
      </div>

      {/* Payouts Table */}
      <div className="rounded-2xl bg-white dark:bg-[#17141f] border border-[#f1ebff] dark:border-[#2b2438] shadow-2xs overflow-hidden">
        {listError && (
          <div className="m-4 rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60 p-3 text-xs text-rose-800 dark:text-rose-200">
            {listError.message}
          </div>
        )}

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#f1ebff] dark:border-[#2b2438] bg-[#fdfbff] dark:bg-[#1c1826] text-[11px] font-bold uppercase tracking-wider text-[#635a72] dark:text-[#a9a0b2]">
                <th className="py-3 px-4">Mã lệnh & Thời gian</th>
                <th className="py-3 px-3">Giảng viên</th>
                <th className="py-3 px-3 text-right">Số tiền</th>
                <th className="py-3 px-3">Tài khoản nhận</th>
                <th className="py-3 px-3 text-center">Trạng thái</th>
                <th className="py-3 px-3">Mã CK / Lý do</th>
                <th className="py-3 px-4 text-right">Xử lý</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f7f1ff] dark:divide-[#2b2438]">
              {listLoading ? (
                Array.from({ length: 5 }).map((_, idx) => (
                  <tr key={idx} className="animate-pulse">
                    <td colSpan={7} className="py-4 px-4">
                      <div className="h-5 w-full rounded bg-[#f7f1ff] dark:bg-[#221d2d]" />
                    </td>
                  </tr>
                ))
              ) : !listData || listData.payouts.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-[#7c7483]">
                    Chưa có lệnh rút tiền nào phù hợp bộ lọc.
                  </td>
                </tr>
              ) : (
                listData.payouts.map((item) => {
                  const meta = getPayoutStatusMeta(item.status);
                  const isOpen = item.status === 'requested' || item.status === 'approved';
                  return (
                    <tr
                      key={item.id}
                      onClick={() => openModal(item.id, 'none')}
                      className="hover:bg-[#fdfbff] dark:hover:bg-[#1f1b29] cursor-pointer"
                    >
                      <td className="py-3 px-4 whitespace-nowrap">
                        <p className="font-mono font-bold text-[#1c192c] dark:text-[#f4eeff]">
                          {item.code}
                        </p>
                        <p className="text-[11px] text-[#7c7483] tabular-nums">
                          {formatCommissionDateTime(item.createdAt)}
                        </p>
                      </td>
                      <td className="py-3 px-3 max-w-[180px]">
                        <p className="font-semibold text-[#1c192c] dark:text-[#f4eeff] truncate">
                          {item.teacher?.username || item.teacherId.slice(0, 8)}
                        </p>
                        <p className="text-[11px] text-[#7c7483] truncate">
                          {item.teacher?.email || item.teacherId}
                        </p>
                      </td>
                      <td className="py-3 px-3 text-right font-extrabold text-[#7240b8] dark:text-[#c4a6ff] tabular-nums whitespace-nowrap">
                        {formatVnd(item.amount)}
                      </td>
                      <td className="py-3 px-3">
                        <p className="font-semibold text-[#1c192c] dark:text-[#f4eeff]">
                          {item.bankName} • <span className="font-mono">{item.bankAccountNumber}</span>
                        </p>
                        <p className="text-[11px] text-[#7c7483]">{item.bankAccountHolder}</p>
                      </td>
                      <td className="py-3 px-3 text-center">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${meta.badgeClass}`}
                        >
                          {meta.shortLabel}
                        </span>
                      </td>
                      <td className="py-3 px-3 max-w-[190px]">
                        {item.paymentReference ? (
                          <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-400 break-all">
                            {item.paymentReference}
                          </span>
                        ) : item.rejectionReason ? (
                          <span className="text-rose-700 dark:text-rose-300 line-clamp-2">
                            {item.rejectionReason}
                          </span>
                        ) : (
                          <span className="text-[#7c7483]">—</span>
                        )}
                      </td>
                      <td className="py-3 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {isOpen && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                openModal(item.id, 'mark-paid');
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-emerald-600 hover:bg-emerald-700 text-white text-[11px] font-bold cursor-pointer"
                            >
                              <Banknote className="w-3.5 h-3.5" />
                              Giải ngân
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              openModal(item.id, 'none');
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#f7f1ff] dark:bg-[#2b2438] text-[#7240b8] dark:text-[#c4a6ff] text-[11px] font-semibold cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            Chi tiết
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>

        <div className="px-4 py-3 border-t border-[#f1ebff] dark:border-[#2b2438] flex items-center justify-between text-xs text-[#635a72]">
          <span>Tổng: {listData?.pagination.total || 0} lệnh rút tiền</span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1 || listLoading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="p-1.5 rounded-lg border border-[#e5daf7] dark:border-[#342c44] disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="tabular-nums font-semibold">
              Trang {totalPages === 0 ? 0 : page} / {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages || listLoading}
              onClick={() => setPage((p) => p + 1)}
              className="p-1.5 rounded-lg border border-[#e5daf7] dark:border-[#342c44] disabled:opacity-40 cursor-pointer"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      <AdminPayoutDetailModal
        key={`${selectedPayoutId || 'none'}-${selectedInitialAction}`}
        payoutId={selectedPayoutId}
        initialAction={selectedInitialAction}
        onClose={() => setSelectedPayoutId(null)}
        onMutated={handleRefreshAll}
      />
    </div>
  );
}
