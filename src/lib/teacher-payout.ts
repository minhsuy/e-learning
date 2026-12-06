import { buildStrictQueryParams } from '@/lib/commission-earnings';
import { compareVndStrings, formatVnd, tryParseVndBigInt } from '@/lib/vndCurrency';
import {
  AdminApprovePayoutPayload,
  AdminMarkPayoutPaidPayload,
  AdminPayoutsListParams,
  AdminRejectPayoutPayload,
  CreateTeacherPayoutPayload,
  PayoutStatus,
  TeacherPayoutsListParams,
} from '@/types/teacher-payout';

const POSITIVE_WHOLE_VND_REGEX = /^[1-9]\d*$/;
const BI_ZERO = BigInt(0);

// ==========================================
// 1. EXACT BIGINT PAYOUT AMOUNT VALIDATION
// ==========================================

export interface PayoutAmountValidationResult {
  valid: boolean;
  canonicalAmount?: string;
  error?: string;
}

/**
 * Strips grouping separators (spaces, dots, commas) from user-entered whole-VND input.
 * Rejects decimals or negative numbers.
 */
export function sanitizeWholeVndInput(raw: string): string {
  return raw.replace(/[\s.,]/g, '').trim();
}

/**
 * Computes min(availableBalance, maxPayoutAmount) using exact BigInt comparison.
 */
export function computeMaxWithdrawableVnd(
  availableBalanceVnd: string,
  maxPayoutAmountVnd: string
): string {
  const avail = tryParseVndBigInt(availableBalanceVnd, BI_ZERO);
  const maxAllowed = tryParseVndBigInt(maxPayoutAmountVnd, BI_ZERO);
  if (avail <= BI_ZERO || maxAllowed <= BI_ZERO) return '0';
  return (avail <= maxAllowed ? avail : maxAllowed).toString();
}

/**
 * Returns true if teacher's authoritative availableBalance >= minPayoutAmountVnd (exact BigInt).
 */
export function canTeacherRequestPayout(
  availableBalanceVnd: string | null | undefined,
  minPayoutAmountVnd: string | null | undefined
): boolean {
  if (!availableBalanceVnd || !minPayoutAmountVnd) return false;
  const avail = tryParseVndBigInt(availableBalanceVnd, BI_ZERO);
  const minAmt = tryParseVndBigInt(minPayoutAmountVnd, BI_ZERO);
  return minAmt > BI_ZERO && avail >= minAmt;
}

/**
 * Validates a teacher withdrawal request amount using pure BigInt arithmetic against:
 *  - canonical positive whole-VND decimal string (/^[1-9]\d*$/)
 *  - amount >= minPayoutAmountVnd
 *  - amount <= maxPayoutAmountVnd
 *  - amount <= availableBalanceVnd
 */
export function validatePayoutAmountBigInt(params: {
  rawAmount: string;
  minPayoutAmountVnd: string;
  maxPayoutAmountVnd: string;
  availableBalanceVnd: string;
}): PayoutAmountValidationResult {
  const trimmed = params.rawAmount.trim();
  if (!trimmed) {
    return { valid: false, error: 'Vui lòng nhập số tiền muốn rút (VND).' };
  }
  if (!POSITIVE_WHOLE_VND_REGEX.test(trimmed)) {
    return {
      valid: false,
      error: 'Số tiền rút phải là số nguyên dương VND (không chứa dấu thập phân hoặc ký tự đặc biệt).',
    };
  }

  if (compareVndStrings(trimmed, params.minPayoutAmountVnd) < 0) {
    return {
      valid: false,
      error: `Số tiền rút tối thiểu là ${formatVnd(params.minPayoutAmountVnd)}.`,
    };
  }

  if (compareVndStrings(trimmed, params.maxPayoutAmountVnd) > 0) {
    return {
      valid: false,
      error: `Số tiền rút tối đa mỗi lần là ${formatVnd(params.maxPayoutAmountVnd)}.`,
    };
  }

  if (compareVndStrings(trimmed, params.availableBalanceVnd) > 0) {
    return {
      valid: false,
      error: `Số tiền rút vượt quá số dư khả dụng hiện tại (${formatVnd(params.availableBalanceVnd)}).`,
    };
  }

  return { valid: true, canonicalAmount: trimmed };
}

// ==========================================
// 2. STRICT QUERY & BODY BUILDERS (ZOD .strict() HYGIENE)
// ==========================================

const TEACHER_PAYOUT_LIST_KEYS = ['page', 'limit', 'status', 'from', 'to', 'timezone'] as const;
const ADMIN_PAYOUT_LIST_KEYS = [
  'page',
  'limit',
  'status',
  'teacherId',
  'code',
  'from',
  'to',
  'timezone',
] as const;

/**
 * Builds strict query params for GET /api/teacher/payouts.
 * NEVER transmits teacherId or empty optional fields.
 */
export function buildTeacherPayoutsListQuery(
  params?: TeacherPayoutsListParams & Record<string, unknown>
): Record<string, string | number> {
  return buildStrictQueryParams(params as Record<string, unknown>, TEACHER_PAYOUT_LIST_KEYS);
}

