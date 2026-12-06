'use client';

import React, { useState } from 'react';
import { X, ArrowUpRight, AlertTriangle, Building2, CheckCircle2 } from 'lucide-react';
import {
  extractCommissionApiError,
  NormalizedCommissionError,
} from '@/lib/commission-earnings';
import {
  computeMaxWithdrawableVnd,
  sanitizeWholeVndInput,
  validatePayoutAmountBigInt,
} from '@/lib/teacher-payout';
import { toast } from '@/lib/toast';
import { formatVnd } from '@/lib/vndCurrency';
import { teacherPayoutService } from '@/services/teacher-payout.service';
import { TeacherPayoutItem } from '@/types/teacher-payout';

interface TeacherWithdrawalModalProps {
  open: boolean;
  availableBalance: string;
  minPayoutAmountVnd: string;
  maxPayoutAmountVnd: string;
  onClose: () => void;
  onSuccess: (payout: TeacherPayoutItem) => void;
}

export function TeacherWithdrawalModal({
  open,
  availableBalance,
  minPayoutAmountVnd,
  maxPayoutAmountVnd,
  onClose,
  onSuccess,
}: TeacherWithdrawalModalProps) {
  const [rawAmount, setRawAmount] = useState('');
  const [bankName, setBankName] = useState('');
  const [bankAccountNumber, setBankAccountNumber] = useState('');
  const [bankAccountHolder, setBankAccountHolder] = useState('');
  const [bankBranch, setBankBranch] = useState('');
  const [teacherNote, setTeacherNote] = useState('');

  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<NormalizedCommissionError | null>(null);

  if (!open) return null;

  const maxWithdrawable = computeMaxWithdrawableVnd(availableBalance, maxPayoutAmountVnd);
  const cleanedAmount = sanitizeWholeVndInput(rawAmount);
  const livePreview =
    cleanedAmount && /^[1-9]\d*$/.test(cleanedAmount) ? formatVnd(cleanedAmount) : null;

  const handleQuickMax = () => {
    if (maxWithdrawable !== '0') {
      setRawAmount(maxWithdrawable);
      setError(null);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const amountCheck = validatePayoutAmountBigInt({
      rawAmount: cleanedAmount,
      minPayoutAmountVnd,
      maxPayoutAmountVnd,
      availableBalanceVnd: availableBalance,
    });
    if (!amountCheck.valid || !amountCheck.canonicalAmount) {
      setError({ statusCode: 400, message: amountCheck.error || 'Số tiền rút không hợp lệ.' });
      return;
    }

    if (!bankName.trim()) {
      setError({ statusCode: 400, message: 'Vui lòng nhập tên ngân hàng nhận tiền.' });
      return;
    }
    if (!bankAccountNumber.trim()) {
      setError({ statusCode: 400, message: 'Vui lòng nhập số tài khoản ngân hàng.' });
      return;
    }
    if (!bankAccountHolder.trim()) {
      setError({ statusCode: 400, message: 'Vui lòng nhập tên chủ tài khoản ngân hàng.' });
      return;
    }

    setSubmitting(true);
    try {
      const res = await teacherPayoutService.createTeacherPayout({
        amount: amountCheck.canonicalAmount,
        bankName: bankName.trim(),
        bankAccountNumber: bankAccountNumber.trim(),
        bankAccountHolder: bankAccountHolder.trim(),
        bankBranch: bankBranch.trim() || undefined,
        teacherNote: teacherNote.trim() || undefined,
      });

      toast.success(`Đã gửi yêu cầu rút tiền ${res.data.payout.code} thành công!`);
      onSuccess(res.data.payout);
      onClose();
    } catch (err) {
      const normalized = extractCommissionApiError(err, 'Không thể gửi yêu cầu rút tiền.');
      setError(normalized);
      toast.error(normalized.message);
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/50 backdrop-blur-xs p-4"
      role="dialog"
      aria-modal="true"
      aria-label="Tạo yêu cầu rút tiền"
      onClick={() => !submitting && onClose()}
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-xl max-h-[92vh] rounded-2xl bg-white dark:bg-[#17141f] border border-[#f1ebff] dark:border-[#2b2438] shadow-2xl flex flex-col overflow-hidden"
      >
        {/* Header */}
        <div className="px-6 py-4 border-b border-[#f1ebff] dark:border-[#2b2438] flex items-center justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <span className="p-2 rounded-xl bg-[#f7f1ff] dark:bg-[#2b2438] text-[#7240b8] dark:text-[#a87ffb]">
              <ArrowUpRight className="w-5 h-5" />
            </span>
            <div>
              <h3 className="text-base font-bold text-[#1c192c] dark:text-[#f4eeff]">
                Yêu cầu rút tiền về tài khoản ngân hàng
              </h3>
              <p className="text-[11px] text-[#7c7483] dark:text-[#968e9e]">
                Số tiền sẽ được tạm khóa (Reserved) trên sổ cái cho tới khi Quản trị viên giải ngân.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            aria-label="Đóng"
            className="p-2 rounded-xl text-[#635a72] hover:bg-[#f7f1ff] dark:hover:bg-[#221d2d] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Body */}
        <div className="flex-1 overflow-y-auto p-6 space-y-4">
          {/* Authoritative Limits Strip */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
            <div className="rounded-xl bg-[#f7f1ff] dark:bg-[#2b2438] p-3">
              <p className="text-[10px] font-bold uppercase text-[#7240b8] dark:text-[#c4a6ff]">
                Số dư khả dụng
              </p>
              <p className="text-sm font-extrabold text-[#1c192c] dark:text-[#f4eeff] tabular-nums mt-0.5">
                {formatVnd(availableBalance)}
              </p>
            </div>
            <div className="rounded-xl bg-[#fdfbff] dark:bg-[#1f1b29] border border-[#f1ebff] dark:border-[#2b2438] p-3">
              <p className="text-[10px] font-semibold uppercase text-[#7c7483]">Rút tối thiểu</p>
              <p className="text-sm font-bold text-[#1c192c] dark:text-[#f4eeff] tabular-nums mt-0.5">
                {formatVnd(minPayoutAmountVnd)}
              </p>
            </div>
            <div className="rounded-xl bg-[#fdfbff] dark:bg-[#1f1b29] border border-[#f1ebff] dark:border-[#2b2438] p-3">
              <p className="text-[10px] font-semibold uppercase text-[#7c7483]">Rút tối đa / lần</p>
              <p className="text-sm font-bold text-[#1c192c] dark:text-[#f4eeff] tabular-nums mt-0.5">
                {formatVnd(maxPayoutAmountVnd)}
              </p>
            </div>
          </div>

          {error && (
            <div className="rounded-xl bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-800/60 p-3.5 text-xs text-rose-800 dark:text-rose-200 flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600 dark:text-rose-400" />
              <div>
                <p className="font-bold">
                  {error.errorCode ? `[${error.errorCode}] ` : ''}
                  Không thể tạo yêu cầu rút tiền
                </p>
                <p className="mt-0.5">{error.message}</p>
              </div>
            </div>
          )}

          {/* Amount Input */}
          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-semibold text-[#1c192c] dark:text-[#f4eeff]">
                Số tiền muốn rút (VND nguyên) <span className="text-rose-500">*</span>
              </label>
              <button
                type="button"
                onClick={handleQuickMax}
                className="text-[11px] font-bold text-[#7240b8] dark:text-[#c4a6ff] hover:underline cursor-pointer"
              >
                Rút tối đa ({formatVnd(maxWithdrawable)})
              </button>
            </div>
            <input
              type="text"
              inputMode="numeric"
              required
              value={rawAmount}
              onChange={(e) => {
                setRawAmount(e.target.value);
                if (error) setError(null);
              }}
              placeholder="Ví dụ: 200000"
              className="w-full h-10 px-3 rounded-xl border border-[#e5daf7] dark:border-[#342c44] bg-[#fdfbff] dark:bg-[#1f1b29] text-sm font-bold tabular-nums text-[#1c192c] dark:text-[#f4eeff]"
            />
            {livePreview && (
              <p className="text-[11px] text-emerald-700 dark:text-emerald-400 font-semibold mt-1 tabular-nums flex items-center gap-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Số tiền gửi đi: {livePreview}
              </p>
            )}
          </div>

          {/* Bank Destination Snapshot */}
          <div className="rounded-xl border border-[#f1ebff] dark:border-[#2b2438] bg-[#fdfbff] dark:bg-[#1c1826] p-4 space-y-3">
            <div className="flex items-center gap-2 text-xs font-bold text-[#1c192c] dark:text-[#f4eeff]">
              <Building2 className="w-4 h-4 text-[#7240b8] dark:text-[#a87ffb]" />
              <span>Thông tin tài khoản ngân hàng nhận tiền (lưu bất biến theo lệnh)</span>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label className="block text-[11px] font-semibold text-[#4b4452] dark:text-[#cdc3d4] mb-1">
                  Tên ngân hàng <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={bankName}
                  onChange={(e) => setBankName(e.target.value)}
                  placeholder="Vietcombank, Techcombank, MB..."
                  className="w-full h-9 px-3 rounded-xl border border-[#e5daf7] dark:border-[#342c44] bg-white dark:bg-[#17141f] text-xs"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#4b4452] dark:text-[#cdc3d4] mb-1">
                  Số tài khoản <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  maxLength={50}
                  value={bankAccountNumber}
                  onChange={(e) => setBankAccountNumber(e.target.value)}
                  placeholder="0123456789"
                  className="w-full h-9 px-3 rounded-xl border border-[#e5daf7] dark:border-[#342c44] bg-white dark:bg-[#17141f] text-xs font-mono"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#4b4452] dark:text-[#cdc3d4] mb-1">
                  Tên chủ tài khoản <span className="text-rose-500">*</span>
                </label>
                <input
                  type="text"
                  required
                  maxLength={120}
                  value={bankAccountHolder}
                  onChange={(e) => setBankAccountHolder(e.target.value)}
                  placeholder="NGUYEN VAN A"
                  className="w-full h-9 px-3 rounded-xl border border-[#e5daf7] dark:border-[#342c44] bg-white dark:bg-[#17141f] text-xs uppercase"
                />
              </div>

              <div>
                <label className="block text-[11px] font-semibold text-[#4b4452] dark:text-[#cdc3d4] mb-1">
                  Chi nhánh (tuỳ chọn)
                </label>
                <input
                  type="text"
                  maxLength={120}
                  value={bankBranch}
                  onChange={(e) => setBankBranch(e.target.value)}
                  placeholder="Hà Nội / TP.HCM..."
                  className="w-full h-9 px-3 rounded-xl border border-[#e5daf7] dark:border-[#342c44] bg-white dark:bg-[#17141f] text-xs"
                />
              </div>
            </div>
          </div>

          {/* Optional Teacher Note */}
          <div>
            <label className="block text-xs font-semibold text-[#1c192c] dark:text-[#f4eeff] mb-1">
              Ghi chú gửi Quản trị viên (tuỳ chọn)
            </label>
            <textarea
              rows={2}
              maxLength={500}
              value={teacherNote}
              onChange={(e) => setTeacherNote(e.target.value)}
              placeholder="Ví dụ: Rút thu nhập tháng 11..."
              className="w-full p-3 rounded-xl border border-[#e5daf7] dark:border-[#342c44] bg-[#fdfbff] dark:bg-[#1f1b29] text-xs"
            />
          </div>
        </div>

        {/* Footer */}
        <div className="px-6 py-4 border-t border-[#f1ebff] dark:border-[#2b2438] flex items-center justify-end gap-2.5 bg-[#fdfbff] dark:bg-[#1c1826]">
          <button
            type="button"
            disabled={submitting}
            onClick={onClose}
            className="px-4 py-2 rounded-xl border border-[#e5daf7] dark:border-[#342c44] text-xs font-semibold text-[#635a72] dark:text-[#cdc3d4] cursor-pointer"
          >
            Hủy
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-1.5 px-5 py-2 rounded-xl bg-[#7240b8] hover:bg-[#5e3299] disabled:opacity-50 text-white text-xs font-bold transition-colors cursor-pointer"
          >
            <ArrowUpRight className="w-4 h-4" />
            {submitting ? 'Đang gửi yêu cầu...' : 'Xác nhận gửi yêu cầu rút tiền'}
          </button>
        </div>
      </form>
    </div>
  );
}
