import { describe, expect, it } from "vitest";
import { resolvePublicFeedActivities } from "@/lib/public-feed-source";
import type { Activity } from "@/lib/types";

const supabaseActivity = activity("11a6a00b-c740-416c-b3ba-c1fc10882347", "Supabase activity");
const localActivity = activity("local-11a6a00b-c740-416c-b3ba-c1fc10882347", "Local demo activity");

describe("public feed activity source boundary", () => {
  it("does not blend local demo activities into a Supabase-backed feed", () => {
    expect(resolvePublicFeedActivities({
      demoActivities: [localActivity],
      demoFallbackAllowed: true,
      supabaseActivities: [supabaseActivity],
    })).toEqual([supabaseActivity]);
  });

  it("uses demo activities only as a fallback when Supabase has no activities", () => {
    expect(resolvePublicFeedActivities({
      demoActivities: [localActivity],
      demoFallbackAllowed: true,
      supabaseActivities: [],
    })).toEqual([localActivity]);
  });

  it("returns an empty feed when neither Supabase data nor demo fallback is available", () => {
    expect(resolvePublicFeedActivities({
      demoActivities: [localActivity],
      demoFallbackAllowed: false,
      supabaseActivities: [],
    })).toEqual([]);
  });
});

function activity(id: string, title: string): Activity {
  return {
    id,
    title,
    slug: title.toLowerCase().replace(/\s+/g, "-"),
    description: title,
    organizationId: "org",
    categoryId: "cat",
    tagIds: [],
    startTime: "2026-06-09T08:00:00+07:00",
    mode: "offline",
    status: "published",
  };
}
