import { describe, expect, it } from "vitest";
import { sortActivitiesBySourceDate } from "@/lib/activity-sorting";
import type { Activity } from "@/lib/types";

describe("activity-sorting", () => {
  describe("sortActivitiesBySourceDate", () => {
    it("should sort by sourcePublishedAt descending (nulls last)", () => {
      const activities: Partial<Activity>[] = [
        { id: "1", title: "No source date 1", startTime: "2026-06-01T00:00:00.000Z" },
        { id: "2", title: "Has source date 2", sourcePublishedAt: "2026-06-10T00:00:00.000Z", startTime: "2026-06-01T00:00:00.000Z" },
        { id: "3", title: "Has source date 3", sourcePublishedAt: "2026-06-12T00:00:00.000Z", startTime: "2026-06-01T00:00:00.000Z" },
      ];

      const sorted = sortActivitiesBySourceDate(activities as Activity[]);

      expect(sorted.map((a) => a.id)).toEqual(["3", "2", "1"]);
    });

    it("should fallback to createdAt descending when sourcePublishedAt is missing", () => {
      const activities: Partial<Activity>[] = [
        { id: "1", title: "Oldest create", createdAt: "2026-06-01T00:00:00.000Z", startTime: "2026-06-01T00:00:00.000Z" },
        { id: "2", title: "Newest create", createdAt: "2026-06-05T00:00:00.000Z", startTime: "2026-06-01T00:00:00.000Z" },
        { id: "3", title: "Middle create", createdAt: "2026-06-03T00:00:00.000Z", startTime: "2026-06-01T00:00:00.000Z" },
      ];

      const sorted = sortActivitiesBySourceDate(activities as Activity[]);

      expect(sorted.map((a) => a.id)).toEqual(["2", "3", "1"]);
    });

    it("should fallback to startTime descending when both sourcePublishedAt and createdAt are missing", () => {
      const activities: Partial<Activity>[] = [
        { id: "1", title: "Oldest start", startTime: "2026-06-01T00:00:00.000Z" },
        { id: "2", title: "Newest start", startTime: "2026-06-05T00:00:00.000Z" },
        { id: "3", title: "Middle start", startTime: "2026-06-03T00:00:00.000Z" },
      ];

      const sorted = sortActivitiesBySourceDate(activities as Activity[]);

      expect(sorted.map((a) => a.id)).toEqual(["2", "3", "1"]);
    });

    it("should correctly combine all sort rules", () => {
      const activities: Partial<Activity>[] = [
        { id: "A", title: "Only start time", startTime: "2026-06-20T00:00:00.000Z" },
        { id: "B", title: "Has created At", createdAt: "2026-06-15T00:00:00.000Z", startTime: "2026-06-01T00:00:00.000Z" },
        { id: "C", title: "Has newer source date", sourcePublishedAt: "2026-06-12T00:00:00.000Z", startTime: "2026-06-01T00:00:00.000Z" },
        { id: "D", title: "Has older source date", sourcePublishedAt: "2026-06-10T00:00:00.000Z", startTime: "2026-06-01T00:00:00.000Z" },
      ];

      const sorted = sortActivitiesBySourceDate(activities as Activity[]);

      // source dates first (newest to oldest), then created at, then start time
      expect(sorted.map((a) => a.id)).toEqual(["C", "D", "B", "A"]);
    });
  });
});
