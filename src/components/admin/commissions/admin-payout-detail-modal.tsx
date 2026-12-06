'use client';

import React, { useEffect, useState } from 'react';
import {
  X,
  Building2,
  Layers,
  AlertTriangle,
  RefreshCw,
  ExternalLink,
  CheckCircle2,
  XCircle,
  Banknote,
  User,
} from 'lucide-react';
import {
  extractCommissionApiError,
  formatCommissionDateTime,
  getLedgerEntryTypeLabel,
  NormalizedCommissionError,
} from '@/lib/commission-earnings';
import { getPayoutStatusMeta, isValidHttpUrl } from '@/lib/teacher-payout';
import { toast } from '@/lib/toast';
import { formatVnd, isNegativeVnd, isPositiveVnd } from '@/lib/vndCurrency';
import { adminPayoutService } from '@/services/admin-payout.service';
import { AdminPayoutDetailData } from '@/types/teacher-payout';

export type AdminPayoutActionMode = 'none' | 'approve' | 'reject' | 'mark-paid';

interface AdminPayoutDetailModalProps {
  payoutId: string | null;
  initialAction?: AdminPayoutActionMode;
  onClose: () => void;
  onMutated?: () => void;
}

export function AdminPayoutDetailModal({
  payoutId,
  initialAction = 'none',
  onClose,
  onMutated,
}: AdminPayoutDetailModalProps) {
  const [data, setData] = useState<AdminPayoutDetailData | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<NormalizedCommissionError | null>(null);
  const [retryKey, setRetryKey] = useState(0);

  // Active review/disbursement form mode
  const [actionMode, setActionMode] = useState<AdminPayoutActionMode>(initialAction);
  const [adminNote, setAdminNote] = useState('');
  const [rejectionReason, setRejectionReason] = useState('');
  const [paymentReference, setPaymentReference] = useState('');
  const [paymentProofUrl, setPaymentProofUrl] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [mutationError, setMutationError] = useState<NormalizedCommissionError | null>(null);

  useEffect(() => {
    if (!payoutId) return;
    const controller = new AbortController();

    void Promise.resolve().then(async () => {
      if (controller.signal.aborted) return;
      setLoading(true);
      setError(null);
      setData(null);
      setMutationError(null);
      try {
        const res = await adminPayoutService.getAdminPayoutById(payoutId, {
          signal: controller.signal,
        });
        if (!controller.signal.aborted) setData(res.data);
      } catch (err) {
        if ((err as { name?: string })?.name === 'AbortError') return;
        if (!controller.signal.aborted) {
          setError(extractCommissionApiError(err, 'Không thể tải chi tiết lệnh rút tiền.'));
        }
      } finally {
        if (!controller.signal.aborted) setLoading(false);
      }
    });

    return () => controller.abort();
  }, [payoutId, retryKey]);

  if (!payoutId) return null;

  const status = data?.payout.status;
  const canApprove = status === 'requested';
  const canReject = status === 'requested' || status === 'approved';
  const canMarkPaid = status === 'requested' || status === 'approved';

  const resetActionForms = () => {
    setActionMode('none');
    setAdminNote('');
    setRejectionReason('');
    setPaymentReference('');
    setPaymentProofUrl('');
    setMutationError(null);
  };

  const handleApprove = async (e: React.FormEvent) => {
    e.preventDefault();
    setSubmitting(true);
    setMutationError(null);
    try {
      await adminPayoutService.approveAdminPayout(payoutId, {
        adminNote: adminNote.trim() || undefined,
      });
      toast.success('Đã phê duyệt lệnh rút tiền! Số dư vẫn đang được tạm giữ chờ chuyển khoản.');
      resetActionForms();
      setRetryKey((k) => k + 1);
      onMutated?.();
    } catch (err) {
      const normalized = extractCommissionApiError(err, 'Không thể phê duyệt lệnh rút tiền.');
      setMutationError(normalized);
      toast.error(normalized.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleReject = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!rejectionReason.trim()) {
      setMutationError({
        statusCode: 400,
        message: 'Vui lòng nhập lý do từ chối bắt buộc.',
      });
      return;
    }
    setSubmitting(true);
    setMutationError(null);
    try {
      await adminPayoutService.rejectAdminPayout(payoutId, {
        rejectionReason: rejectionReason.trim(),
        adminNote: adminNote.trim() || undefined,
      });
      toast.success('Đã từ chối lệnh rút tiền và hoàn trả số dư về ví khả dụng của Giảng viên.');
      resetActionForms();
      setRetryKey((k) => k + 1);
      onMutated?.();
    } catch (err) {
      const normalized = extractCommissionApiError(err, 'Không thể từ chối lệnh rút tiền.');
      setMutationError(normalized);
      toast.error(normalized.message);
    } finally {
      setSubmitting(false);
    }
  };

  const handleMarkPaid = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!paymentReference.trim()) {
      setMutationError({
        statusCode: 400,
        errorCode: 'PAYMENT_REFERENCE_REQUIRED',
        message: 'Vui lòng nhập mã giao dịch chuyển khoản ngân hàng (ví dụ: FT26326000888999).',
      });
      return;
    }
    if (paymentProofUrl.trim() && !isValidHttpUrl(paymentProofUrl)) {
      setMutationError({
        statusCode: 400,
        message: 'Đường dẫn chứng từ (paymentProofUrl) phải là URL http(s) hợp lệ.',
      });
      return;
    }

    setSubmitting(true);
    setMutationError(null);
    try {
      await adminPayoutService.markAdminPayoutPaid(payoutId, {
        paymentReference: paymentReference.trim(),
        paymentProofUrl: paymentProofUrl.trim() || undefined,
        adminNote: adminNote.trim() || undefined,
      });
      toast.success('Đã xác nhận giải ngân thành công và ghi sổ PAYOUT_PAID!');
      resetActionForms();
      setRetryKey((k) => k + 1);
      onMutated?.();
    } catch (err) {
      const normalized = extractCommissionApiError(
        err,
        'Không thể xác nhận đã chi trả lệnh rút tiền.'
      );
      setMutationError(normalized);
      toast.error(normalized.message);
    } finally {
      setSubmitting(false);
    }
  };

  const statusMeta = data ? getPayoutStatusMeta(data.payout.status) : null;

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-end bg-black/50 backdrop-blur-xs"
      role="dialog"
      aria-modal="true"
      aria-label="Chi tiết & Xử lý lệnh rút tiền (Admin)"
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
              Xử lý & Kiểm toán lệnh rút tiền {data ? `— ${data.payout.code}` : ''}
            </h3>
            <p className="text-[11px] font-mono text-[#7c7483] dark:text-[#968e9e] mt-0.5">
              Payout ID: {payoutId}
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
              <div className="h-32 rounded-2xl bg-[#f7f1ff] dark:bg-[#221d2d]" />
              <div className="h-28 rounded-2xl bg-[#f7f1ff] dark:bg-[#221d2d]" />
              <div className="h-40 rounded-2xl bg-[#f7f1ff] dark:bg-[#221d2d]" />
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
              {/* Amount, Status & Admin Action Buttons */}
              <div className="rounded-2xl bg-[#fdfbff] dark:bg-[#1f1b29] border border-[#e5daf7] dark:border-[#342c44] p-4 space-y-3">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <p className="text-xs font-semibold text-[#635a72] dark:text-[#a9a0b2]">
                      Số tiền giải ngân ({data.payout.code})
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

                {/* Action Selector Toolbar */}
                {(canApprove || canReject || canMarkPaid) && (
                  <div className="flex flex-wrap items-center gap-2 pt-2 border-t border-[#f1ebff] dark:border-[#2b2438]">
                    {canApprove && (
                      <button
                        type="button"
                        onClick={() => {
                          setMutationError(null);
                          setActionMode(actionMode === 'approve' ? 'none' : 'approve');
                        }}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                          actionMode === 'approve'
                            ? 'bg-sky-700 text-white'
                            : 'bg-sky-600 hover:bg-sky-700 text-white'
                        }`}
                      >
                        <CheckCircle2 className="w-3.5 h-3.5" />
                        Duyệt lệnh (Approve)
                      </button>
                    )}

                    {canMarkPaid && (
                      <button
                        type="button"
                        onClick={() => {
                          setMutationError(null);
                          setActionMode(actionMode === 'mark-paid' ? 'none' : 'mark-paid');
                        }}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                          actionMode === 'mark-paid'
                            ? 'bg-emerald-700 text-white'
                            : 'bg-emerald-600 hover:bg-emerald-700 text-white'
                        }`}
                      >
                        <Banknote className="w-3.5 h-3.5" />
                        Xác nhận đã chuyển khoản (Mark Paid)
                      </button>
                    )}

                    {canReject && (
                      <button
                        type="button"
                        onClick={() => {
                          setMutationError(null);
                          setActionMode(actionMode === 'reject' ? 'none' : 'reject');
                        }}
                        className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-bold transition-colors cursor-pointer ${
                          actionMode === 'reject'
                            ? 'bg-rose-700 text-white'
                            : 'bg-rose-50 dark:bg-rose-950/50 text-rose-700 dark:text-rose-300 border border-rose-300 dark:border-rose-800 hover:bg-rose-100'
                        }`}
                      >
                        <XCircle className="w-3.5 h-3.5" />
                        Từ chối (Reject)
                      </button>
                    )}
                  </div>
                )}

                {/* Inline Approve Form */}
                {actionMode === 'approve' && canApprove && (
                  <form
                    onSubmit={handleApprove}
                    className="rounded-xl bg-sky-50 dark:bg-sky-950/30 border border-sky-200 dark:border-sky-800/60 p-4 space-y-3"
                  >
                    <p className="text-xs font-bold text-sky-900 dark:text-sky-200">
                      Phê duyệt trước khi chuyển khoản (REQUESTED → APPROVED)
                    </p>
                    <p className="text-[11px] text-sky-800 dark:text-sky-300">
                      Sau khi duyệt, Giảng viên sẽ không thể tự hủy lệnh. Số tiền {formatVnd(data.payout.amount)} vẫn giữ nguyên trong quỹ Reserved chờ bạn xác nhận mã chuyển khoản.
                    </p>
                    {mutationError && (
                      <p className="text-xs font-semibold text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/50 p-2.5 rounded-lg border border-rose-200">
                        {mutationError.errorCode ? `[${mutationError.errorCode}] ` : ''}
                        {mutationError.message}
                      </p>
                    )}
                    <div>
                      <label className="block text-[11px] font-semibold text-[#1c192c] dark:text-[#f4eeff] mb-1">
                        Ghi chú nội bộ của Admin (tuỳ chọn)
                      </label>
                      <input
                        type="text"
                        maxLength={500}
                        value={adminNote}
                        onChange={(e) => setAdminNote(e.target.value)}
                        placeholder="Ví dụ: Đã kiểm tra thông tin tài khoản, chuyển sang kế toán..."
                        className="w-full h-9 px-3 rounded-xl border border-[#e5daf7] dark:border-[#342c44] bg-white dark:bg-[#17141f] text-xs"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="submit"
                        disabled={submitting}
                        className="px-4 py-2 rounded-xl bg-sky-600 hover:bg-sky-700 disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
                      >
                        {submitting ? 'Đang duyệt...' : 'Xác nhận phê duyệt'}
                      </button>
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={resetActionForms}
                        className="px-3 py-2 rounded-xl border border-[#e5daf7] dark:border-[#342c44] text-xs font-semibold text-[#635a72] cursor-pointer"
                      >
                        Hủy
                      </button>
                    </div>
                  </form>
                )}

                {/* Inline Reject Form */}
                {actionMode === 'reject' && canReject && (
                  <form
                    onSubmit={handleReject}
                    className="rounded-xl bg-rose-50 dark:bg-rose-950/30 border border-rose-200 dark:border-rose-800/60 p-4 space-y-3"
                  >
                    <p className="text-xs font-bold text-rose-900 dark:text-rose-200">
                      Từ chối lệnh rút tiền & Hoàn trả số dư (PAYOUT_RELEASED)
                    </p>
                    <p className="text-[11px] text-rose-800 dark:text-rose-300 font-medium">
                      Cảnh báo: Thao tác này sẽ đóng lệnh ở trạng thái REJECTED và hoàn trả ngay{' '}
                      <strong>{formatVnd(data.payout.amount)}</strong> từ quỹ tạm giữ (Reserved) về số dư khả dụng (Available) của Giảng viên.
                    </p>
                    {mutationError && (
                      <p className="text-xs font-semibold text-rose-700 dark:text-rose-300 bg-white/80 dark:bg-rose-950/60 p-2.5 rounded-lg border border-rose-300">
                        {mutationError.errorCode ? `[${mutationError.errorCode}] ` : ''}
                        {mutationError.message}
                      </p>
                    )}
                    <div>
                      <label className="block text-[11px] font-semibold text-[#1c192c] dark:text-[#f4eeff] mb-1">
                        Lý do từ chối (Bắt buộc — hiển thị cho Giảng viên) <span className="text-rose-500">*</span>
                      </label>
                      <textarea
                        rows={2}
                        required
                        maxLength={500}
                        value={rejectionReason}
                        onChange={(e) => setRejectionReason(e.target.value)}
                        placeholder="Ví dụ: Tên chủ tài khoản không khớp với số tài khoản ngân hàng..."
                        className="w-full p-2.5 rounded-xl border border-rose-300 dark:border-rose-800 bg-white dark:bg-[#17141f] text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#1c192c] dark:text-[#f4eeff] mb-1">
                        Ghi chú nội bộ của Admin (tuỳ chọn)
                      </label>
                      <input
                        type="text"
                        maxLength={500}
                        value={adminNote}
                        onChange={(e) => setAdminNote(e.target.value)}
                        placeholder="Ghi chú kiểm toán nội bộ..."
                        className="w-full h-9 px-3 rounded-xl border border-[#e5daf7] dark:border-[#342c44] bg-white dark:bg-[#17141f] text-xs"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="submit"
                        disabled={submitting}
                        className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
                      >
                        {submitting ? 'Đang từ chối...' : 'Xác nhận Từ chối & Hoàn tiền'}
                      </button>
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={resetActionForms}
                        className="px-3 py-2 rounded-xl border border-[#e5daf7] dark:border-[#342c44] text-xs font-semibold text-[#635a72] cursor-pointer"
                      >
                        Hủy
                      </button>
                    </div>
                  </form>
                )}

                {/* Inline Mark Paid Form */}
                {actionMode === 'mark-paid' && canMarkPaid && (
                  <form
                    onSubmit={handleMarkPaid}
                    className="rounded-xl bg-emerald-50 dark:bg-emerald-950/30 border border-emerald-200 dark:border-emerald-800/60 p-4 space-y-3"
                  >
                    <p className="text-xs font-bold text-emerald-900 dark:text-emerald-200">
                      Xác nhận đã chuyển khoản ngân hàng (Mark as Paid → PAYOUT_PAID)
                    </p>
                    <p className="text-[11px] text-emerald-800 dark:text-emerald-300">
                      Bắt buộc nhập mã giao dịch ngân hàng duy nhất (paymentReference). Hệ thống sẽ trừ Reserved và cộng Paid Out đúng {formatVnd(data.payout.amount)}.
                    </p>
                    {mutationError && (
                      <div className="text-xs font-semibold text-rose-800 dark:text-rose-200 bg-rose-50 dark:bg-rose-950/60 p-3 rounded-lg border border-rose-300 dark:border-rose-800 flex items-start gap-2">
                        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
                        <div>
                          <p className="font-bold">
                            {mutationError.errorCode === 'DUPLICATE_PAYMENT_REFERENCE'
                              ? 'Trùng mã giao dịch ngân hàng (409 DUPLICATE_PAYMENT_REFERENCE)'
                              : mutationError.errorCode
                              ? `[${mutationError.errorCode}] Lỗi xác nhận giải ngân`
                              : 'Không thể xác nhận đã chi trả'}
                          </p>
                          <p className="mt-0.5 font-normal">{mutationError.message}</p>
                        </div>
                      </div>
                    )}
                    <div>
                      <label className="block text-[11px] font-semibold text-[#1c192c] dark:text-[#f4eeff] mb-1">
                        Mã giao dịch ngân hàng (paymentReference) <span className="text-rose-500">*</span>
                      </label>
                      <input
                        type="text"
                        required
                        maxLength={128}
                        value={paymentReference}
                        onChange={(e) => {
                          setPaymentReference(e.target.value);
                          if (mutationError) setMutationError(null);
                        }}
                        placeholder="Ví dụ: FT26326000888999"
                        className="w-full h-9 px-3 rounded-xl border border-emerald-300 dark:border-emerald-800 bg-white dark:bg-[#17141f] text-xs font-mono font-bold"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#1c192c] dark:text-[#f4eeff] mb-1">
                        URL ảnh chụp ủy nhiệm chi / chứng từ (tuỳ chọn, http/https)
                      </label>
                      <input
                        type="url"
                        maxLength={2048}
                        value={paymentProofUrl}
                        onChange={(e) => setPaymentProofUrl(e.target.value)}
                        placeholder="https://cdn.tmdemy.vn/payouts/ft26326000888999.png"
                        className="w-full h-9 px-3 rounded-xl border border-[#e5daf7] dark:border-[#342c44] bg-white dark:bg-[#17141f] text-xs"
                      />
                    </div>
                    <div>
                      <label className="block text-[11px] font-semibold text-[#1c192c] dark:text-[#f4eeff] mb-1">
                        Ghi chú Admin (tuỳ chọn)
                      </label>
                      <input
                        type="text"
                        maxLength={500}
                        value={adminNote}
                        onChange={(e) => setAdminNote(e.target.value)}
                        placeholder="Chuyển khoản qua tài khoản doanh nghiệp..."
                        className="w-full h-9 px-3 rounded-xl border border-[#e5daf7] dark:border-[#342c44] bg-white dark:bg-[#17141f] text-xs"
                      />
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="submit"
                        disabled={submitting}
                        className="px-4 py-2 rounded-xl bg-emerald-600 hover:bg-emerald-700 disabled:opacity-50 text-white text-xs font-bold cursor-pointer"
                      >
                        {submitting ? 'Đang ghi nhận...' : 'Xác nhận Đã chi trả (PAID)'}
                      </button>
                      <button
                        type="button"
                        disabled={submitting}
                        onClick={resetActionForms}
                        className="px-3 py-2 rounded-xl border border-[#e5daf7] dark:border-[#342c44] text-xs font-semibold text-[#635a72] cursor-pointer"
                      >
                        Hủy
                      </button>
                    </div>
                  </form>
                )}

                {/* Existing Evidence / Rejection / Notes */}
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
                        <span>Mở chứng từ chuyển khoản</span>
                        <ExternalLink className="w-3.5 h-3.5" />
                      </a>
                    )}
                  </div>
                )}

                {data.payout.rejectionReason && (
                  <div className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/50 p-3 text-xs text-rose-800 dark:text-rose-200">
                    <p className="font-bold">Lý do từ chối:</p>
                    <p className="mt-0.5">{data.payout.rejectionReason}</p>
                  </div>
                )}

                {(data.payout.teacherNote || data.payout.adminNote) && (
                  <div className="text-xs text-[#635a72] dark:text-[#a9a0b2] space-y-1 pt-2 border-t border-[#f1ebff] dark:border-[#2b2438]">
                    {data.payout.teacherNote && (
                      <p>
                        Ghi chú Giảng viên:{' '}
                        <strong className="text-[#1c192c] dark:text-[#f4eeff]">
                          {data.payout.teacherNote}
                        </strong>
                      </p>
                    )}
                    {data.payout.adminNote && (
                      <p>
                        Ghi chú Admin:{' '}
                        <strong className="text-[#1c192c] dark:text-[#f4eeff]">
                          {data.payout.adminNote}
                        </strong>
                      </p>
                    )}
                  </div>
                )}
              </div>

              {/* Teacher & Admin Audit Trail */}
              <div className="rounded-2xl bg-white dark:bg-[#1c1826] border border-[#f1ebff] dark:border-[#2b2438] p-4 space-y-3">
                <div className="flex items-center gap-2">
                  <User className="w-4 h-4 text-[#7240b8] dark:text-[#a87ffb]" />
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#1c192c] dark:text-[#f4eeff]">
                    Thông tin Giảng viên & Nhật ký xử lý
                  </h4>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <p className="text-[#7c7483]">Giảng viên</p>
                    <p className="font-bold text-[#1c192c] dark:text-[#f4eeff]">
                      {data.teacher
                        ? `${data.teacher.username} (${data.teacher.email})`
                        : data.payout.teacherId}
                    </p>
                    {data.teacher && (
                      <span className="text-[10px] font-bold uppercase text-[#7c7483]">
                        Trạng thái: {data.teacher.status}
                      </span>
                    )}
                  </div>
                  <div>
                    <p className="text-[#7c7483]">Ngày tạo lệnh</p>
                    <p className="font-semibold text-[#1c192c] dark:text-[#f4eeff] tabular-nums">
                      {formatCommissionDateTime(data.payout.createdAt)}
                    </p>
                  </div>
                  <div>
                    <p className="text-[#7c7483]">Người duyệt / từ chối (reviewedByAdmin)</p>
                    <p className="font-semibold text-[#1c192c] dark:text-[#f4eeff]">
                      {data.reviewedByAdmin
                        ? `${data.reviewedByAdmin.username} (${data.reviewedByAdmin.email})`
                        : '—'}
                    </p>
                    {data.payout.reviewedAt && (
                      <p className="text-[11px] text-[#7c7483] tabular-nums">
                        {formatCommissionDateTime(data.payout.reviewedAt)}
                      </p>
                    )}
                  </div>
                  <div>
                    <p className="text-[#7c7483]">Người xác nhận chi trả (paidByAdmin)</p>
                    <p className="font-semibold text-emerald-700 dark:text-emerald-400">
                      {data.paidByAdmin
                        ? `${data.paidByAdmin.username} (${data.paidByAdmin.email})`
                        : '—'}
                    </p>
                    {data.payout.paidAt && (
                      <p className="text-[11px] text-[#7c7483] tabular-nums">
                        {formatCommissionDateTime(data.payout.paidAt)}
                      </p>
                    )}
                  </div>
                </div>
              </div>

              {/* Full Bank Transfer Snapshot */}
              <div className="rounded-2xl bg-white dark:bg-[#1c1826] border border-[#f1ebff] dark:border-[#2b2438] p-4">
                <div className="flex items-center gap-2 mb-3">
                  <Building2 className="w-4 h-4 text-[#7240b8] dark:text-[#a87ffb]" />
                  <h4 className="text-xs font-bold uppercase tracking-wider text-[#1c192c] dark:text-[#f4eeff]">
                    Tài khoản ngân hàng nhận tiền (Bản chụp bất biến)
                  </h4>
                </div>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  <div>
                    <p className="text-[#7c7483]">Ngân hàng</p>
                    <p className="font-bold text-[#1c192c] dark:text-[#f4eeff]">
                      {data.payout.bankName}
                    </p>
                  </div>
                  <div>
                    <p className="text-[#7c7483]">Số tài khoản</p>
                    <p className="font-mono font-extrabold text-[#7240b8] dark:text-[#c4a6ff] select-all">
                      {data.payout.bankAccountNumber}
                    </p>
                  </div>
                  <div>
                    <p className="text-[#7c7483]">Chủ tài khoản</p>
                    <p className="font-bold text-[#1c192c] dark:text-[#f4eeff]">
                      {data.payout.bankAccountHolder}
                    </p>
                  </div>
                  <div>
                    <p className="text-[#7c7483]">Chi nhánh</p>
                    <p className="font-semibold text-[#1c192c] dark:text-[#f4eeff]">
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
                    Bút toán sổ cái liên kết ({data.ledgerEntries.length})
                  </h4>
                </div>
                <div className="space-y-2">
                  {data.ledgerEntries.map((entry) => {
                    const meta = getLedgerEntryTypeLabel(entry.entryType);
                    return (
                      <div
                        key={entry.id}
                        className="rounded-xl border border-[#f1ebff] dark:border-[#2b2438] p-3 bg-[#fdfbff] dark:bg-[#17141f] text-xs space-y-1"
                      >
                        <div className="flex items-center justify-between gap-2">
                          <span
                            className={`px-2 py-0.5 rounded-full text-[10px] font-bold border ${meta.badgeClass}`}
                          >
                            {meta.label}
                          </span>
                          <span className="text-[11px] text-[#7c7483] tabular-nums">
                            {formatCommissionDateTime(entry.createdAt)}
                          </span>
                        </div>
                        <div className="grid grid-cols-3 gap-2 tabular-nums text-[11px]">
                          <div>
                            Avail:{' '}
                            <strong
                              className={
                                isPositiveVnd(entry.availableDelta)
                                  ? 'text-emerald-700'
                                  : isNegativeVnd(entry.availableDelta)
                                  ? 'text-rose-600'
                                  : 'text-[#7c7483]'
                              }
                            >
                              {formatVnd(entry.availableDelta, { showPlusSign: true })}
                            </strong>
                          </div>
                          <div>
                            Res:{' '}
                            <strong
                              className={
                                isPositiveVnd(entry.reservedDelta)
                                  ? 'text-[#7240b8]'
                                  : isNegativeVnd(entry.reservedDelta)
                                  ? 'text-rose-600'
                                  : 'text-[#7c7483]'
                              }
                            >
                              {formatVnd(entry.reservedDelta, { showPlusSign: true })}
                            </strong>
                          </div>
                          <div>
                            Paid:{' '}
                            <strong
                              className={
                                isPositiveVnd(entry.paidOutDelta)
                                  ? 'text-emerald-700'
                                  : 'text-[#7c7483]'
                              }
                            >
                              {formatVnd(entry.paidOutDelta, { showPlusSign: true })}
                            </strong>
                          </div>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
