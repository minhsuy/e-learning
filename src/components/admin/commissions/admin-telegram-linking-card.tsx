'use client';

import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  BellRing,
  Calendar,
  Check,
  CheckCircle2,
  Clock,
  Copy,
  ExternalLink,
  Loader2,
  RefreshCw,
  ShieldCheck,
  Trash2,
  Unlink,
  X,
} from 'lucide-react';
import { TelegramIcon } from '@/components/teacher/telegram/telegram-icon';
import { formatCommissionDateTime } from '@/lib/commission-earnings';
import { toast } from '@/lib/toast';
import { adminTelegramService } from '@/services/admin-telegram.service';
import { AppApiError } from '@/types/api';
import {
  TeacherTelegramLinkTokenData,
  TeacherTelegramStatusData,
  TelegramAccount,
} from '@/types/telegram';

function getRemainingSeconds(expiresAt?: string): number {
  if (!expiresAt) return 15 * 60;
  const diffMs = new Date(expiresAt).getTime() - Date.now();
  return Math.max(0, Math.floor(diffMs / 1000));
}

function formatAdminTelegramIdentity(account: TelegramAccount | null | undefined): string {
  if (!account) return 'Đã liên kết';
  if (account.telegramUsername) {
    return `@${account.telegramUsername} / ID: ${account.telegramUserId}`;
  }
  if (account.telegramFirstName) {
    return `${account.telegramFirstName} / ID: ${account.telegramUserId}`;
  }
  return `ID: ${account.telegramUserId}`;
}

interface AdminTelegramLinkModalProps {
  linkData: TeacherTelegramLinkTokenData;
  isGeneratingToken: boolean;
  onClose: () => void;
  onRegenerateToken: () => Promise<void>;
}

