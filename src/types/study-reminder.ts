import { ApiResponse, AppApiError } from './api';

export type ReminderTriggerType = 'INACTIVITY_NUDGE' | 'STREAK_AT_RISK' | 'DAILY_STUDY';
export type ReminderDeliveryReminderType = ReminderTriggerType | 'NONE';
export type ReminderChannel = 'IN_APP' | 'EMAIL' | 'SYSTEM';
export type ReminderDeliveryStatus = 'CLAIMED' | 'DELIVERED' | 'SKIPPED' | 'FAILED';
export type SelectionTier = 'IN_PROGRESS' | 'NOT_STARTED';
export type ReminderSkipReason =
  | 'NO_ELIGIBLE_ENROLLMENT'
  | 'COURSE_STUDIED_TODAY'
  | 'ALL_CHANNELS_DISABLED'
  | (string & {});

export interface SelectedReminderCourse {
  courseId: string;
  slug: string;
  title: string;
  image: string;
  progress: number;
  ctaUrl: string;
  selectionTier: SelectionTier;
  selectionReason?: string | null;
  enrolledAt: string;
  lastCourseActivityAt: string | null;
  lastRemindedAt: string | null;
}

export interface ReminderTargetPreview {
  hasEligibleCourse: boolean;
  eligibleCourseCount: number;
  selectedCourse: SelectedReminderCourse | null;
  projectedTriggerType: ReminderTriggerType | null;
  wouldSkipReason: ReminderSkipReason | null;
  selectionExplanation?: string | null;
}

export interface StudyReminderSettings {
  id: string | null;
  userId: string;
  isEnabled: boolean;
  reminderTime: string;
  daysOfWeek: number[];
  timezone: string;
  channelInApp: boolean;
  channelEmail: boolean;
  streakAtRiskEnabled: boolean;
  inactivityDaysThreshold: number;
  nextRunAt: string | null;
  lastEvaluatedAt?: string | null;
  lastRemindedAt: string | null;
  createdAt: string | null;
  updatedAt: string | null;
}

export interface UpdateStudyReminderSettingsInput {
  isEnabled?: boolean;
  reminderTime?: string;
  daysOfWeek?: number[];
  timezone?: string;
  channelInApp?: boolean;
  channelEmail?: boolean;
  streakAtRiskEnabled?: boolean;
  inactivityDaysThreshold?: number;
}

export interface StudyReminderMetadata {
  version?: number;
  executionKey?: string;
  reminderType?: ReminderDeliveryReminderType | string;
  targetUrl?: string;
  courseId?: string | null;
  courseSlug?: string | null;
  courseTitle?: string | null;
  courseProgress?: number;
  selectionTier?: SelectionTier;
  currentStreak?: number;
  courseInactiveDays?: number;
  skipReason?: ReminderSkipReason | string;
  isTest?: boolean;
  [key: string]: unknown;
}

export interface DeliverySelectedCourseSummary {
  id: string;
  title: string;
  slug: string;
  image: string;
}

export interface StudyReminderDeliveryV2 {
  id: string;
  settingId: string;
  userId: string;
  courseId?: string | null;
  selectedCourse?: DeliverySelectedCourseSummary | null;
  course?: DeliverySelectedCourseSummary | null;
  executionKey?: string;
  reminderType: ReminderDeliveryReminderType;
  channel: ReminderChannel;
  periodKey: string;
  status: ReminderDeliveryStatus;
  attemptCount: number;
  skipOrFailureReason?: string | null;
  skipReason?: ReminderSkipReason | null;
  failureReason?: string | null;
  metadata: StudyReminderMetadata | null;
  claimedAt: string;
  sentAt: string | null;
  createdAt?: string;
  updatedAt?: string;
}

export interface TestTriggerChannelOutcome {
  channel: ReminderChannel;
  status: 'DELIVERED' | 'SKIPPED' | 'FAILED' | 'DUPLICATE';
  deliveryId?: string;
  attemptCount?: number;
  skipReason?: ReminderSkipReason | null;
  failureReason?: string | null;
  skipOrFailureReason?: string | null;
}

