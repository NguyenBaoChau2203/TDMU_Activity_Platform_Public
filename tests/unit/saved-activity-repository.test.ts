import { describe, expect, it, vi } from "vitest";
import {
  listSavedActivityIdsForUser,
  savedActivityInsertForUser,
  saveActivityForUser,
  unsaveActivityForUser,
} from "@/lib/server/saved-activity-repository";

describe("saved activity repository", () => {
  it("builds inserts from the server-authenticated user only", () => {
    const insert = savedActivityInsertForUser("server-user-id", "activity-1");

    expect(insert).toEqual({
      user_id: "server-user-id",
      activity_id: "activity-1",
    });
    expect(insert).not.toHaveProperty("created_at");
    expect(insert).not.toHaveProperty("role");
  });

  it("lists saved activity ids scoped to the supplied authenticated user", async () => {
    const order = vi.fn().mockResolvedValue({
      data: [
        {
          user_id: "user-1",
          activity_id: "activity-2",
          created_at: "2026-06-06T08:00:00Z",
        },
      ],
      error: null,
    });
    const eq = vi.fn().mockReturnValue({ order });
    const select = vi.fn().mockReturnValue({ eq });
    const from = vi.fn().mockReturnValue({ select });

    await expect(listSavedActivityIdsForUser({ from } as never, "user-1")).resolves.toEqual([
      "activity-2",
    ]);

    expect(from).toHaveBeenCalledWith("saved_activities");
    expect(select).toHaveBeenCalledWith("user_id,activity_id,created_at");
    expect(eq).toHaveBeenCalledWith("user_id", "user-1");
    expect(order).toHaveBeenCalledWith("created_at", { ascending: false });
  });

  it("saves idempotently with the composite key and deletes only own rows", async () => {
    const upsert = vi.fn().mockResolvedValue({ error: null });
    const deleteEqActivity = vi.fn().mockResolvedValue({ error: null });
    const deleteEqUser = vi.fn().mockReturnValue({ eq: deleteEqActivity });
    const deleteQuery = vi.fn().mockReturnValue({ eq: deleteEqUser });
    const from = vi.fn().mockReturnValue({
      upsert,
      delete: deleteQuery,
    });

    await saveActivityForUser({ from } as never, "user-1", "activity-1");
    await unsaveActivityForUser({ from } as never, "user-1", "activity-1");

    expect(upsert).toHaveBeenCalledWith(
      { user_id: "user-1", activity_id: "activity-1" },
      { ignoreDuplicates: true, onConflict: "user_id,activity_id" },
    );
    expect(deleteEqUser).toHaveBeenCalledWith("user_id", "user-1");
    expect(deleteEqActivity).toHaveBeenCalledWith("activity_id", "activity-1");
  });
});
