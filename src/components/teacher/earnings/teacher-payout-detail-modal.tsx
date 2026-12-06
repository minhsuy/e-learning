'use client';

import React, { useEffect, useState } from 'react';
import {
  X,
  Building2,
  Layers,
  AlertTriangle,
  RefreshCw,
  ExternalLink,
  Ban,
} from 'lucide-react';
import {
  extractCommissionApiError,
  formatCommissionDateTime,
  getLedgerEntryTypeLabel,
  NormalizedCommissionError,
} from '@/lib/commission-earnings';
import { getPayoutStatusMeta } from '@/lib/teacher-payout';
import { toast } from '@/lib/toast';
import { formatVnd, isNegativeVnd, isPositiveVnd } from '@/lib/vndCurrency';
import { teacherPayoutService } from '@/services/teacher-payout.service';
import { TeacherPayoutDetailData } from '@/types/teacher-payout';

interface TeacherPayoutDetailModalProps {
  payoutId: string | null;
  onClose: () => void;
  onCanceled?: () => void;
}

export function TeacherPayoutDetailModal({
  payoutId,
  onClose,
  onCanceled,
}: TeacherPayoutDetailModalProps) {
  const [data, setData] = useState<TeacherPayoutDetailData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<NormalizedCommissionError | null>(null);
  const [retryKey, setRetryKey] = useState(0);

  const [confirmCancel, setConfirmCancel] = useState(false);
  const [canceling, setCanceling] = useState(false);
  const [cancelError, setCancelError] = useState<NormalizedCommissionError | null>(null);

  useEffect(() => {
    if (!payoutId) return;
    const controller = new AbortController();

    void Promise.resolve().then(async () => {
      if (controller.signal.aborted) return;
      setLoading(true);
      setError(null);
      setData(null);
      setConfirmCancel(false);
      setCancelError(null);
      try {
        const res = await teacherPayoutService.getTeacherPayoutById(payoutId, {
          signal: controller.signal,
        });
        if (!controller.signal.aborted) setData(res.data);
      } catch (err) {
        if ((err as { name?: string })?.name === 'AbortError') return;
        if (!controller.signal.aborted) {
          setError(extractCommissionApiError(err, 'Không thể tải chi tiết yêu cầu rút tiền.'));
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    });

    return () => controller.abort();
  }, [payoutId, retryKey]);

  if (!payoutId) return null;

  const handleCancelPayout = async () => {
    setCanceling(true);
    setCancelError(null);
    try {
      await teacherPayoutService.cancelTeacherPayout(payoutId);
      toast.success('Đã hủy yêu cầu rút tiền và hoàn trả số dư khả dụng về ví!');
      setConfirmCancel(false);
      setRetryKey((k) => k + 1);
      onCanceled?.();
    } catch (err) {
      const normalized = extractCommissionApiError(err, 'Không thể hủy yêu cầu rút tiền.');
      setCancelError(normalized);
      toast.error(normalized.message);
    } finally {
      setCanceling(false);
    }
  };

  const statusMeta = data ? getPayoutStatusMeta(data.payout.status) : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-end bg-black/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Chi tiết yêu cầu rút tiền"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl h-full bg-white dark:bg-[#17141f] shadow-2xl border-l border-[#f1ebff] dark:border-[#2b2438] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#f1ebff] dark:border-[#2b2438] flex items-center justify-between gap-3">
          <div>
            <h3 className="text-base font-bold text-[#1c192c] dark:text-[#f4eeff]">
              Chi tiết yêu cầu rút tiền {data ? `— ${data.payout.code}` : ''}
            </h3>
            <p className="text-[11px] font-mono text-[#7c7483] dark:text-[#968e9e] mt-0.5">
              ID: {payoutId}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Đóng"
            className="p-2 rounded-xl text-[#635a72] hover:bg-[#f7f1ff] dark:hover:bg-[#221d2d] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-5">
          {loading && (
            <div className="space-y-4 animate-pulse">
              <div className="h-28 rounded-2xl bg-[#f7f1ff] dark:bg-[#221d2d]" />
              <div className="h-32 rounded-2xl bg-[#f7f1ff] dark:bg-[#221d2d]" />
              <div className="h-36 rounded-2xl bg-[#f7f1ff] dark:bg-[#221d2d]" />
            </div>
          )}

          {error && (
            <div className="rounded-2xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-900/60 p-4 flex items-center justify-between gap-3">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="w-4 h-4 text-rose-600 dark:text-rose-400 shrink-0 mt-0.5" />
                <p className="text-xs text-rose-800 dark:text-rose-200">{error.message}</p>
              </div>
              <button
                type="button"
                onClick={() => setRetryKey((k) => k + 1)}
                className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                Thử lại
              </button>
            </div>
          )}

          {data && statusMeta && (
            <>
              {/* Amount & Status Summary */}
              <div className="rounded-2xl bg-[#fdfbff] dark:bg-[#1f1b29] border border-[#e5daf7] dark:border-[#342c44] p-4 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-[#635a72] dark:text-[#a9a0b2]">
                      Số tiền rút ({data.payout.code})
                    </p>
                    <p className="text-2xl font-extrabold text-[#7240b8] dark:text-[#c4a6ff] tabular-nums mt-0.5">
                      {formatVnd(data.payout.amount)}
                    </p>
                  </div>
                  <span
                    className={`px-2.5 py-1 rounded-full text-[11px] font-bold uppercase border ${statusMeta.badgeClass}`}
                  >
                    {statusMeta.label}
                  </span>
                </div>

                {/* Timestamps */}
                <div className="grid grid-cols-2 gap-2 pt-2 border-t border-[#f1ebff] dark:border-[#2b2438] text-[11px] text-[#635a72] dark:text-[#a9a0b2] tabular-nums">
                  <div>
                    Ngày tạo:{' '}
                    <strong className="text-[#1c192c] dark:text-[#f4eeff]">
                      {formatCommissionDateTime(data.payout.createdAt)}
                    </strong>
                  </div>
                  <div>
                    Ngày duyệt / xét:{' '}
                    <strong className="text-[#1c192c] dark:text-[#f4eeff]">
                      {formatCommissionDateTime(data.payout.reviewedAt)}
                    </strong>
                  </div>
                  <div>
                    Ngày giải ngân:{' '}
                    <strong className="text-emerald-700 dark:text-emerald-400">
                      {formatCommissionDateTime(data.payout.paidAt)}
                    </strong>
                  </div>
                  <div>
                    Ngày hủy:{' '}
                    <strong className="text-[#1c192c] dark:text-[#f4eeff]">
                      {formatCommissionDateTime(data.payout.canceledAt)}
                    </strong>
                  </div>
                </div>

                {data.payout.paymentReference && (
                  <div className="rounded-xl bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-800/50 p-3 text-xs space-y-1">
                    <p className="font-bold text-emerald-800 dark:text-emerald-300">
                      Mã giao dịch ngân hàng: <span className="font-mono">{data.payout.paymentReference}</span>
                    </p>
                    {data.payout.paymentProofUrl && (
                      <a
                        href={data.payout.paymentProofUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-emerald-700 dark:text-emerald-300 underline font-semibold"
                      >
                        <span>Xem chứng từ chuyển khoản</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                )}

                {data.payout.rejectionReason && (
                  <div className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/50 p-3 text-xs text-rose-800 dark:text-rose-200">
                    <p className="font-bold">Lý do từ chối từ Quản trị viên:</p>
                    <p className="mt-0.5">{data.payout.rejectionReason}</p>
                  </div>
                )}

                {(data.payout.teacherNote || data.payout.adminNote) && (
                  <div className="text-xs text-[#635a72] dark:text-[#a9a0b2] space-y-1 pt-2 border-t border-[#f1ebff] dark:border-[#2b2438]">
                    {data.payout.teacherNote && (
                      <p>
                        Ghi chú của bạn:{' '}
                        <strong className="text-[#1c192c] dark:text-[#f4eeff]">
                          {data.payout.teacherNote}
                        </strong>
                      </p>
                    )}
                    {data.payout.adminNote && (
                      <p>
                        Ghi chú Quản trị viên:{' '}
                        <strong className="text-[#1c192c] dark:text-[#f4eeff]">
                          {data.payout.adminNote}
                        </strong>
                      </p>
                    )}
                  </div>
                )}

                {/* Self-Cancel Action (STRICTLY when status === 'requested') */}
                {data.payout.status === 'requested' && (
                  <div className="pt-3 border-t border-[#f1ebff] dark:border-[#2b2438] space-y-2.5">
                    {cancelError && (
                      <div className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 p-2.5 text-xs text-rose-800 dark:text-rose-200">
                        {cancelError.message}
                      </div>
                    )}
                    {!confirmCancel ? (
                      <button
                        type="button"
                        onClick={() => setConfirmCancel(true)}
                        className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-rose-300 dark:border-rose-800 bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 hover:bg-rose-100 text-xs font-bold cursor-pointer"
                      >
                        <Ban className="w-3.5 h-3.5" />
                        Hủy yêu cầu rút tiền
                      </button>
                    ) : (
                      <div className="rounded-xl bg-amber-50 dark:bg-amber-950/40 border border-amber-200 dark:border-amber-800/50 p-3 space-y-2.5">
                        <p className="text-xs font-semibold text-amber-900 dark:text-amber-200">
                          Xác nhận hủy lệnh {data.payout.code}? Số tiền {formatVnd(data.payout.amount)} đang tạm giữ sẽ được hoàn ngay về số dư khả dụng của bạn.
                        </p>
                        <div className="flex items-center gap-2">
                          <button
                            type="button"
                            disabled={canceling}
                            onClick={handleCancelPayout}
                            className="px-3.5 py-1.5 rounded-lg bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
                          >
                            {canceling ? 'Đang hủy...' : 'Xác nhận hủy ngay'}
                          </button>
                          <button
                            type="button"
                            disabled={canceling}
                            onClick={() => setConfirmCancel(false)}
                            className="px-3 py-1.5 rounded-lg border border-[#e5daf7] dark:border-[#342c44] text-xs font-semibold text-[#635a72] dark:text-[#cdc3d4] cursor-pointer"
                          >
                            Quay lại
                          </button>
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Immutable Bank Destination Snapshot */}
              <div className="rounded-2xl bg-white dark:bg-[#1c1826] border border-[#f1ebff] dark:border-[#2b2438] p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Building2 className="w-4 h-4 text-[#7240b8] dark:text-[#a87ffb]" />
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#1c192c] dark:text-[#f4eeff]">
                    Thông tin tài khoản nhận (Bản chụp bất biến)
                  </h4>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <p className="text-[#7c7483]">Ngân hàng</p>
                    <p className="font-bold text-[#1c192c] dark:text-[#f4eeff] mt-0.5">
                      {data.payout.bankName}
                    </p>
                  </div>
                  <div>
                    <p className="text-[#7c7483]">Số tài khoản</p>
                    <p className="font-mono font-bold text-[#1c192c] dark:text-[#f4eeff] mt-0.5">
                      {data.payout.bankAccountNumber}
                    </p>
                  </div>
                  <div>
                    <p className="text-[#7c7483]">Chủ tài khoản</p>
                    <p className="font-bold text-[#1c192c] dark:text-[#f4eeff] mt-0.5">
                      {data.payout.bankAccountHolder}
                    </p>
                  </div>
                  <div>
                    <p className="text-[#7c7483]">Chi nhánh</p>
                    <p className="font-semibold text-[#1c192c] dark:text-[#f4eeff] mt-0.5">
                      {data.payout.bankBranch || '—'}
                    </p>
                  </div>
                </div>
              </div>

              {/* Linked Ledger Entries */}
              <div className="rounded-2xl bg-white dark:bg-[#1c1826] border border-[#f1ebff] dark:border-[#2b2438] p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Layers className="w-4 h-4 text-[#7240b8] dark:text-[#a87ffb]" />
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#1c192c] dark:text-[#f4eeff]">
                    Bút toán sổ cái gắn với lệnh rút ({data.ledgerEntries.length})
                  </h4>
                </div>
                {data.ledgerEntries.length === 0 ? (
                  <p className="text-xs text-[#7c7483]">Chưa có bút toán sổ cái nào.</p>
                ) : (
                  <div className="space-y-2.5">
                    {data.ledgerEntries.map((entry) => {
                      const meta = getLedgerEntryTypeLabel(entry.entryType);
                      return (
                        <div
                          key={entry.id}
                          className="rounded-xl border border-[#f1ebff] dark:border-[#2b2438] p-3 bg-[#fdfbff] dark:bg-[#17141f] text-xs space-y-1.5"
                        >
                          <div className="flex items-center justify-between gap-2 flex-wrap">
                            <span
                              className={`px-2 py-0.5 rounded-full text-[11px] font-bold border ${meta.badgeClass}`}
                            >
                              {meta.label}
                            </span>
                            <span className="text-[11px] text-[#7c7483] tabular-nums">
                              {formatCommissionDateTime(entry.createdAt)}
                            </span>
                          </div>
                          <div className="grid grid-cols-3 gap-2 pt-1 tabular-nums text-[11px]">
                            <div>
                              <span className="text-[#7c7483]">Available: </span>
                              <strong
                                className={
                                  isPositiveVnd(entry.availableDelta)
                                    ? 'text-emerald-700 dark:text-emerald-400'
                                    : isNegativeVnd(entry.availableDelta)
                                    ? 'text-rose-600 dark:text-rose-400'
                                    : 'text-[#7c7483]'
                                }
                              >
                                {formatVnd(entry.availableDelta, { showPlusSign: true })}
                              </strong>
                            </div>
                            <div>
                              <span className="text-[#7c7483]">Reserved: </span>
                              <strong
                                className={
                                  isPositiveVnd(entry.reservedDelta)
                                    ? 'text-[#7240b8] dark:text-[#c4a6ff]'
                                    : isNegativeVnd(entry.reservedDelta)
                                    ? 'text-rose-600 dark:text-rose-400'
                                    : 'text-[#7c7483]'
                                }
                              >
                                {formatVnd(entry.reservedDelta, { showPlusSign: true })}
                              </strong>
                            </div>
                            <div>
                              <span className="text-[#7c7483]">Paid Out: </span>
                              <strong
                                className={
                                  isPositiveVnd(entry.paidOutDelta)
                                    ? 'text-emerald-700 dark:text-emerald-400'
                                    : 'text-[#7c7483]'
                                }
                              >
                                {formatVnd(entry.paidOutDelta, { showPlusSign: true })}
                              </strong>
                            </div>
                          </div>
                          {entry.reason && (
                            <p className="text-[11px] text-[#635a72] dark:text-[#a9a0b2]">
                              {entry.reason}
                            </p>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