export interface TestTriggerResultV2 {
  userId: string;
  settingId: string;
  executionKey?: string;
  periodKey: string;
  outcome: 'DELIVERED' | 'PARTIAL_FAILURE' | 'FAILED' | 'SKIPPED' | 'DUPLICATE';
  reminderType: ReminderDeliveryReminderType;
  skipReason?: ReminderSkipReason | null;
  skipOrFailureReason?: string | null;
  targetUrl?: string | null;
  courseSlug?: string | null;
  courseTitle?: string | null;
  selectedCourse: {
    courseId: string;
    slug: string;
    title: string;
    progress: number;
    ctaUrl: string;
    selectionTier: SelectionTier;
  } | null;
  channels: TestTriggerChannelOutcome[];
}

export type GetStudyReminderSettingsResponse = ApiResponse<StudyReminderSettings>;
export type UpdateStudyReminderSettingsResponse = ApiResponse<StudyReminderSettings>;
export type GetReminderTargetPreviewResponse = ApiResponse<ReminderTargetPreview>;
export type GetStudyReminderHistoryResponse = ApiResponse<
  StudyReminderDeliveryV2[] | { deliveries: StudyReminderDeliveryV2[] }
>;
export type TriggerTestReminderResponse = ApiResponse<TestTriggerResultV2>;

export const REMINDER_TIME_REGEX = /^([01]\d|2[0-3]):([0-5]\d)$/;

export const DEFAULT_STUDY_REMINDER_FORM = {
  isEnabled: false,
  reminderTime: '20:00',
  daysOfWeek: [1, 2, 3, 4, 5, 6, 7] as number[],
  timezone: 'Asia/Ho_Chi_Minh',
  channelInApp: true,
  channelEmail: false,
  streakAtRiskEnabled: true,
  inactivityDaysThreshold: 3,
};

export const WEEKDAY_OPTIONS: ReadonlyArray<{
  isoDay: number;
  shortLabel: string;
  fullLabel: string;
}> = [
  { isoDay: 1, shortLabel: 'T2', fullLabel: 'Thứ 2' },
  { isoDay: 2, shortLabel: 'T3', fullLabel: 'Thứ 3' },
  { isoDay: 3, shortLabel: 'T4', fullLabel: 'Thứ 4' },
  { isoDay: 4, shortLabel: 'T5', fullLabel: 'Thứ 5' },
  { isoDay: 5, shortLabel: 'T6', fullLabel: 'Thứ 6' },
  { isoDay: 6, shortLabel: 'T7', fullLabel: 'Thứ 7' },
  { isoDay: 7, shortLabel: 'CN', fullLabel: 'Chủ nhật' },
];

export const REMINDER_TIME_PRESETS: ReadonlyArray<{ time: string; label: string }> = [
  { time: '07:30', label: '07:30 • Sáng' },
  { time: '12:30', label: '12:30 • Trưa' },
  { time: '20:00', label: '20:00 • Tối' },
  { time: '21:30', label: '21:30 • Khuya' },
];

export const REMINDER_DAY_PRESETS: ReadonlyArray<{ id: string; label: string; days: number[] }> = [
  { id: 'daily', label: 'Hàng ngày', days: [1, 2, 3, 4, 5, 6, 7] },
  { id: 'mwf', label: 'T2–T4–T6', days: [1, 3, 5] },
  { id: 'weekend', label: 'Cuối tuần', days: [6, 7] },
];

export function extractDeliveriesList(
  data: StudyReminderDeliveryV2[] | { deliveries?: StudyReminderDeliveryV2[] } | undefined | null
): StudyReminderDeliveryV2[] {
  if (Array.isArray(data)) return data;
  if (data && typeof data === 'object' && Array.isArray(data.deliveries)) {
    return data.deliveries;
  }
  return [];
}

