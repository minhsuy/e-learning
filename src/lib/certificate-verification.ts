import {
  ApiCertificatePublicVerification,
  CertificateVerificationStatus,
} from '@/types/certificate';

/**
 * TMDEMY — Certificate Verification Normalization & Formatting Helpers (PORTFOLIO-01 / PRT-04 & PRT-11)
 *
 * Aligns backend canonical payload (`issuedAt`, `student.displayName`, `course.image`,
 * `instructor.displayName`, `status`) with legacy alias fields (`issueDate`, `student.username`,
 * `student.name`, `course.thumbnail`, `course.author.name`) so the UI never displays
 * `Invalid Date` or missing student/instructor names.
 */

function asRecord(value: unknown): Record<string, unknown> {
  return value && typeof value === 'object' ? (value as Record<string, unknown>) : {};
}

function asNonEmptyString(value: unknown): string {
  return typeof value === 'string' && value.trim() ? value.trim() : '';
}

function normalizeStatus(rawStatus: unknown, rawIsValid: unknown): CertificateVerificationStatus {
  if (rawStatus === 'VERIFIED' || rawStatus === 'INVALID' || rawStatus === 'REVOKED') {
    return rawStatus;
  }
  if (rawIsValid === false) return 'INVALID';
  return 'VERIFIED';
}

export function normalizeCertificateVerification(raw: unknown): ApiCertificatePublicVerification {
  const data = asRecord(raw);
  const rawStudent = asRecord(data.student);
  const rawCourse = asRecord(data.course);
  const rawCourseAuthor = asRecord(rawCourse.author);
  const rawInstructor = asRecord(data.instructor);

  const status = normalizeStatus(data.status, data.isValid);
  const isValid = typeof data.isValid === 'boolean' ? data.isValid : status === 'VERIFIED';

  const issuedAt = asNonEmptyString(data.issuedAt) || asNonEmptyString(data.issueDate);
  const issueDate = asNonEmptyString(data.issueDate) || issuedAt;

  const studentDisplayName =
    asNonEmptyString(rawStudent.displayName) ||
    asNonEmptyString(rawStudent.username) ||
    asNonEmptyString(rawStudent.name) ||
    'Học viên TMdemy';

  const studentUsername = asNonEmptyString(rawStudent.username) || studentDisplayName;
  const portfolioSlug = asNonEmptyString(rawStudent.portfolioSlug) || null;

  const instructorDisplayName =
    asNonEmptyString(rawInstructor.displayName) ||
    asNonEmptyString(rawInstructor.username) ||
    asNonEmptyString(rawCourseAuthor.displayName) ||
    asNonEmptyString(rawCourseAuthor.username) ||
    asNonEmptyString(rawCourseAuthor.name) ||
    'Giảng viên TMdemy';

  const instructorUsername = asNonEmptyString(rawInstructor.username) || instructorDisplayName;

  const courseImage =
    asNonEmptyString(rawCourse.image) || asNonEmptyString(rawCourse.thumbnail) || '';

  const techniques = Array.isArray(rawCourse.techniques)
    ? rawCourse.techniques
        .map((item) => (typeof item === 'string' ? item.trim() : ''))
        .filter((item): item is string => Boolean(item))
    : [];

  const code = asNonEmptyString(data.code);
  const grade = typeof data.grade === 'number' && Number.isFinite(data.grade)
    ? data.grade
    : Number(data.grade) || 0;

  return {
    isValid,
    status,
    code,
    grade,
    issuedAt,
    issueDate,
    certificateUrl: asNonEmptyString(data.certificateUrl),
    verifyUrl: asNonEmptyString(data.verifyUrl) || (code ? `/verify/${encodeURIComponent(code)}` : undefined),
    student: {
      displayName: studentDisplayName,
      username: studentUsername,
      name: studentDisplayName,
      avatar: asNonEmptyString(rawStudent.avatar),
      portfolioSlug,
    },
    course: {
      title: asNonEmptyString(rawCourse.title) || 'Khóa học TMdemy',
      slug: asNonEmptyString(rawCourse.slug),
      image: courseImage,
      thumbnail: courseImage,
      level: asNonEmptyString(rawCourse.level) || undefined,
      categoryName: asNonEmptyString(rawCourse.categoryName) || null,
      techniques,
      author: {
        name: instructorDisplayName,
        displayName: instructorDisplayName,
        username: instructorUsername,
      },
    },
    instructor: {
      displayName: instructorDisplayName,
      username: instructorUsername,
    },
  };
}

/**
 * Formats an ISO issuance date safely for `vi-VN` display.
 * Guaranteed NEVER to return `'Invalid Date'`.
 */
export function formatCertificateIssuedDate(dateValue?: string | null): string {
  if (!dateValue || typeof dateValue !== 'string' || !dateValue.trim()) {
    return 'Chưa cập nhật';
  }
  const parsed = new Date(dateValue.trim());
  if (Number.isNaN(parsed.getTime())) {
    return 'Chưa cập nhật';
  }
  return parsed.toLocaleDateString('vi-VN', {
    day: '2-digit',
    month: '2-digit',
    year: 'numeric',
  });
}

export function getCanonicalCertificateVerifyPath(code: string): string {
  return `/verify/${encodeURIComponent(code.trim())}`;
}
