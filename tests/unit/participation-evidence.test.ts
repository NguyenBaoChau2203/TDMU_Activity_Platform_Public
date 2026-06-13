import { describe, expect, it } from "vitest";
import {
  buildEvidenceStoragePath,
  ensureEvidenceFileName,
  EVIDENCE_MAX_FILES_PER_ACTIVITY,
  EVIDENCE_MAX_FILE_BYTES,
  EVIDENCE_MAX_TOTAL_BYTES_PER_USER,
  isAllowedEvidenceMimeType,
  isOwnedEvidencePath,
  sanitizeEvidenceFileName,
  validateEvidenceUpload,
} from "@/lib/participation-evidence";

describe("participation evidence validation", () => {
  it("documents the approved 5MB and one-file evidence limits", () => {
    expect(EVIDENCE_MAX_FILE_BYTES).toBe(5 * 1024 * 1024);
    expect(EVIDENCE_MAX_FILES_PER_ACTIVITY).toBe(1);
  });

  it("accepts allowed image and pdf MIME types", () => {
    for (const mime of ["image/jpeg", "image/png", "image/webp", "application/pdf"]) {
      expect(isAllowedEvidenceMimeType(mime)).toBe(true);
    }
  });

  it("rejects video and other MIME types", () => {
    for (const mime of ["video/mp4", "image/gif", "text/plain", "application/zip"]) {
      expect(isAllowedEvidenceMimeType(mime)).toBe(false);
    }
  });

  it("rejects a disallowed MIME type with a clear message", () => {
    const result = validateEvidenceUpload({
      mimeType: "video/mp4",
      sizeBytes: 1024,
      existingCount: 0,
      existingTotalBytes: 0,
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.message).toContain("video");
    }
  });

  it("rejects files over 5MB", () => {
    const result = validateEvidenceUpload({
      mimeType: "image/png",
      sizeBytes: EVIDENCE_MAX_FILE_BYTES + 1,
      existingCount: 0,
      existingTotalBytes: 0,
    });

    expect(result.ok).toBe(false);
  });

  it("accepts a file exactly at the 5MB boundary", () => {
    const result = validateEvidenceUpload({
      mimeType: "image/png",
      sizeBytes: EVIDENCE_MAX_FILE_BYTES,
      existingCount: 0,
      existingTotalBytes: 0,
    });

    expect(result.ok).toBe(true);
  });

  it("rejects when already at the per-activity file count limit", () => {
    const result = validateEvidenceUpload({
      mimeType: "image/png",
      sizeBytes: 1024,
      existingCount: EVIDENCE_MAX_FILES_PER_ACTIVITY,
      existingTotalBytes: 0,
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.message).toContain(String(EVIDENCE_MAX_FILES_PER_ACTIVITY));
    }
  });

  it("rejects when the upload would exceed the per-user quota", () => {
    const result = validateEvidenceUpload({
      mimeType: "image/png",
      sizeBytes: 1024,
      existingCount: 1,
      existingTotalBytes: EVIDENCE_MAX_TOTAL_BYTES_PER_USER,
    });

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.message).toContain("100MB");
    }
  });

  it("rejects empty or invalid sizes", () => {
    expect(
      validateEvidenceUpload({
        mimeType: "image/png",
        sizeBytes: 0,
        existingCount: 0,
        existingTotalBytes: 0,
      }).ok,
    ).toBe(false);
  });
});

describe("participation evidence path and file name", () => {
  it("sanitizes unsafe file names", () => {
    expect(sanitizeEvidenceFileName("../../etc/passwd")).toBe("passwd");
    expect(sanitizeEvidenceFileName("ảnh minh chứng (1).png")).toBe("anh-minh-chung-1-.png");
    expect(sanitizeEvidenceFileName("")).toBe("evidence");
  });

  it("ensures the file name carries the correct extension", () => {
    expect(ensureEvidenceFileName("proof", "application/pdf")).toBe("proof.pdf");
    expect(ensureEvidenceFileName("proof.pdf", "application/pdf")).toBe("proof.pdf");
    expect(ensureEvidenceFileName("photo.jpg", "image/jpeg")).toBe("photo.jpg");
  });

  it("builds a user-scoped storage path", () => {
    const path = buildEvidenceStoragePath({
      userId: "user-1",
      activityId: "activity-1",
      uuid: "uuid-1",
      fileName: "proof.png",
      mimeType: "image/png",
    });

    expect(path).toBe("evidence/user-1/activity-1/uuid-1-proof.png");
    expect(isOwnedEvidencePath(path, "user-1")).toBe(true);
    expect(isOwnedEvidencePath(path, "user-2")).toBe(false);
  });
});
