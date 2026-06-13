import { describe, expect, it } from "vitest";
import {
  DEMO_ACTIVITY_SAVE_MESSAGE,
  INVALID_PRODUCTION_ACTIVITY_ID_MESSAGE,
  getProductionActivityIdErrorMessage,
  isProductionActivityId,
} from "@/lib/activity-id";

describe("activity id boundary", () => {
  it("accepts UUID activity ids for production Supabase writes", () => {
    expect(isProductionActivityId("11a6a00b-c740-416c-b3ba-c1fc10882347")).toBe(true);
  });

  it("rejects local demo ids with a demo-specific message", () => {
    expect(getProductionActivityIdErrorMessage("local-11a6a00b-c740-416c-b3ba-c1fc10882347"))
      .toBe(DEMO_ACTIVITY_SAVE_MESSAGE);
  });

  it("rejects other malformed ids before they can reach uuid columns", () => {
    expect(getProductionActivityIdErrorMessage("activity-001"))
      .toBe(INVALID_PRODUCTION_ACTIVITY_ID_MESSAGE);
  });
});