export function getSafeEnrolledCourseUrl(
  rawUrl?: string | null,
  slug?: string | null
): string | null {
  const trimmed = typeof rawUrl === 'string' ? rawUrl.trim() : '';
  if (trimmed.startsWith('/courses/') && !trimmed.startsWith('//')) {
    return trimmed;
  }
  const cleanSlug = typeof slug === 'string' ? slug.trim() : '';
  if (cleanSlug) {
    return `/courses/${encodeURIComponent(cleanSlug)}`;
  }
  return null;
}

export function formatReminderDaysSummary(daysOfWeek?: number[] | null): string {
  if (!Array.isArray(daysOfWeek) || daysOfWeek.length === 0) return 'Chưa chọn ngày';
  const uniqueSorted = Array.from(new Set(daysOfWeek)).sort((a, b) => a - b);
  if (uniqueSorted.length === 7) return 'Hàng ngày';
  if (uniqueSorted.length === 2 && uniqueSorted[0] === 6 && uniqueSorted[1] === 7) {
    return 'Cuối tuần';
  }
  if (uniqueSorted.length === 5 && uniqueSorted[0] === 1 && uniqueSorted[4] === 5) {
    return 'T2–T6';
  }
  return uniqueSorted
    .map((d) => WEEKDAY_OPTIONS.find((w) => w.isoDay === d)?.shortLabel || `T${d + 1}`)
    .join(', ');
}

export function formatVietnamDateTime(isoString?: string | null): string | null {
  if (!isoString) return null;
  const parsed = new Date(isoString);
  if (Number.isNaN(parsed.getTime())) return null;

  return new Intl.DateTimeFormat('vi-VN', {
    timeZone: 'Asia/Ho_Chi_Minh',
    weekday: 'short',
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: false,
  }).format(parsed);
}

export function getReminderTypeLabel(type?: ReminderDeliveryReminderType | string | null): string {
  switch (type) {
    case 'STREAK_AT_RISK':
      return 'Bảo vệ chuỗi Streak';
    case 'INACTIVITY_NUDGE':
      return 'Nhắc quay lại khóa học';
    case 'NONE':
      return 'Đánh giá lịch nhắc';
    case 'DAILY_STUDY':
    default:
      return 'Nhắc học hàng ngày';
  }
}

export function getSelectionTierLabel(tier?: SelectionTier | string | null, progress?: number): string {
  if (tier === 'IN_PROGRESS') {
    const pct = typeof progress === 'number' ? Math.round(progress) : 0;
    return `Đang học (${pct}%)`;
  }
  return 'Chưa bắt đầu (0%)';
}

export function getReminderChannelLabel(channel?: ReminderChannel | string | null): string {
  switch (channel) {
    case 'EMAIL':
      return 'Email';
    case 'SYSTEM':
      return 'Hệ thống';
    case 'IN_APP':
    default:
      return 'Trong ứng dụng';
  }
}

export function getSkipOrFailureReasonLabel(reason?: string | null): string {
  switch (reason) {
    case 'NO_ELIGIBLE_ENROLLMENT':
      return 'Chưa có khóa học đã ghi danh nào đang học dở';
    case 'COURSE_STUDIED_TODAY':
      return 'Bạn đã học khóa mục tiêu trong hôm nay';
    case 'ALL_CHANNELS_DISABLED':
      return 'Tất cả kênh nhận thông báo đang tắt';
    default:
      return reason && reason.trim() ? reason.trim() : 'Không cần gửi lần này';
  }
}

