import { ApiPagination } from '@/types/api';
import {
  AdminTeacherBrief,
  CommissionTimezone,
  LedgerEntryType,
  VndString,
} from '@/types/commission-earnings';

/**
 * TMDEMY — Teacher Withdrawal & Admin Payout HTTP API Types (STEP 10.3)
 * Strictly aligned with api/TEACHER_PAYOUT_API.md (STEP 10.2).
 *
 * All monetary amounts and ledger deltas are canonical whole-VND decimal strings.
 */

export type PayoutStatus = 'requested' | 'approved' | 'paid' | 'rejected' | 'canceled';

export interface PayoutCountsByStatus {
  requested: number;
  approved: number;
  paid: number;
  rejected: number;
  canceled: number;
  total: number;
}

export interface PayoutAdminBrief {
  id: string;
  username: string;
  email: string;
}

export interface PayoutLedgerEntry {
  id: string;
  entryType: LedgerEntryType;
  payoutId: string;
  teacherId: string;
  currency: 'VND';
  pendingDelta: VndString;
  availableDelta: VndString;
  reservedDelta: VndString;
  paidOutDelta: VndString;
  reason: string | null;
  createdAt: string;
}

export interface TeacherPayoutItem {
  id: string;
  code: string;
  teacherId?: string;
  currency: 'VND';
  amount: VndString;
  bankName: string;
  bankAccountNumber: string;
  bankAccountHolder: string;
  bankBranch: string | null;
  status: PayoutStatus;
  paymentReference: string | null;
  paymentProofUrl: string | null;
  paidAt: string | null;
  paidByAdminId: string | null;
  teacherNote: string | null;
  adminNote: string | null;
  rejectionReason: string | null;
  reviewedAt: string | null;
  reviewedByAdminId: string | null;
  canceledAt: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface AdminPayoutItem extends TeacherPayoutItem {
  teacherId: string;
  teacher: AdminTeacherBrief | null;
}

// ==========================================
// A. TEACHER PAYOUT API CONTRACTS (5)
// ==========================================

export interface TeacherPayoutSummaryData {
  currency: 'VND';
  balanceAsOf: string;
  availableBalance: VndString;
  reservedBalance: VndString;
  paidOutBalance: VndString;
  pendingBalance: VndString;
  minPayoutAmountVnd: VndString;
  maxPayoutAmountVnd: VndString;
  payoutCounts: PayoutCountsByStatus;
}

export interface TeacherPayoutSummaryResponse {
  success: boolean;
  message?: string;
  data: TeacherPayoutSummaryData;
}

export interface TeacherPayoutsListParams {
  page?: number;
  limit?: number;
  status?: PayoutStatus;
  from?: string;
  to?: string;
  timezone?: CommissionTimezone;
}

export interface TeacherPayoutsListData {
  payouts: TeacherPayoutItem[];
  pagination: ApiPagination;
}

export interface TeacherPayoutsListResponse {
  success: boolean;
  message?: string;
  data: TeacherPayoutsListData;
}

export interface CreateTeacherPayoutPayload {
  amount: VndString;
  bankName: string;
  bankAccountNumber: string;
  bankAccountHolder: string;
  bankBranch?: string;
  teacherNote?: string;
}

export interface TeacherPayoutMutationResponse {
  success: boolean;
  message?: string;
  data: {
    payout: TeacherPayoutItem;
  };
}

export interface TeacherPayoutDetailData {
  payout: TeacherPayoutItem;
  ledgerEntries: PayoutLedgerEntry[];
}

export interface TeacherPayoutDetailResponse {
  success: boolean;
  message?: string;
  data: TeacherPayoutDetailData;
}

// ==========================================
// B. ADMIN PAYOUT MANAGEMENT API CONTRACTS (6)
// ==========================================

export interface AdminPayoutSummaryData {
  currency: 'VND';
  asOf: string;
  totalReservedLiability: VndString;
  totalPaidOutDisbursed: VndString;
  availableUnclaimedLiability: VndString;
  pendingHoldLiability: VndString;
  countsByStatus: PayoutCountsByStatus;
}

export interface AdminPayoutSummaryResponse {
  success: boolean;
  message?: string;
  data: AdminPayoutSummaryData;
}

export interface AdminPayoutsListParams {
  page?: number;
  limit?: number;
  status?: PayoutStatus;
  teacherId?: string;
  code?: string;
  from?: string;
  to?: string;
  timezone?: CommissionTimezone;
}

export interface AdminPayoutsListData {
  payouts: AdminPayoutItem[];
  pagination: ApiPagination;
}

export interface AdminPayoutsListResponse {
  success: boolean;
  message?: string;
  data: AdminPayoutsListData;
}

export interface AdminPayoutDetailData {
  payout: AdminPayoutItem;
  teacher: AdminTeacherBrief | null;
  reviewedByAdmin: PayoutAdminBrief | null;
  paidByAdmin: PayoutAdminBrief | null;
  ledgerEntries: PayoutLedgerEntry[];
}

export interface AdminPayoutDetailResponse {
  success: boolean;
  message?: string;
  data: AdminPayoutDetailData;
}

export interface AdminApprovePayoutPayload {
  adminNote?: string;
}

export interface AdminRejectPayoutPayload {
  rejectionReason: string;
  adminNote?: string;
}

export interface AdminMarkPayoutPaidPayload {
  paymentReference: string;
  paymentProofUrl?: string;
  adminNote?: string;
}
