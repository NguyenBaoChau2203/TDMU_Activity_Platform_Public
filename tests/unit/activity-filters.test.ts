import { describe, expect, it } from "vitest";
import {
  DEFAULT_FILTERS,
  DEMO_REFERENCE_DATE,
  filterActivities,
  getPublishedActivities,
} from "@/lib/activity-filters";
import { activityFixtures } from "../fixtures/activities";

describe("activity filters", () => {
  it("shows only published activities publicly", () => {
    const published = getPublishedActivities(activityFixtures);

    expect(published).toHaveLength(7);
    expect(published.every((activity) => activity.status === "published")).toBe(true);
    expect(published.map((activity) => activity.slug)).not.toContain("ban-nhap-hoi-thao-doanh-nghiep");
    expect(published.map((activity) => activity.slug)).not.toContain("hoat-dong-da-het-han");
  });

  it("filters by organization replacing the old faculty filter", () => {
    const result = filterActivities(
      activityFixtures,
      {
        ...DEFAULT_FILTERS,
        organizationId: "org-economics-faculty",
      },
      DEMO_REFERENCE_DATE,
    );

    expect(result).toHaveLength(1);
    expect(result[0]?.slug).toBe("talkshow-cv-va-phong-van");
  });

  it("filters by organizer", () => {
    const result = filterActivities(
      activityFixtures,
      {
        ...DEFAULT_FILTERS,
        organizationId: "org-youth-union",
      },
      DEMO_REFERENCE_DATE,
    );

    expect(result.map((activity) => activity.slug)).toEqual([
      "giai-bong-da-sinh-vien-he-2026",
    ]);
  });

  it("filters by category", () => {
    const volunteer = filterActivities(
      activityFixtures,
      {
        ...DEFAULT_FILTERS,
        categoryId: "cat-volunteer",
      },
      DEMO_REFERENCE_DATE,
    );

    const community = filterActivities(
      activityFixtures,
      {
        ...DEFAULT_FILTERS,
        categoryId: "cat-community",
      },
      DEMO_REFERENCE_DATE,
    );

    const workshop = filterActivities(
      activityFixtures,
      {
        ...DEFAULT_FILTERS,
        categoryId: "cat-workshop",
      },
      DEMO_REFERENCE_DATE,
    );

    const sports = filterActivities(
      activityFixtures,
      {
        ...DEFAULT_FILTERS,
        categoryId: "cat-sports",
      },
      DEMO_REFERENCE_DATE,
    );

    const academic = filterActivities(
      activityFixtures,
      {
        ...DEFAULT_FILTERS,
        categoryId: "cat-academic",
      },
      DEMO_REFERENCE_DATE,
    );

    expect(volunteer.map((activity) => activity.slug)).toEqual(["chien-dich-chu-nhat-xanh"]);
    expect(community.map((activity) => activity.slug)).toEqual(["ngay-hoi-sinh-vien-tdmu-2026"]);
    expect(workshop.map((activity) => activity.slug)).toEqual([
      "workshop-ai-cho-sinh-vien-it",
      "talkshow-cv-va-phong-van",
      "webinar-hoc-tap-hieu-qua",
    ]);
    expect(sports.map((activity) => activity.slug)).toEqual(["giai-bong-da-sinh-vien-he-2026"]);
    expect(academic.map((activity) => activity.slug)).toEqual(["english-speaking-night"]);
  });

  it("filters by registration deadline status", () => {
    const open = filterActivities(
      activityFixtures,
      {
        ...DEFAULT_FILTERS,
        deadlineStatus: "open",
      },
      DEMO_REFERENCE_DATE,
    );

    const result = filterActivities(
      activityFixtures,
      {
        ...DEFAULT_FILTERS,
        deadlineStatus: "closingSoon",
      },
      DEMO_REFERENCE_DATE,
    );

    const closed = filterActivities(
      activityFixtures,
      {
        ...DEFAULT_FILTERS,
        deadlineStatus: "closed",
      },
      DEMO_REFERENCE_DATE,
    );

    expect(open.map((activity) => activity.slug)).toEqual([
      "talkshow-cv-va-phong-van",
      "english-speaking-night",
      "giai-bong-da-sinh-vien-he-2026",
      "webinar-hoc-tap-hieu-qua",
    ]);
    expect(result.map((activity) => activity.slug)).toEqual([
      "workshop-ai-cho-sinh-vien-it",
      "chien-dich-chu-nhat-xanh",
    ]);
    expect(closed.map((activity) => activity.slug)).toEqual(["ngay-hoi-sinh-vien-tdmu-2026"]);
  });

  it("filters by personal registered status when registration state is available", () => {
    const result = filterActivities(
      activityFixtures,
      {
        ...DEFAULT_FILTERS,
        participationStatus: "registered",
      },
      DEMO_REFERENCE_DATE,
      new Map([
        ["activity-002", "registered"],
        ["activity-003", "attended"],
        ["activity-004", "cancelled"],
      ]),
    );

    expect(result.map((activity) => activity.slug)).toEqual([
      "workshop-ai-cho-sinh-vien-it",
      "chien-dich-chu-nhat-xanh",
    ]);
  });

  it("filters by keyword", () => {
    const result = filterActivities(
      activityFixtures,
      {
        ...DEFAULT_FILTERS,
        query: "kỹ năng số",
      },
      DEMO_REFERENCE_DATE,
    );

    expect(result).toHaveLength(1);
    expect(result[0]?.slug).toBe("workshop-ai-cho-sinh-vien-it");
  });
});