export function getDeliveryStatusDisplay(
  delivery: Pick<
    StudyReminderDeliveryV2,
    'status' | 'skipOrFailureReason' | 'skipReason' | 'failureReason' | 'metadata'
  >
): { label: string; detail: string | null; badgeClass: string } {
  const rawReason =
    delivery.skipOrFailureReason ??
    delivery.skipReason ??
    delivery.failureReason ??
    (typeof delivery.metadata?.skipReason === 'string' ? delivery.metadata.skipReason : null);

  switch (delivery.status) {
    case 'DELIVERED':
      return {
        label: 'Đã gửi',
        detail: delivery.metadata?.isTest ? 'Nhắc nhở thử nghiệm' : null,
        badgeClass:
          'bg-emerald-50 dark:bg-emerald-950/50 text-emerald-700 dark:text-emerald-300 border-emerald-200 dark:border-emerald-800/60',
      };
    case 'SKIPPED':
      return {
        label: 'Đã bỏ qua',
        detail: getSkipOrFailureReasonLabel(rawReason),
        badgeClass:
          'bg-amber-50 dark:bg-amber-950/40 text-amber-700 dark:text-amber-300 border-amber-200 dark:border-amber-800/60',
      };
    case 'FAILED':
      return {
        label: 'Thất bại',
        detail: rawReason ? getSkipOrFailureReasonLabel(rawReason) : 'Không thể gửi kênh này',
        badgeClass:
          'bg-rose-50 dark:bg-rose-950/40 text-rose-700 dark:text-rose-300 border-rose-200 dark:border-rose-800/60',
      };
    case 'CLAIMED':
    default:
      return {
        label: 'Đang xử lý',
        detail: null,
        badgeClass:
          'bg-slate-100 dark:bg-slate-800 text-slate-600 dark:text-slate-300 border-slate-200 dark:border-slate-700',
      };
  }
}

export function normalizeStudyReminderError(
  err: unknown,
  fallback = 'Không thể xử lý cài đặt nhắc nhở học tập. Vui lòng thử lại.'
): string {
  if (err instanceof AppApiError) {
    if (err.statusCode === 0) {
      return err.message || 'Không thể kết nối đến máy chủ. Vui lòng kiểm tra kết nối mạng hoặc thử lại sau.';
    }
    if (err.statusCode === 401) {
      const rawRecord =
        err.raw && typeof err.raw === 'object'
          ? (err.raw as { error?: unknown; message?: unknown })
          : null;
      const rawText = String(rawRecord?.error ?? rawRecord?.message ?? err.message ?? '').toLowerCase();
      const isTokenExpiry =
        rawText.includes('jwt expired') ||
        rawText.includes('token') ||
        rawText.includes('phiên');
      if (isTokenExpiry) {
        return 'Phiên đăng nhập đã hết hạn. Vui lòng đăng nhập lại để quản lý nhắc nhở học tập.';
      }
      return `Không thể xác thực tài khoản với dịch vụ nhắc nhở (HTTP 401: ${err.message || 'Unauthorized'}).`;
    }
    if (err.statusCode === 404) {
      return err.message || 'Không tìm thấy tài khoản học viên đang hoạt động.';
    }
    if (err.statusCode === 400) {
      if (err.validationErrors && typeof err.validationErrors === 'object') {
        const firstVal = Object.values(err.validationErrors).find(
          (val) => typeof val === 'string' && val.trim().length > 0
        );
        if (firstVal) return firstVal;
      }
      const rawPayload = err.raw as { errors?: Record<string, string>; message?: string } | undefined;
      if (rawPayload?.errors && typeof rawPayload.errors === 'object') {
        const firstMsg = Object.values(rawPayload.errors).find(
          (val) => typeof val === 'string' && val.trim().length > 0
        );
        if (firstMsg) return firstMsg;
      }
      if (err.message) return err.message;
      return 'Dữ liệu cài đặt nhắc nhở không hợp lệ. Vui lòng kiểm tra lại.';
    }
    if (err.statusCode >= 500) {
      return err.message && !err.message.startsWith('Yêu cầu thất bại')
        ? err.message
        : 'Hệ thống nhắc nhở học tập đang tạm bận. Vui lòng thử lại sau ít phút.';
    }
    return err.message || fallback;
  }

  if (err instanceof Error && err.message) {
    return err.message;
  }

  return fallback;
}
