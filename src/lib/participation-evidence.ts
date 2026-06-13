import type { EvidenceMimeType } from "@/lib/types";

export const EVIDENCE_BUCKET = "participation-evidence";

export const EVIDENCE_MAX_FILE_BYTES = 5 * 1024 * 1024; // 5 MB per file
export const EVIDENCE_MAX_FILES_PER_ACTIVITY = 1; // per (user, activity)
export const EVIDENCE_MAX_TOTAL_BYTES_PER_USER = 100 * 1024 * 1024; // 100 MB per user
export const EVIDENCE_SIGNED_URL_TTL_SECONDS = 300;

export const EVIDENCE_ALLOWED_MIME_TYPES: readonly EvidenceMimeType[] = [
  "image/jpeg",
  "image/png",
  "image/webp",
  "application/pdf",
];

const MIME_EXTENSIONS: Record<EvidenceMimeType, string> = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "application/pdf": "pdf",
};

export type EvidenceValidationInput = {
  mimeType: string;
  sizeBytes: number;
  existingCount: number;
  existingTotalBytes: number;
};

export type EvidenceValidationResult =
  | { ok: true; mimeType: EvidenceMimeType }
  | { ok: false; message: string };

export function isAllowedEvidenceMimeType(mimeType: string): mimeType is EvidenceMimeType {
  return (EVIDENCE_ALLOWED_MIME_TYPES as readonly string[]).includes(mimeType);
}

export function validateEvidenceUpload(input: EvidenceValidationInput): EvidenceValidationResult {
  const mimeType = input.mimeType.trim().toLowerCase();

  if (!isAllowedEvidenceMimeType(mimeType)) {
    return {
      ok: false,
      message: "Chỉ chấp nhận ảnh JPEG, PNG, WebP hoặc PDF. Không hỗ trợ video.",
    };
  }

  if (!Number.isFinite(input.sizeBytes) || input.sizeBytes <= 0) {
    return { ok: false, message: "Tệp không hợp lệ hoặc rỗng." };
  }

  if (input.sizeBytes > EVIDENCE_MAX_FILE_BYTES) {
    return {
      ok: false,
      message: "Tệp vượt quá 5MB. Vui lòng chọn tệp nhỏ hơn.",
    };
  }

  if (input.existingTotalBytes + input.sizeBytes > EVIDENCE_MAX_TOTAL_BYTES_PER_USER) {
    return {
      ok: false,
      message: "Bạn đã dùng hết 100MB dung lượng minh chứng.",
    };
  }

  if (input.existingCount >= EVIDENCE_MAX_FILES_PER_ACTIVITY) {
    return {
      ok: false,
      message: `Đã đạt tối đa ${EVIDENCE_MAX_FILES_PER_ACTIVITY} tệp minh chứng cho hoạt động này.`,
    };
  }

  return { ok: true, mimeType };
}

export function sanitizeEvidenceFileName(fileName: string): string {
  const trimmed = (fileName || "").trim();
  const base = trimmed.split(/[\\/]/).pop() ?? "";
  const normalized = base
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[^a-zA-Z0-9._-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^[.-]+/, "")
    .slice(0, 80);

  return normalized.length > 0 ? normalized : "evidence";
}

export function evidenceFileExtension(mimeType: EvidenceMimeType): string {
  return MIME_EXTENSIONS[mimeType];
}

export function ensureEvidenceFileName(fileName: string, mimeType: EvidenceMimeType): string {
  const safe = sanitizeEvidenceFileName(fileName);
  const extension = evidenceFileExtension(mimeType);

  if (safe.toLowerCase().endsWith(`.${extension}`)) {
    return safe;
  }

  return `${safe}.${extension}`;
}

export function buildEvidenceStoragePath(input: {
  userId: string;
  activityId: string;
  uuid: string;
  fileName: string;
  mimeType: EvidenceMimeType;
}): string {
  const safeName = ensureEvidenceFileName(input.fileName, input.mimeType);

  return `evidence/${input.userId}/${input.activityId}/${input.uuid}-${safeName}`;
}

export function isOwnedEvidencePath(storagePath: string, userId: string): boolean {
  const segments = storagePath.split("/");

  return segments[0] === "evidence" && segments[1] === userId;
}

export function formatEvidenceSize(sizeBytes: number): string {
  if (sizeBytes < 1024) {
    return `${sizeBytes} B`;
  }

  if (sizeBytes < 1024 * 1024) {
    return `${(sizeBytes / 1024).toFixed(0)} KB`;
  }

  return `${(sizeBytes / (1024 * 1024)).toFixed(1)} MB`;
}
