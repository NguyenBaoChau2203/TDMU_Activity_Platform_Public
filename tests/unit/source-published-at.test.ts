import { describe, expect, it } from "vitest";
import { isValidIsoTimestamp, validateActivityInput, type ActivityFormInput } from "@/lib/activity-validation";
import type { Activity } from "@/lib/types";

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function makeActivity(id: string, sourcePublishedAt?: string): Activity {
  return {
    id,
    slug: id,
    title: `Activity ${id}`,
    description: "desc",
    organizationId: "org",
    categoryId: "cat",
    tagIds: [],
    startTime: "2026-08-01T08:00:00+07:00",
    mode: "offline",
    status: "published",
    sourcePublishedAt,
    // Use a dummy string to represent created order (not on type directly; tested via sort logic)
  };
}

/** Replicates the sort logic applied in public-activity-loader. */
function sortBySourcePublishedAtThenCreated(
  activities: Activity[],
  createdOrder: Map<string, number>,
): Activity[] {
  return [...activities].sort((a, b) => {
    const aTs = a.sourcePublishedAt ? new Date(a.sourcePublishedAt).getTime() : null;
    const bTs = b.sourcePublishedAt ? new Date(b.sourcePublishedAt).getTime() : null;

    // Both have source_published_at: newer first
    if (aTs !== null && bTs !== null) return bTs - aTs;
    // Only a has it: a comes first
    if (aTs !== null) return -1;
    // Only b has it: b comes first
    if (bTs !== null) return 1;
    // Neither has it: fallback to created_at desc (lower index = created earlier → comes later)
    const aCreated = createdOrder.get(a.id) ?? 0;
    const bCreated = createdOrder.get(b.id) ?? 0;
    return bCreated - aCreated;
  });
}

// ---------------------------------------------------------------------------
// Sort / fallback tests
// ---------------------------------------------------------------------------

describe("source_published_at sort logic", () => {
  it("puts activities with newer sourcePublishedAt first", () => {
    const older = makeActivity("a", "2026-06-01T08:00:00+07:00");
    const newer = makeActivity("b", "2026-06-10T08:00:00+07:00");
    const createdOrder = new Map([["a", 1], ["b", 2]]);

    const sorted = sortBySourcePublishedAtThenCreated([older, newer], createdOrder);
    expect(sorted[0].id).toBe("b");
    expect(sorted[1].id).toBe("a");
  });

  it("puts activities with sourcePublishedAt before activities without it", () => {
    const withDate = makeActivity("with", "2026-05-01T08:00:00+07:00");
    const withoutDate = makeActivity("without");
    const createdOrder = new Map([["with", 1], ["without", 2]]);

    const sorted = sortBySourcePublishedAtThenCreated([withoutDate, withDate], createdOrder);
    expect(sorted[0].id).toBe("with");
    expect(sorted[1].id).toBe("without");
  });

  it("falls back to created_at desc for activities without sourcePublishedAt", () => {
    const createdEarlier = makeActivity("early");
    const createdLater = makeActivity("late");
    // createdLater has higher "created" sequence number → should come first in desc
    const createdOrder = new Map([["early", 1], ["late", 2]]);

    const sorted = sortBySourcePublishedAtThenCreated([createdEarlier, createdLater], createdOrder);
    expect(sorted[0].id).toBe("late");
    expect(sorted[1].id).toBe("early");
  });

  it("handles a mix of activities with and without sourcePublishedAt in the correct order", () => {
    const a = makeActivity("a", "2026-06-05T08:00:00+07:00"); // has date
    const b = makeActivity("b", "2026-06-01T08:00:00+07:00"); // has older date
    const c = makeActivity("c"); // no date, created later
    const d = makeActivity("d"); // no date, created earlier
    const createdOrder = new Map([["a", 1], ["b", 2], ["c", 4], ["d", 3]]);

    const sorted = sortBySourcePublishedAtThenCreated([d, c, b, a], createdOrder);
    expect(sorted.map((x) => x.id)).toEqual(["a", "b", "c", "d"]);
  });
});

// ---------------------------------------------------------------------------
// Validation tests for sourcePublishedAt field
// ---------------------------------------------------------------------------

const baseInput: ActivityFormInput = {
  title: "Test",
  description: "desc",
  organizationId: "org",
  categoryId: "cat",
  startTime: "2026-08-01T08:00",
  mode: "offline",
  status: "draft",
};

describe("validateActivityInput - sourcePublishedAt", () => {
  it("accepts empty sourcePublishedAt (field is optional)", () => {
    const errors = validateActivityInput({ ...baseInput, sourcePublishedAt: "" });
    expect(errors).toEqual([]);
  });

  it("accepts undefined sourcePublishedAt", () => {
    const errors = validateActivityInput({ ...baseInput });
    expect(errors).toEqual([]);
  });

  it("accepts a valid ISO datetime string", () => {
    const errors = validateActivityInput({
      ...baseInput,
      sourcePublishedAt: "2026-06-10T09:30",
    });
    expect(errors).toEqual([]);
  });

  it("accepts a valid ISO datetime with timezone offset", () => {
    const errors = validateActivityInput({
      ...baseInput,
      sourcePublishedAt: "2026-06-10T09:30:00+07:00",
    });
    expect(errors).toEqual([]);
  });

  it("rejects a clearly invalid timestamp string", () => {
    const errors = validateActivityInput({
      ...baseInput,
      sourcePublishedAt: "not-a-date",
    });
    expect(errors).toContain("Ngày đăng nguồn không hợp lệ. Vui lòng chọn lại.");
  });

  it("rejects a whitespace-only string as invalid", () => {
    const errors = validateActivityInput({
      ...baseInput,
      sourcePublishedAt: "   ",
    });
    // whitespace-only is treated as invalid by isValidIsoTimestamp
    // (the validator sees it as NaN after trim)
    expect(errors).toContain("Ngày đăng nguồn không hợp lệ. Vui lòng chọn lại.");
  });
});

// ---------------------------------------------------------------------------
// isValidIsoTimestamp unit tests
// ---------------------------------------------------------------------------

describe("isValidIsoTimestamp", () => {
  it("returns false for empty string", () => {
    expect(isValidIsoTimestamp("")).toBe(false);
  });

  it("returns false for whitespace-only", () => {
    expect(isValidIsoTimestamp("   ")).toBe(false);
  });

  it("returns false for random text", () => {
    expect(isValidIsoTimestamp("abc")).toBe(false);
  });

  it("returns true for datetime-local format", () => {
    expect(isValidIsoTimestamp("2026-06-10T08:00")).toBe(true);
  });

  it("returns true for full ISO with timezone", () => {
    expect(isValidIsoTimestamp("2026-06-10T08:00:00+07:00")).toBe(true);
  });

  it("returns true for date-only string", () => {
    expect(isValidIsoTimestamp("2026-06-10")).toBe(true);
  });
});
