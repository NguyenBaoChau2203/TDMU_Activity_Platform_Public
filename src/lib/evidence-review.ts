import type { EvidenceReviewStatus } from "@/lib/types";

export const EVIDENCE_REVIEW_STATUSES: EvidenceReviewStatus[] = [
  "pending",
  "accepted",
  "rejected",
];

export const EVIDENCE_REVIEW_NOTE_MAX_LENGTH = 1000;

export const evidenceReviewLabels: Record<EvidenceReviewStatus, string> = {
  pending: "Đang chờ review",
  accepted: "Đã chấp nhận để đối chiếu",
  rejected: "Bị từ chối khi đối chiếu",
};

export function isEvidenceReviewStatus(value: string): value is EvidenceReviewStatus {
  return EVIDENCE_REVIEW_STATUSES.includes(value as EvidenceReviewStatus);
}

export function normalizeEvidenceReviewStatus(value: string): EvidenceReviewStatus {
  if (!isEvidenceReviewStatus(value)) {
    throw new Error("Trang thai review minh chung khong hop le.");
  }

  return value;
}

export function normalizeReviewNote(value: string | null | undefined) {
  const note = value?.trim() ?? "";

  if (!note) {
    return null;
  }

  if (note.length > EVIDENCE_REVIEW_NOTE_MAX_LENGTH) {
    throw new Error("Ghi chu review toi da 1000 ky tu.");
  }

  return note;
}