function AdminTelegramLinkModal({
  linkData,
  isGeneratingToken,
  onClose,
  onRegenerateToken,
}: AdminTelegramLinkModalProps) {
  const [copied, setCopied] = useState(false);
  const [timeLeftSeconds, setTimeLeftSeconds] = useState<number>(() =>
    getRemainingSeconds(linkData.expiresAt)
  );

  // Close on Escape
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  // 15-minute expiration countdown
  useEffect(() => {
    const timer = setInterval(() => {
      const remaining = getRemainingSeconds(linkData.expiresAt);
      setTimeLeftSeconds(remaining);
      if (remaining <= 0) {
        clearInterval(timer);
      }
    }, 1000);
    return () => clearInterval(timer);
  }, [linkData.expiresAt]);

  const isExpired = timeLeftSeconds <= 0;
  const minutes = Math.floor(timeLeftSeconds / 60);
  const seconds = timeLeftSeconds % 60;
  const formattedCountdown = `${minutes.toString().padStart(2, '0')}:${seconds
    .toString()
    .padStart(2, '0')}`;

  const manualCommand = `/link ${linkData.token}`;

  const handleCopyCommand = async () => {
    try {
      await navigator.clipboard.writeText(manualCommand);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      const textArea = document.createElement('textarea');
      textArea.value = manualCommand;
      document.body.appendChild(textArea);
      textArea.select();
      document.execCommand('copy');
      document.body.removeChild(textArea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
      onClick={onClose}
      role="presentation"
    >
      <div
        className="w-full max-w-lg rounded-2xl border border-[#eceaf3] dark:border-[#352e43] bg-white dark:bg-[#1d1926] p-6 sm:p-7 shadow-2xl space-y-5"
        role="dialog"
        aria-modal="true"
        aria-labelledby="admin-telegram-modal-title"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-2xl bg-sky-50 dark:bg-sky-950/40 text-[#24A1DE] flex items-center justify-center shrink-0 border border-sky-100 dark:border-sky-900/40 shadow-xs">
              <TelegramIcon size={24} className="text-[#24A1DE]" />
            </div>
            <div>
              <h2
                id="admin-telegram-modal-title"
                className="text-lg font-bold text-[#1c192c] dark:text-[#f4eeff]"
              >
                Liên kết Telegram Quản trị viên
              </h2>
              <p className="text-xs text-[#635a72] dark:text-[#a9a0b2]">
                Nhận cảnh báo tức thì mỗi khi Giảng viên gửi Yêu cầu rút tiền mới
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 hover:bg-slate-100 dark:hover:bg-slate-800 transition-colors cursor-pointer"
            aria-label="Đóng hộp thoại"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Countdown Banner */}
        <div
          className={`p-3 rounded-xl border flex items-center justify-between text-xs ${
            isExpired
              ? 'bg-rose-50 dark:bg-rose-950/30 border-rose-200 dark:border-rose-900/40 text-rose-700 dark:text-rose-300'
              : 'bg-amber-50 dark:bg-amber-950/30 border-amber-200 dark:border-amber-900/40 text-amber-800 dark:text-amber-300'
          }`}
        >
          <div className="flex items-center gap-2">
            {isExpired ? (
              <AlertTriangle className="w-4 h-4 text-rose-600 shrink-0" />
            ) : (
              <Clock className="w-4 h-4 text-amber-600 dark:text-amber-400 shrink-0" />
            )}
            <span className="font-medium">
              {isExpired
                ? `Mã liên kết đã hết hạn (${linkData.expiresInMinutes || 15} phút)`
                : 'Mã liên kết có hiệu lực trong:'}
            </span>
          </div>

          <span className="font-mono font-bold text-sm tracking-wider tabular-nums">
            {isExpired ? '00:00' : formattedCountdown}
          </span>
        </div>

        {isExpired ? (
          <div className="p-5 rounded-2xl bg-[#fbf9fe] dark:bg-[#251e30] border border-[#f1ebff] dark:border-[#352e43] text-center space-y-3">
            <p className="text-xs text-[#635a72] dark:text-[#a9a0b2]">
              Phiên liên kết đã kết thúc để đảm bảo an toàn. Vui lòng tạo mã mới để tiếp tục.
            </p>
            <button
              type="button"
              onClick={() => void onRegenerateToken()}
              disabled={isGeneratingToken}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#7240b8] hover:bg-[#5e3299] text-white text-xs font-bold transition-all shadow-xs disabled:opacity-60 cursor-pointer"
            >
              {isGeneratingToken ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  <span>Đang tạo mã mới...</span>
                </>
              ) : (
                <>
                  <RefreshCw className="w-4 h-4" />
                  <span>Tạo mã liên kết mới</span>
                </>
              )}
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {/* Step 1: Deep Link CTA */}
            <div className="p-4 rounded-xl bg-gradient-to-r from-sky-50/80 to-blue-50/60 dark:from-sky-950/20 dark:to-blue-950/20 border border-sky-100 dark:border-sky-900/40 space-y-3">
              <div className="flex items-center gap-2 text-xs font-bold text-[#24A1DE]">
                <span className="flex items-center justify-center w-5 h-5 rounded-full bg-[#24A1DE] text-white text-[10px]">
                  1
                </span>
                <span>Cách 1 — Mở Bot trực tiếp (Khuyên dùng)</span>
              </div>

              <p className="text-xs text-[#4b4452] dark:text-[#b4a9c7] leading-relaxed">
                Nhấn nút bên dưới để mở ứng dụng Telegram và tự động liên kết tài khoản Quản trị viên:
              </p>

              <a
                href={linkData.deepLink}
                target="_blank"
                rel="noopener noreferrer"
                className="w-full py-3 px-4 rounded-xl bg-[#24A1DE] hover:bg-[#1f8ec4] active:scale-[0.99] text-white text-xs sm:text-sm font-bold transition-all shadow-md shadow-[#24A1DE]/20 flex items-center justify-center gap-2 cursor-pointer"
              >
                <TelegramIcon size={18} className="text-white" />
                <span>Mở Bot Telegram</span>
                <ExternalLink className="w-4 h-4 opacity-80" />
              </a>
            </div>

            {/* Step 2: Manual Command Copy */}
            <div className="p-4 rounded-xl bg-[#f7f1ff] dark:bg-[#251e30] border border-[#f1ebff] dark:border-[#352e43] space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-bold text-[#7240b8] dark:text-[#a87ffb]">
                  <span className="flex items-center justify-center w-5 h-5 rounded-full bg-[#7240b8] dark:bg-[#a87ffb] text-white dark:text-[#1c192c] text-[10px]">
                    2
                  </span>
                  <span>Cách 2 — Sao chép lệnh thủ công</span>
                </div>

                <button
                  type="button"
                  onClick={() => void handleCopyCommand()}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-semibold bg-white dark:bg-[#1d1926] text-[#7240b8] dark:text-[#a87ffb] border border-[#eceaf3] dark:border-[#3b334a] hover:bg-purple-50 dark:hover:bg-[#2f273d] transition-colors cursor-pointer"
                >
                  {copied ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span className="text-emerald-600 font-bold">Đã chép!</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Sao chép lệnh</span>
                    </>
                  )}
                </button>
              </div>

              <p className="text-[11px] text-[#635a72] dark:text-[#a9a0b2]">
                Mở khung chat riêng với Bot TMdemy và gửi chính xác đoạn lệnh sau:
              </p>

              <div className="p-2.5 rounded-lg bg-white dark:bg-[#1d1926] border border-[#eceaf3] dark:border-[#3b334a] font-mono text-[11px] sm:text-xs text-[#1c192c] dark:text-[#f4eeff] break-all select-all">
                {manualCommand}
              </div>
            </div>

            {/* 3-Second Polling Indicator */}
            <div className="flex items-center justify-center gap-2 pt-1 text-xs text-[#635a72] dark:text-[#b4a9c7]">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#24A1DE] opacity-75" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-[#24A1DE]" />
              </span>
              <span>Đang chờ xác nhận từ Telegram (tự động kiểm tra mỗi 3 giây)...</span>
            </div>
          </div>
        )}

        {/* Footer */}
        <div className="pt-2 border-t border-[#f1ebff] dark:border-[#2f2742] flex items-center justify-between text-[11px] text-[#8c8296] dark:text-[#968b9f]">
          <div className="flex items-center gap-1">
            <ShieldCheck className="w-3.5 h-3.5 text-emerald-600" />
            <span>Mã liên kết một lần, tự hủy sau 15 phút</span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="font-semibold hover:text-[#7240b8] dark:hover:text-[#a87ffb] transition-colors cursor-pointer"
          >
            Đóng
          </button>
        </div>
      </div>
    </div>
  );
}

interface AdminTelegramLinkingCardProps {
  /** Optional preloaded status for SSR / unit tests. */
  initialStatus?: TeacherTelegramStatusData | null;
  className?: string;
}

export function AdminTelegramLinkingCard({
  initialStatus = null,
  className = '',
}: AdminTelegramLinkingCardProps) {
  const [status, setStatus] = useState<TeacherTelegramStatusData | null>(initialStatus);
  const [isLoadingStatus, setIsLoadingStatus] = useState<boolean>(initialStatus === null);
  const [isGeneratingToken, setIsGeneratingToken] = useState<boolean>(false);
  const [isUnlinking, setIsUnlinking] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const [linkData, setLinkData] = useState<TeacherTelegramLinkTokenData | null>(null);
  const [isModalOpen, setIsModalOpen] = useState<boolean>(false);
  const [isConfirmUnlinkOpen, setIsConfirmUnlinkOpen] = useState<boolean>(false);

  const isPollingRef = useRef<boolean>(false);
  const isLinkedRef = useRef<boolean>(Boolean(initialStatus?.isLinked));

  useEffect(() => {
    isLinkedRef.current = Boolean(status?.isLinked);
  }, [status?.isLinked]);

  const fetchStatus = useCallback(async (signal?: AbortSignal) => {
    try {
      const res = await adminTelegramService.getAdminTelegramStatus({ signal });
      if (res.success && res.data && !signal?.aborted) {
        setStatus(res.data);
        setError(null);
      }
    } catch (err: unknown) {
      if ((err as { name?: string })?.name === 'AbortError') return;
      if (err instanceof AppApiError) {
        if (err.statusCode === 404) {
          setStatus({ isLinked: false, account: null });
          setError(null);
        } else {
          setError(err.message || 'Không thể kiểm tra trạng thái liên kết Telegram.');
        }
      } else {
        setError('Không thể kiểm tra trạng thái liên kết Telegram.');
      }
    } finally {
      if (!signal?.aborted) setIsLoadingStatus(false);
    }
  }, []);

  // Initial status fetch
  useEffect(() => {
    if (initialStatus !== null) return;
    const controller = new AbortController();
    void Promise.resolve().then(() => {
      if (!controller.signal.aborted) void fetchStatus(controller.signal);
    });
    return () => controller.abort();
  }, [fetchStatus, initialStatus]);

  // 3-second polling while linking modal is open
  useEffect(() => {
    if (!isModalOpen || !linkData || isLinkedRef.current) {
      return;
    }

    const pollInterval = setInterval(async () => {
      if (isPollingRef.current) return;

      if (linkData.expiresAt && new Date(linkData.expiresAt).getTime() <= Date.now()) {
        clearInterval(pollInterval);
        return;
      }

      isPollingRef.current = true;
      try {
        const res = await adminTelegramService.getAdminTelegramStatus();
        if (res.success && res.data?.isLinked) {
          setStatus(res.data);
          setError(null);
          toast.success('Đã liên kết tài khoản Telegram Quản trị viên thành công!');
          setIsModalOpen(false);
          setLinkData(null);
          clearInterval(pollInterval);
        }
      } catch {
        // Silently tolerate transient polling failures
      } finally {
        isPollingRef.current = false;
      }
    }, 3000);

    return () => {
      clearInterval(pollInterval);
      isPollingRef.current = false;
    };
  }, [isModalOpen, linkData]);

  const handleOpenLinkModal = useCallback(async () => {
    setIsGeneratingToken(true);
    setError(null);
    try {
      const res = await adminTelegramService.createAdminTelegramLinkToken();
      if (res.success && res.data) {
        setLinkData(res.data);
        setIsModalOpen(true);
      }
    } catch (err: unknown) {
      if (err instanceof AppApiError) {
        if (err.statusCode === 409) {
          toast.warning('Tài khoản Quản trị viên này đã được liên kết Telegram.');
          await fetchStatus();
        } else if (err.statusCode === 429) {
          toast.error('Bạn đã tạo mã quá nhiều lần trong 15 phút. Vui lòng thử lại sau.');
        } else {
          toast.error(err.message || 'Không thể tạo mã liên kết Telegram.');
        }
      } else {
        toast.error('Lỗi kết nối khi tạo mã liên kết Telegram.');
      }
    } finally {
      setIsGeneratingToken(false);
    }
  }, [fetchStatus]);

  const handleCloseLinkModal = useCallback(() => {
    setIsModalOpen(false);
    setLinkData(null);
  }, []);

  const handleConfirmUnlink = useCallback(async () => {
    setIsUnlinking(true);
    try {
      const res = await adminTelegramService.unlinkAdminTelegram();
      if (res.success) {
        toast.success('Hủy liên kết Telegram Quản trị viên thành công!');
        setStatus({ isLinked: false, account: null });
        setIsConfirmUnlinkOpen(false);
      }
    } catch (err: unknown) {
      if (err instanceof AppApiError) {
        if (err.statusCode === 404) {
          setStatus({ isLinked: false, account: null });
          setIsConfirmUnlinkOpen(false);
        } else {
          toast.error(err.message || 'Không thể hủy liên kết Telegram.');
        }
      } else {
        toast.error('Lỗi kết nối khi hủy liên kết Telegram.');
      }
    } finally {
      setIsUnlinking(false);
    }
  }, []);

  if (isLoadingStatus && !status) {
    return (
      <div
        className={`w-full p-4 rounded-2xl bg-white dark:bg-[#17141f] border border-[#f1ebff] dark:border-[#2b2438] shadow-2xs flex items-center justify-between gap-4 animate-pulse ${className}`}
      >
        <div className="flex items-center gap-3.5">
          <div className="w-10 h-10 rounded-xl bg-[#f0ebf8] dark:bg-[#2b2438]" />
          <div className="space-y-2">
            <div className="h-4 bg-[#f0ebf8] dark:bg-[#2b2438] rounded-md w-48" />
            <div className="h-3 bg-[#f0ebf8] dark:bg-[#2b2438] rounded-md w-72" />
          </div>
        </div>
        <div className="h-9 bg-[#f0ebf8] dark:bg-[#2b2438] rounded-xl w-44" />
      </div>
    );
  }

  const isLinked = Boolean(status?.isLinked && status?.account);
  const account = status?.account ?? null;
  const identityLabel = formatAdminTelegramIdentity(account);

  return (
    <>
      <section
        aria-label="Thông báo Telegram Quản trị viên"
        className={`w-full p-4 sm:p-5 rounded-2xl transition-all shadow-2xs border ${
          isLinked
            ? 'bg-gradient-to-r from-emerald-50/70 via-white to-teal-50/40 dark:from-emerald-950/20 dark:via-[#17141f] dark:to-teal-950/10 border-emerald-200/80 dark:border-emerald-900/40'
            : 'bg-white dark:bg-[#17141f] border-[#f1ebff] dark:border-[#2b2438]'
        } ${className}`}
      >
        <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
          <div className="flex items-start gap-3.5">
            <div
              className={`w-11 h-11 rounded-2xl flex items-center justify-center shrink-0 shadow-2xs ${
                isLinked
                  ? 'bg-emerald-100 dark:bg-emerald-950/50 text-emerald-600 dark:text-emerald-400 border border-emerald-200 dark:border-emerald-800'
                  : 'bg-sky-50 dark:bg-sky-950/40 text-[#24A1DE] border border-sky-100 dark:border-sky-900/40'
              }`}
            >
              {isLinked ? (
                <CheckCircle2 className="w-5 h-5 text-emerald-600 dark:text-emerald-400" />
              ) : (
                <TelegramIcon size={22} className="text-[#24A1DE]" />
              )}
            </div>

            <div className="space-y-1">
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-bold text-[#1c192c] dark:text-[#f4eeff] inline-flex items-center gap-1.5">
                  <BellRing className="w-4 h-4 text-[#7240b8] dark:text-[#a87ffb]" />
                  <span>Cảnh báo Yêu cầu rút tiền qua Telegram</span>
                </h2>

                {isLinked ? (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-bold bg-emerald-100 dark:bg-emerald-950/60 text-emerald-800 dark:text-emerald-300 border border-emerald-200 dark:border-emerald-800">
                    <span>✅ Đã liên kết Telegram ({identityLabel})</span>
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-1 px-2.5 py-0.5 rounded-full text-[11px] font-semibold bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border border-slate-200 dark:border-slate-700">
                    <AlertCircle className="w-3 h-3 text-slate-400" />
                    <span>Chưa liên kết</span>
                  </span>
                )}
              </div>

              {isLinked ? (
                <div className="space-y-1 text-xs text-[#635a72] dark:text-[#a9a0b2]">
                  <p>
                    Mọi <strong>Yêu cầu rút tiền mới</strong> từ Giảng viên sẽ tự động gửi thông báo tức thì kèm mã lệnh, số tiền và thông tin chuyển khoản tới Telegram này.
                  </p>
                  {account?.linkedAt && (
                    <p className="inline-flex items-center gap-1 text-[11px] text-slate-500 dark:text-slate-400 tabular-nums">
                      <Calendar className="w-3.5 h-3.5 opacity-70" />
                      <span>Liên kết từ: {formatCommissionDateTime(account.linkedAt)}</span>
                    </p>
                  )}
                </div>
              ) : (
                <p className="text-xs text-[#635a72] dark:text-[#a9a0b2] max-w-2xl">
                  Liên kết tài khoản Telegram của Quản trị viên để nhận thông báo thời gian thực ngay khi Giảng viên gửi{' '}
                  <strong className="text-[#1c192c] dark:text-[#f4eeff]">Yêu cầu rút tiền mới</strong>, giúp kiểm duyệt và giải ngân nhanh chóng.
                </p>
              )}

              {error && (
                <p className="text-xs font-medium text-rose-600 dark:text-rose-400 mt-1">{error}</p>
              )}
            </div>
          </div>

          {/* Action Buttons */}
          <div className="flex items-center gap-2 shrink-0 self-end md:self-center">
            {isLinked ? (
              <button
                type="button"
                onClick={() => setIsConfirmUnlinkOpen(true)}
                disabled={isUnlinking}
                className="inline-flex items-center justify-center gap-1.5 px-3.5 py-2 rounded-xl text-xs font-semibold text-rose-600 dark:text-rose-400 bg-white dark:bg-[#1d1926] border border-rose-200 dark:border-rose-900/50 hover:bg-rose-50 dark:hover:bg-rose-950/30 transition-colors cursor-pointer disabled:opacity-60"
              >
                <Unlink className="w-3.5 h-3.5" />
                <span>Hủy liên kết</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => void handleOpenLinkModal()}
                disabled={isGeneratingToken}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-xl text-xs font-bold text-white bg-[#24A1DE] hover:bg-[#1f8ec4] active:scale-[0.98] transition-all shadow-sm shadow-[#24A1DE]/25 disabled:opacity-60 cursor-pointer whitespace-nowrap"
              >
                {isGeneratingToken ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Đang tạo mã...</span>
                  </>
                ) : (
                  <>
                    <TelegramIcon size={16} className="text-white" />
                    <span>Liên kết Telegram nhận thông báo</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </section>

      {/* Linking Modal */}
      {isModalOpen && linkData && (
        <AdminTelegramLinkModal
          key={linkData.token}
          linkData={linkData}
          isGeneratingToken={isGeneratingToken}
          onClose={handleCloseLinkModal}
          onRegenerateToken={handleOpenLinkModal}
        />
      )}

      {/* Unlink Confirmation Modal */}
      {isConfirmUnlinkOpen && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/60 backdrop-blur-xs"
          onClick={() => {
            if (!isUnlinking) setIsConfirmUnlinkOpen(false);
          }}
          role="presentation"
        >
          <div
            className="w-full max-w-md rounded-2xl border border-[#eceaf3] dark:border-[#352e43] bg-white dark:bg-[#1d1926] p-6 shadow-2xl space-y-5"
            role="dialog"
            aria-modal="true"
            aria-labelledby="admin-unlink-dialog-title"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <div className="w-11 h-11 rounded-xl bg-rose-100 dark:bg-rose-950/60 text-rose-600 dark:text-rose-400 flex items-center justify-center shrink-0 border border-rose-200 dark:border-rose-900/40">
                  <Trash2 className="w-5 h-5" />
                </div>
                <div>
                  <h3
                    id="admin-unlink-dialog-title"
                    className="text-base font-bold text-[#1c192c] dark:text-[#f4eeff]"
                  >
                    Hủy liên kết Telegram Quản trị?
                  </h3>
                  <p className="text-xs text-[#635a72] dark:text-[#a9a0b2]">
                    Tài khoản:{' '}
                    <span className="font-semibold text-rose-600 dark:text-rose-400">
                      {identityLabel}
                    </span>
                  </p>
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIsConfirmUnlinkOpen(false)}
                disabled={isUnlinking}
                className="p-1.5 rounded-lg text-slate-400 hover:text-slate-600 dark:hover:text-slate-200 cursor-pointer disabled:opacity-40"
                aria-label="Đóng hộp thoại"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-3.5 rounded-xl bg-rose-50/70 dark:bg-rose-950/20 border border-rose-200/80 dark:border-rose-900/40 flex items-start gap-2.5 text-xs text-rose-800 dark:text-rose-300">
              <AlertTriangle className="w-4 h-4 shrink-0 text-rose-600 dark:text-rose-400 mt-0.5" />
              <p className="leading-relaxed">
                Sau khi hủy liên kết, tài khoản Telegram này sẽ ngừng nhận cảnh báo tức thì khi Giảng viên gửi Yêu cầu rút tiền mới. Bạn có thể liên kết lại bất cứ lúc nào.
              </p>
            </div>

            <div className="pt-2 flex items-center justify-end gap-3">
              <button
                type="button"
                onClick={() => setIsConfirmUnlinkOpen(false)}
                disabled={isUnlinking}
                className="px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-xs font-semibold text-slate-700 dark:text-slate-200 cursor-pointer disabled:opacity-50"
              >
                Hủy bỏ
              </button>

              <button
                type="button"
                onClick={() => void handleConfirmUnlink()}
                disabled={isUnlinking}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-700 text-white text-xs font-bold cursor-pointer disabled:opacity-50"
              >
                {isUnlinking ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Đang hủy liên kết...</span>
                  </>
                ) : (
                  <>
                    <Trash2 className="w-4 h-4" />
                    <span>Xác nhận hủy liên kết</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
}
