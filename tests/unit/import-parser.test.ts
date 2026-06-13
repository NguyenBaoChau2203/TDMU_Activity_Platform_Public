import { describe, expect, it } from "vitest";
import { parseAssistedImport } from "@/lib/import-parser";
import {
  classifyFanpagePostRelevance,
  screenFanpagePostBatch,
} from "@/lib/fanpage-post-screening";

describe("assisted import parser", () => {
  it("extracts editable activity suggestions from a Vietnamese fanpage post", () => {
    const suggestion = parseAssistedImport({
      sourceUrl: "https://www.facebook.com/tdmu.youth/posts/demo",
      rawText: `
        [THÔNG BÁO] Chiến dịch Chủ nhật xanh
        Thời gian: ngày 05/06/2026, 08:00 - 11:30
        Địa điểm: Sân trung tâm TDMU
        Hạn đăng ký: 04/06/2026 20:00
        Link đăng ký: https://forms.gle/chunhatxanh
        Hoạt động tình nguyện vì cộng đồng.
      `,
    });

    expect(suggestion.title).toBe("[THÔNG BÁO] Chiến dịch Chủ nhật xanh");
    expect(suggestion.summary).toBe("Hoạt động tình nguyện vì cộng đồng.");
    expect(suggestion.summary).not.toContain("Link đăng ký");
    expect(suggestion.description).toBe("Hoạt động tình nguyện vì cộng đồng.");
    expect(suggestion.description).not.toContain("Link đăng ký");
    expect(suggestion.startTime).toBe("2026-06-05T08:00");
    expect(suggestion.endTime).toBe("2026-06-05T11:30");
    expect(suggestion.registrationDeadline).toBe("2026-06-04T20:00");
    expect(suggestion.location).toBe("Sân trung tâm TDMU");
    expect(suggestion.registrationUrl).toBe("https://forms.gle/chunhatxanh");
    expect(suggestion.sourceUrl).toBe("https://www.facebook.com/tdmu.youth/posts/demo");
    expect(suggestion.categoryId).toBe("cat-volunteer");
    expect(suggestion.tagIds).toContain("tag-registration");
    expect(suggestion.mode).toBe("offline");
    expect(suggestion.warnings).toEqual([]);
  });

  it("supports dd-mm-yyyy, 8h00 time, deadline keywords, and hybrid mode", () => {
    const suggestion = parseAssistedImport({
      rawText: `
        Workshop kỹ năng học tập số
        Thời gian: 07-06-2026 lúc 8h00 đến 10h30
        Tại phòng B2.01 và Google Meet
        Đăng ký trước 06-06-2026
        Form đăng ký: https://example.com/form
      `,
    });

    expect(suggestion.startTime).toBe("2026-06-07T08:00");
    expect(suggestion.endTime).toBe("2026-06-07T10:30");
    expect(suggestion.registrationDeadline).toBe("2026-06-06T23:59");
    expect(suggestion.location).toBe("phòng B2.01 và Google Meet");
    expect(suggestion.registrationUrl).toBe("https://example.com/form");
    expect(suggestion.mode).toBe("hybrid");
  });

  it("prefers Google Forms URLs and keeps training point text private", () => {
    const suggestion = parseAssistedImport({
      rawText: `
        Tập huấn cán bộ lớp
        Ngày 10/06/2026 7h30
        Địa điểm: Hội trường 2
        Xem thông tin: https://tdmu.edu.vn/news
        Đăng ký tại https://docs.google.com/forms/d/e/demo/viewform
        Nội dung có thể được ghi nhận điểm rèn luyện theo thông báo riêng.
      `,
    });

    expect(suggestion.registrationUrl).toBe("https://docs.google.com/forms/d/e/demo/viewform");
    expect(suggestion.reviewNotes.join(" ")).toContain("Nội dung nhắc đến điểm/minh chứng");
    expect(suggestion.summary).not.toContain("điểm rèn luyện");
    expect(suggestion.summary).not.toContain("https://");
    expect(suggestion.description).not.toContain("điểm rèn luyện");
    expect(suggestion.description).not.toContain("https://");
    expect(suggestion.tagIds).toContain("tag-workshop");
  });

  it("returns warnings instead of throwing for ambiguous content", () => {
    const suggestion = parseAssistedImport({
      rawText: "Thông báo sẽ cập nhật sau. Mọi người theo dõi fanpage nhé.",
      sourceUrl: "not-a-url",
    });

    expect(suggestion.description).toBeUndefined();
    expect(suggestion.startTime).toBeUndefined();
    expect(suggestion.location).toBeUndefined();
    expect(suggestion.confidence).toBe("low");
    expect(suggestion.warnings).toEqual(
      expect.arrayContaining([
        "Parser chưa tìm thấy ngày/giờ bắt đầu rõ ràng.",
        "Parser chưa tìm thấy địa điểm rõ ràng.",
        "Parser chưa tạo được mô tả an toàn; admin cần viết mô tả trước khi lưu.",
        "Source URL cần được kiểm tra vì không phải liên kết http/https hợp lệ.",
      ]),
    );
  });

  it("classifies activity-like fanpage posts as review candidates", () => {
    const relevance = classifyFanpagePostRelevance({
      sourceUrl: "https://www.facebook.com/tdmu.youth/posts/123",
      rawText: `
        Workshop kỹ năng viết CV cho sinh viên
        Thời gian: 12/07/2026 08:00
        Địa điểm: Hội trường 1
        Link đăng ký: https://forms.gle/cv-demo
      `,
    });

    expect(relevance.label).toBe("likely_activity");
    expect(relevance.recommendation).toBe("review");
    expect(relevance.score).toBeGreaterThanOrEqual(70);
    expect(relevance.reasons.join(" ")).toContain("đăng ký");
    expect(relevance.warnings).toEqual([]);
  });

  it("keeps non-activity fanpage posts low priority without crashing", () => {
    const relevance = classifyFanpagePostRelevance({
      rawText: "Chúc mừng đội tuyển đã đạt giải. Album ảnh sẽ cập nhật sau.",
    });

    expect(relevance.label).toBe("unlikely_activity");
    expect(relevance.recommendation).toBe("skip");
    expect(relevance.score).toBeLessThan(40);
    expect(relevance.warnings.join(" ")).toContain("Thiếu");
  });

  it("screens a manually pasted batch into reviewable candidates", () => {
    const candidates = screenFanpagePostBatch({
      batchText: `
        Source: https://www.facebook.com/tdmu.youth/posts/a
        Hội thảo kỹ năng học tập số
        Thời gian: 15/07/2026 08:00
        Địa điểm: Phòng B2.01
        Đăng ký: https://forms.gle/study
        ---
        Nguồn: https://www.facebook.com/tdmu.club/posts/b
        Album ảnh sinh hoạt CLB tuần này.
      `,
    });

    expect(candidates).toHaveLength(2);
    expect(candidates[0]).toMatchObject({
      id: "candidate-1",
      sourceUrl: "https://www.facebook.com/tdmu.youth/posts/a",
      relevance: expect.objectContaining({ label: "likely_activity", recommendation: "review" }),
    });
    expect(candidates[0]?.suggestion.title).toBe("Hội thảo kỹ năng học tập số");
    expect(candidates[1]).toMatchObject({
      id: "candidate-2",
      sourceUrl: "https://www.facebook.com/tdmu.club/posts/b",
      relevance: expect.objectContaining({ label: "unlikely_activity", recommendation: "skip" }),
    });
  });
});