/**
 * Builds strict request body for POST /api/teacher/payouts.
 * Strips empty optional strings and NEVER transmits teacherId or unknown keys.
 */
export function buildCreateTeacherPayoutBody(
  payload: CreateTeacherPayoutPayload & Record<string, unknown>
): CreateTeacherPayoutPayload {
  const body: CreateTeacherPayoutPayload = {
    amount: payload.amount.trim(),
    bankName: payload.bankName.trim(),
    bankAccountNumber: payload.bankAccountNumber.trim(),
    bankAccountHolder: payload.bankAccountHolder.trim(),
  };

  if (typeof payload.bankBranch === 'string' && payload.bankBranch.trim()) {
    body.bankBranch = payload.bankBranch.trim();
  }
  if (typeof payload.teacherNote === 'string' && payload.teacherNote.trim()) {
    body.teacherNote = payload.teacherNote.trim();
  }

  return body;
}

/**
 * Builds strict query params for GET /api/admin/payouts.
 */
export function buildAdminPayoutsListQuery(
  params?: AdminPayoutsListParams & Record<string, unknown>
): Record<string, string | number> {
  return buildStrictQueryParams(params as Record<string, unknown>, ADMIN_PAYOUT_LIST_KEYS);
}

/**
 * Builds strict request body for POST /api/admin/payouts/:id/approve.
 */
export function buildAdminApprovePayoutBody(
  payload?: AdminApprovePayoutPayload
): Record<string, string> {
  const body: Record<string, string> = {};
  if (payload?.adminNote && payload.adminNote.trim()) {
    body.adminNote = payload.adminNote.trim();
  }
  return body;
}

/**
 * Builds strict request body for POST /api/admin/payouts/:id/reject.
 */
export function buildAdminRejectPayoutBody(
  payload: AdminRejectPayoutPayload
): { rejectionReason: string; adminNote?: string } {
  const body: { rejectionReason: string; adminNote?: string } = {
    rejectionReason: payload.rejectionReason.trim(),
  };
  if (payload.adminNote && payload.adminNote.trim()) {
    body.adminNote = payload.adminNote.trim();
  }
  return body;
}

/**
 * Builds strict request body for POST /api/admin/payouts/:id/mark-paid.
 */
export function buildAdminMarkPayoutPaidBody(
  payload: AdminMarkPayoutPaidPayload
): { paymentReference: string; paymentProofUrl?: string; adminNote?: string } {
  const body: { paymentReference: string; paymentProofUrl?: string; adminNote?: string } = {
    paymentReference: payload.paymentReference.trim(),
  };
  if (payload.paymentProofUrl && payload.paymentProofUrl.trim()) {
    body.paymentProofUrl = payload.paymentProofUrl.trim();
  }
  if (payload.adminNote && payload.adminNote.trim()) {
    body.adminNote = payload.adminNote.trim();
  }
  return body;
}

// ==========================================
// 3. DISPLAY HELPERS (STATUS BADGES & BANK MASKING)
// ==========================================

export function getPayoutStatusMeta(status: PayoutStatus | string): {
  label: string;
  shortLabel: string;
  badgeClass: string;
} {
  switch (status.toLowerCase()) {
    case 'requested':
      return {
        label: 'Chờ duyệt (REQUESTED)',
        shortLabel: 'REQUESTED',
        badgeClass:
          'bg-amber-100 text-amber-800 border-amber-200 dark:bg-amber-950/60 dark:text-amber-300 dark:border-amber-800/50',
      };
    case 'approved':
      return {
        label: 'Đã duyệt — Chờ chuyển khoản',
        shortLabel: 'APPROVED',
        badgeClass:
          'bg-sky-100 text-sky-800 border-sky-200 dark:bg-sky-950/60 dark:text-sky-300 dark:border-sky-800/50',
      };
    case 'paid':
      return {
        label: 'Đã chi trả (PAID)',
        shortLabel: 'PAID',
        badgeClass:
          'bg-emerald-100 text-emerald-800 border-emerald-200 dark:bg-emerald-950/60 dark:text-emerald-300 dark:border-emerald-800/50',
      };
    case 'rejected':
      return {
        label: 'Từ chối (REJECTED)',
        shortLabel: 'REJECTED',
        badgeClass:
          'bg-rose-100 text-rose-800 border-rose-200 dark:bg-rose-950/60 dark:text-rose-300 dark:border-rose-800/50',
      };
    case 'canceled':
      return {
        label: 'Đã hủy (CANCELED)',
        shortLabel: 'CANCELED',
        badgeClass:
          'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
      };
    default:
      return {
        label: status.toUpperCase(),
        shortLabel: status.toUpperCase(),
        badgeClass:
          'bg-slate-100 text-slate-700 border-slate-200 dark:bg-slate-800 dark:text-slate-300 dark:border-slate-700',
      };
  }
}

export function maskBankAccountNumber(accountNumber: string): string {
  const cleaned = accountNumber.trim();
  if (cleaned.length <= 4) return cleaned;
  return `${'•'.repeat(Math.max(4, cleaned.length - 4))}${cleaned.slice(-4)}`;
}

export function isValidHttpUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
}
