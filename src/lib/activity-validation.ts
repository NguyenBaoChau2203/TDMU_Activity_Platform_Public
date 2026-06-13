import type { ActivityMode, ActivityStatus, SourceType } from "@/lib/types";

export type ActivityFormInput = {
  title: string;
  summary?: string;
  description: string;
  organizationId: string;
  categoryId: string;
  facultyId?: string;
  tagIds?: string[];
  startTime: string;
  endTime?: string;
  registrationDeadline?: string;
  location?: string;
  mode: ActivityMode;
  registrationUrl?: string;
  sourceUrl?: string;
  sourceType?: SourceType;
  /** Optional: ISO timestamp of the original publication at source (e.g. fanpage post date). Admin-entered manually. */
  sourcePublishedAt?: string;
  posterUrl?: string;
  status: ActivityStatus;
};

export function validateActivityInput(input: ActivityFormInput) {
  const errors: string[] = [];

  if (!input.title.trim()) errors.push("Tiêu đề là bắt buộc.");
  if (!input.organizationId) errors.push("Đơn vị tổ chức là bắt buộc.");
  if (!input.categoryId) errors.push("Phân loại là bắt buộc.");
  if (!input.startTime) errors.push("Thời gian bắt đầu là bắt buộc.");
  if (!input.description.trim()) errors.push("Mô tả là bắt buộc.");
  if (!isActivityMode(input.mode)) errors.push("Hình thức hoạt động không hợp lệ.");
  if (!isActivityStatus(input.status)) errors.push("Trạng thái hoạt động không hợp lệ.");
  if (input.sourceUrl && !isHttpUrl(input.sourceUrl)) errors.push("Source URL phải là liên kết http/https hợp lệ.");
  if (input.sourceType && !isSourceType(input.sourceType)) {
    errors.push("Loai nguon hoat dong khong hop le.");
  }
  if (input.registrationUrl && !isHttpUrl(input.registrationUrl)) {
    errors.push("Link đăng ký phải là liên kết http/https hợp lệ.");
  }
  if (input.posterUrl && !isPosterReference(input.posterUrl)) {
    errors.push("Poster URL phải là http/https hoặc đường dẫn bắt đầu bằng /.");
  }
  if (input.endTime && input.startTime && new Date(input.endTime) < new Date(input.startTime)) {
    errors.push("Thời gian kết thúc phải sau thời gian bắt đầu.");
  }
  if (input.sourcePublishedAt && !isValidIsoTimestamp(input.sourcePublishedAt)) {
    errors.push("Ngày đăng nguồn không hợp lệ. Vui lòng chọn lại.");
  }

  return errors;
}

export function isActivityStatus(value: string): value is ActivityStatus {
  return value === "draft" || value === "pending" || value === "published" || value === "expired";
}

export function isActivityMode(value: string): value is ActivityMode {
  return value === "online" || value === "offline" || value === "hybrid";
}

export function isSourceType(value: string): value is SourceType {
  return value === "manual" || value === "facebook" || value === "website" || value === "google_form" || value === "other";
}

export function cleanOptionalString(value?: string | null) {
  const trimmed = value?.trim();
  return trimmed ? trimmed : undefined;
}

export function toIsoWithVietnamOffset(value: string) {
  if (value.includes("+") || value.endsWith("Z")) return value;
  if (value.length === 16) return `${value}:00+07:00`;
  return `${value}+07:00`;
}

export function optionalDateTime(value?: string) {
  const trimmed = cleanOptionalString(value);
  return trimmed ? toIsoWithVietnamOffset(trimmed) : undefined;
}

function isHttpUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function isPosterReference(value: string) {
  return value.startsWith("/") || isHttpUrl(value);
}

export function isValidIsoTimestamp(value: string) {
  if (!value.trim()) return false;
  const d = new Date(value);
  return !isNaN(d.getTime());
}
