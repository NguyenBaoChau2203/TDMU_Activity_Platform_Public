import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  createSupabaseSessionServerClient: vi.fn(),
  getCurrentAuthUserResult: vi.fn(),
  listSavedActivityIdsForUser: vi.fn(),
  revalidatePath: vi.fn(),
  saveActivityForUser: vi.fn(),
  unsaveActivityForUser: vi.fn(),
}));

vi.mock("next/cache", () => ({
  revalidatePath: mocks.revalidatePath,
}));

vi.mock("@/lib/supabase/server", () => ({
  createSupabaseSessionServerClient: mocks.createSupabaseSessionServerClient,
}));

vi.mock("@/lib/server/current-auth-user", () => ({
  getCurrentAuthUserResult: mocks.getCurrentAuthUserResult,
  isMissingStudentProfileFallback: (result: {
    user?: { role?: string } | null;
    diagnostics?: { profileFound?: boolean };
  }) => result.user?.role === "student" && result.diagnostics?.profileFound === false,
  MISSING_STUDENT_PROFILE_MESSAGE:
    "Tài khoản sinh viên của bạn chưa có hồ sơ sinh viên trong hệ thống.",
}));

vi.mock("@/lib/server/saved-activity-repository", async () => {
  const actual = await vi.importActual<typeof import("@/lib/server/saved-activity-repository")>(
    "@/lib/server/saved-activity-repository",
  );

  return {
    ...actual,
    listSavedActivityIdsForUser: mocks.listSavedActivityIdsForUser,
    saveActivityForUser: mocks.saveActivityForUser,
    unsaveActivityForUser: mocks.unsaveActivityForUser,
  };
});

import {
  saveActivityAction,
  unsaveActivityAction,
} from "@/app/saved/actions";
import { SavedActivityRepositoryError } from "@/lib/server/saved-activity-repository";

const user = {
  id: "10000000-0000-4000-8000-000000000001",
  email: "2250001@student.tdmu.edu.vn",
  name: "Student",
  role: "student" as const,
};

describe("saved activity actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.createSupabaseSessionServerClient.mockResolvedValue({ from: vi.fn() });
    mocks.getCurrentAuthUserResult.mockResolvedValue({ user, diagnostics: {} });
    mocks.saveActivityForUser.mockResolvedValue(undefined);
    mocks.unsaveActivityForUser.mockResolvedValue(undefined);
  });

  it("rejects local demo activity ids before touching Supabase", async () => {
    const result = await saveActivityAction("local-11a6a00b-c740-416c-b3ba-c1fc10882347");

    expect(result).toMatchObject({ ok: false });
    expect(result.message).toContain("demo");
    expect(mocks.createSupabaseSessionServerClient).not.toHaveBeenCalled();
    expect(mocks.saveActivityForUser).not.toHaveBeenCalled();
  });

  it("rejects malformed ids before touching Supabase on unsave", async () => {
    const result = await unsaveActivityAction("activity-001");

    expect(result).toMatchObject({ ok: false });
    expect(result.message).toContain("không hợp lệ");
    expect(mocks.createSupabaseSessionServerClient).not.toHaveBeenCalled();
    expect(mocks.unsaveActivityForUser).not.toHaveBeenCalled();
  });

  it("saves valid UUID activities for the server-authenticated user", async () => {
    const activityId = "11a6a00b-c740-416c-b3ba-c1fc10882347";
    const result = await saveActivityAction(activityId);

    expect(result).toMatchObject({ ok: true, saved: true });
    expect(mocks.saveActivityForUser).toHaveBeenCalledWith(expect.anything(), user.id, activityId);
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/");
    expect(mocks.revalidatePath).toHaveBeenCalledWith("/saved");
  });

  it("rejects fallback student sessions that do not have a persisted profile before saving", async () => {
    mocks.getCurrentAuthUserResult.mockResolvedValue({
      user,
      diagnostics: { profileFound: false },
    });

    const result = await saveActivityAction("11a6a00b-c740-416c-b3ba-c1fc10882347");

    expect(result.ok).toBe(false);
    expect(mocks.saveActivityForUser).not.toHaveBeenCalled();
    if (!result.ok) {
      expect(result.message).toContain("hồ sơ sinh viên");
    }
  });

  it("does not append raw Supabase cause details to saved activity action messages", async () => {
    mocks.saveActivityForUser.mockRejectedValue(
      new SavedActivityRepositoryError(
        "Không thể lưu hoạt động.",
        "insert or update on table saved_activities violates foreign key constraint saved_activities_user_id_fkey",
      ),
    );

    const result = await saveActivityAction("11a6a00b-c740-416c-b3ba-c1fc10882347");

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.message).toBe("Không thể lưu hoạt động.");
      expect(result.message).not.toContain("violates");
      expect(result.message).not.toContain("foreign key");
      expect(result.message).not.toContain("saved_activities_user_id_fkey");
    }
  });
});
