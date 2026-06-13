import { describe, expect, it } from "vitest";
import {
  normalizeEvidenceReviewStatus,
  normalizeReviewNote,
} from "@/lib/evidence-review";

describe("evidence review helpers", () => {
  it("accepts only the Phase 7 review statuses", () => {
    expect(normalizeEvidenceReviewStatus("pending")).toBe("pending");
    expect(normalizeEvidenceReviewStatus("accepted")).toBe("accepted");
    expect(normalizeEvidenceReviewStatus("rejected")).toBe("rejected");
    expect(() => normalizeEvidenceReviewStatus("official")).toThrow(
      "Trang thai review minh chung khong hop le.",
    );
  });

  it("trims internal notes and rejects overlong content", () => {
    expect(normalizeReviewNote("  can doi chieu voi danh sach khoa  ")).toBe(
      "can doi chieu voi danh sach khoa",
    );
    expect(normalizeReviewNote("   ")).toBeNull();
    expect(() => normalizeReviewNote("x".repeat(1001))).toThrow("1000 ky tu");
  });
});
