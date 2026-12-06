'use client';

import React, { useCallback, useEffect, useState } from 'react';
import {
  AlertTriangle,
  Ban,
  ChevronLeft,
  ChevronRight,
  Eye,
  RefreshCw,
} from 'lucide-react';
import {
  extractCommissionApiError,
  formatCommissionDateTime,
  NormalizedCommissionError,
} from '@/lib/commission-earnings';
import { getPayoutStatusMeta, maskBankAccountNumber } from '@/lib/teacher-payout';
import { toast } from '@/lib/toast';
import { formatVnd } from '@/lib/vndCurrency';
import { teacherPayoutService } from '@/services/teacher-payout.service';
import {
  PayoutStatus,
  TeacherPayoutItem,
  TeacherPayoutsListData,
} from '@/types/teacher-payout';
import { TeacherPayoutDetailModal } from './teacher-payout-detail-modal';

interface TeacherPayoutsPanelProps {
  refreshKey?: number;
  onPayoutMutated?: () => void;
}

export function TeacherPayoutsPanel({
  refreshKey = 0,
  onPayoutMutated,
}: TeacherPayoutsPanelProps) {
  const [page, setPage] = useState(1);
  const [limit] = useState(10);
  const [status, setStatus] = useState<'' | PayoutStatus>('');
  const [from, setFrom] = useState('');
  const [to, setTo] = useState('');

  const [data, setData] = useState<TeacherPayoutsListData | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<NormalizedCommissionError | null>(null);

  const [selectedPayoutId, setSelectedPayoutId] = useState<string | null>(null);
  const [cancelTarget, setCancelTarget] = useState<TeacherPayoutItem | null>(null);
  const [canceling, setCanceling] = useState(false);

  const fetchPayouts = useCallback(
    async (signal?: AbortSignal) => {
      setLoading(true);
      setError(null);
      try {
        const res = await teacherPayoutService.getTeacherPayouts(
          {
            page,
            limit,
            status: status || undefined,
            from: from || undefined,
            to: to || undefined,
            timezone: 'Asia/Ho_Chi_Minh',
          },
          { signal }
        );
        setData(res.data);
      } catch (err) {
        if ((err as { name?: string })?.name === 'AbortError') return;
        setError(extractCommissionApiError(err, 'Không thể tải lịch sử yêu cầu rút tiền.'));
      } finally {
        if (!signal?.aborted) setLoading(false);
      }
    },
    [page, limit, status, from, to]
  );

  useEffect(() => {
    const controller = new AbortController();
    void Promise.resolve().then(() => {
      if (!controller.signal.aborted) void fetchPayouts(controller.signal);
    });
    return () => controller.abort();
  }, [fetchPayouts, refreshKey]);

  const handleConfirmCancel = async () => {
    if (!cancelTarget) return;
    setCanceling(true);
    try {
      await teacherPayoutService.cancelTeacherPayout(cancelTarget.id);
      toast.success(`Đã hủy yêu cầu rút tiền ${cancelTarget.code} và hoàn tiền về ví khả dụng.`);
      setCancelTarget(null);
      await fetchPayouts();
      onPayoutMutated?.();
    } catch (err) {
      const normalized = extractCommissionApiError(err, 'Không thể hủy yêu cầu rút tiền.');
      toast.error(normalized.message);
    } finally {
      setCanceling(false);
    }
  };

  const totalPages = data?.pagination.totalPages || 0;
  const total = data?.pagination.total || 0;

  return (
    <div className="space-y-4">
      {/* Filter Toolbar */}
      <div className="rounded-2xl bg-white dark:bg-[#17141f] border border-[#f1ebff] dark:border-[#2b2438] p-4 shadow-2xs">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <div>
            <label className="block text-[11px] font-bold uppercase tracking-wider text-[#635a72] dark:text-[#a9a0b2] mb-1">
              Trạng thái lệnh rút
            </label>
            <select
              value={status}
              onChange={(e) => {
                setStatus(e.target.value as '' | PayoutStatus);
                setPage(1);
              }}
              className="w-full h-9 px-3 rounded-xl border border-[#e5daf7] dark:border-[#342c44] bg-[#fdfbff] dark:bg-[#1f1b29] text-xs font-medium"
            >
              <option value="">Tất cả trạng thái</option>
              <option value="requested">Chờ duyệt (REQUESTED)</option>
              <option value="approved">Đã duyệt (APPROVED)</option>
              <option value="paid">Đã chi trả (PAID)</option>
              <option value="rejected">Từ chối (REJECTED)</option>
              <option value="canceled">Đã hủy (CANCELED)</option>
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
              className="w-full h-9 px-3 rounded-xl border border-[#e5daf7] dark:border-[#342c44] bg-[#fdfbff] dark:bg-[#1f1b29] text-xs"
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
              className="w-full h-9 px-3 rounded-xl border border-[#e5daf7] dark:border-[#342c44] bg-[#fdfbff] dark:bg-[#1f1b29] text-xs"
            />
          </div>

          <div className="flex items-end gap-2">
            <button
              type="button"
              onClick={() => {
                setStatus('');
                setFrom('');
                setTo('');
                setPage(1);
              }}
              className="flex-1 h-9 px-3 rounded-xl border border-[#e5daf7] dark:border-[#342c44] text-xs font-semibold text-[#635a72] dark:text-[#cdc3d4] hover:bg-[#f7f1ff] dark:hover:bg-[#221d2d] cursor-pointer"
            >
              Đặt lại
            </button>
            <button
              type="button"
              onClick={() => fetchPayouts()}
              aria-label="Làm mới lịch sử rút tiền"
              className="h-9 px-3 rounded-xl bg-[#7240b8] hover:bg-[#5e3299] text-white cursor-pointer"
            >
              <RefreshCw className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>

      {error && (
        <div className="rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60 p-4 flex items-center justify-between gap-3">
          <div className="flex items-start gap-2.5">
            <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
            <p className="text-xs text-rose-800 dark:text-rose-200">{error.message}</p>
          </div>
          <button
            type="button"
            onClick={() => fetchPayouts()}
            className="px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold cursor-pointer"
          >
            Thử lại
          </button>
        </div>
      )}

      {/* Table */}
      <div className="rounded-2xl bg-white dark:bg-[#17141f] border border-[#f1ebff] dark:border-[#2b2438] shadow-2xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="border-b border-[#f1ebff] dark:border-[#2b2438] bg-[#fdfbff] dark:bg-[#1c1826] text-[11px] font-bold uppercase tracking-wider text-[#635a72] dark:text-[#a9a0b2]">
                <th className="py-3 px-4">Mã lệnh & Ngày tạo</th>
                <th className="py-3 px-3 text-right">Số tiền rút</th>
                <th className="py-3 px-3">Tài khoản nhận</th>
                <th className="py-3 px-3 text-center">Trạng thái</th>
                <th className="py-3 px-3">Mã chuyển khoản / Lý do</th>
                <th className="py-3 px-4 text-right">Thao tác</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#f7f1ff] dark:divide-[#2b2438]">
              {loading ? (
                Array.from({ length: 4 }).map((_, i) => (
                  <tr key={i} className="animate-pulse">
                    <td colSpan={6} className="py-4 px-4">
                      <div className="h-5 w-full rounded bg-[#f7f1ff] dark:bg-[#221d2d]" />
                    </td>
                  </tr>
                ))
              ) : !data || data.payouts.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-12 px-4 text-center text-[#7c7483] dark:text-[#968e9e]">
                    Chưa có yêu cầu rút tiền nào. Khi số dư khả dụng đạt mức tối thiểu, bạn có thể nhấn &quot;Yêu cầu rút tiền&quot; ở phần tổng quan ví.
                  </td>
                </tr>
              ) : (
                data.payouts.map((item) => {
                  const meta = getPayoutStatusMeta(item.status);
                  return (
                    <tr
                      key={item.id}
                      onClick={() => setSelectedPayoutId(item.id)}
                      className="hover:bg-[#fdfbff] dark:hover:bg-[#1f1b29] transition-colors cursor-pointer"
                    >
                      <td className="py-3.5 px-4 whitespace-nowrap">
                        <p className="font-mono font-bold text-[#1c192c] dark:text-[#f4eeff]">
                          {item.code}
                        </p>
                        <p className="text-[11px] text-[#7c7483] tabular-nums mt-0.5">
                          {formatCommissionDateTime(item.createdAt)}
                        </p>
                      </td>
                      <td className="py-3.5 px-3 text-right font-extrabold text-[#7240b8] dark:text-[#c4a6ff] tabular-nums whitespace-nowrap">
                        {formatVnd(item.amount)}
                      </td>
                      <td className="py-3.5 px-3">
                        <p className="font-semibold text-[#1c192c] dark:text-[#f4eeff]">
                          {item.bankName} •{' '}
                          <span className="font-mono">{maskBankAccountNumber(item.bankAccountNumber)}</span>
                        </p>
                        <p className="text-[11px] text-[#7c7483]">{item.bankAccountHolder}</p>
                      </td>
                      <td className="py-3.5 px-3 text-center">
                        <span
                          className={`inline-flex items-center px-2 py-0.5 rounded-full text-[10px] font-bold uppercase border ${meta.badgeClass}`}
                        >
                          {meta.shortLabel}
                        </span>
                      </td>
                      <td className="py-3.5 px-3 max-w-[220px]">
                        {item.paymentReference ? (
                          <span className="font-mono font-semibold text-emerald-700 dark:text-emerald-400">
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
                      <td className="py-3.5 px-4 text-right whitespace-nowrap">
                        <div className="inline-flex items-center gap-1.5">
                          {item.status === 'requested' && (
                            <button
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                setCancelTarget(item);
                              }}
                              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border border-rose-200 dark:border-rose-800/60 hover:bg-rose-100 text-[11px] font-bold cursor-pointer"
                            >
                              <Ban className="w-3 h-3" />
                              Hủy
                            </button>
                          )}
                          <button
                            type="button"
                            onClick={(e) => {
                              e.stopPropagation();
                              setSelectedPayoutId(item.id);
                            }}
                            className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-[#f7f1ff] dark:bg-[#2b2438] text-[#7240b8] dark:text-[#c4a6ff] hover:bg-[#ebdffa] text-[11px] font-semibold cursor-pointer"
                          >
                            <Eye className="w-3.5 h-3.5" />
                            Xem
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

        {/* Pagination */}
        <div className="px-4 py-3 border-t border-[#f1ebff] dark:border-[#2b2438] flex flex-wrap items-center justify-between gap-3 text-xs text-[#635a72] dark:text-[#a9a0b2]">
          <span>
            Tổng cộng <strong className="text-[#1c192c] dark:text-[#f4eeff]">{total}</strong> yêu cầu
            rút tiền
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={page <= 1 || loading}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="p-1.5 rounded-lg border border-[#e5daf7] dark:border-[#342c44] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              aria-label="Trang trước"
            >
              <ChevronLeft className="w-4 h-4" />
            </button>
            <span className="font-semibold tabular-nums">
              Trang {totalPages === 0 ? 0 : page} / {totalPages}
            </span>
            <button
              type="button"
              disabled={page >= totalPages || loading}
              onClick={() => setPage((p) => p + 1)}
              className="p-1.5 rounded-lg border border-[#e5daf7] dark:border-[#342c44] disabled:opacity-40 cursor-pointer disabled:cursor-not-allowed"
              aria-label="Trang sau"
            >
              <ChevronRight className="w-4 h-4" />
            </button>
          </div>
        </div>
      </div>

      {/* Cancel Confirmation Dialog */}
      {cancelTarget && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
          role="dialog"
          aria-modal="true"
          aria-label="Xác nhận hủy yêu cầu rút tiền"
          onClick={() => !canceling && setCancelTarget(null)}
        >
          <div
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-md rounded-2xl bg-white dark:bg-[#17141f] border border-[#f1ebff] dark:border-[#2b2438] p-5 shadow-2xl space-y-4"
          >
            <h3 className="text-sm font-bold text-[#1c192c] dark:text-[#f4eeff]">
              Xác nhận hủy yêu cầu {cancelTarget.code}
            </h3>
            <p className="text-xs text-[#635a72] dark:text-[#a9a0b2]">
              Số tiền <strong className="text-[#1c192c] dark:text-[#f4eeff]">{formatVnd(cancelTarget.amount)}</strong> đang tạm giữ sẽ được hoàn trả lập tức vào số dư khả dụng của ví bạn.
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                disabled={canceling}
                onClick={() => setCancelTarget(null)}
                className="px-3.5 py-2 rounded-xl border border-[#e5daf7] dark:border-[#342c44] text-xs font-semibold text-[#635a72] cursor-pointer"
              >
                Quay lại
              </button>
              <button
                type="button"
                disabled={canceling}
                onClick={handleConfirmCancel}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
              >
                {canceling ? 'Đang hủy...' : 'Xác nhận hủy yêu cầu'}
              </button>
            </div>
          </div>
        </div>
      )}

      <TeacherPayoutDetailModal
        payoutId={selectedPayoutId}
        onClose={() => setSelectedPayoutId(null)}
        onCanceled={() => {
          void fetchPayouts();
          onPayoutMutated?.();
        }}
      />
    </div>
  );
}
