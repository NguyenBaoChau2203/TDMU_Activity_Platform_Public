import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  createSupabaseSessionServerClient: vi.fn(),
  getCurrentAuthUserResult: vi.fn(),
  registerForActivity: vi.fn(),
  cancelRegistration: vi.fn(),
  markAttended: vi.fn(),
  listRegistrationsForUser: vi.fn(),
  getRegistrationForUser: vi.fn(),
  revalidatePath: vi.fn(),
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

vi.mock("@/lib/server/registration-repository", async () => {
  const actual = await vi.importActual<typeof import("@/lib/server/registration-repository")>(
    "@/lib/server/registration-repository",
  );

  return {
    ...actual,
    registerForActivity: mocks.registerForActivity,
    cancelRegistration: mocks.cancelRegistration,
    markAttended: mocks.markAttended,
    listRegistrationsForUser: mocks.listRegistrationsForUser,
    getRegistrationForUser: mocks.getRegistrationForUser,
  };
});

import {
  cancelRegistrationAction,
  getMyRegistrationForActivityAction,
  listMyRegistrationsAction,
  markAttendedAction,
  registerForActivityAction,
} from "@/app/registrations/actions";
import { RegistrationRepositoryError } from "@/lib/server/registration-repository";

const studentUser = {
  id: "student-1",
  email: "2250001@student.tdmu.edu.vn",
  name: "Student",
  role: "student" as const,
};

const adminUser = {
  id: "admin-1",
  email: "admin@tdmu.edu.vn",
  name: "Admin",
  role: "admin" as const,
};

describe("registration actions server-side role guard", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.createSupabaseSessionServerClient.mockResolvedValue({ from: vi.fn() });
  });

  it("rejects when there is no Supabase session client", async () => {
    mocks.createSupabaseSessionServerClient.mockResolvedValue(null);

    const result = await registerForActivityAction("activity-1");

    expect(result.ok).toBe(false);
    expect(mocks.registerForActivity).not.toHaveBeenCalled();
  });

  it("rejects anonymous users", async () => {
    mocks.getCurrentAuthUserResult.mockResolvedValue({ user: null, diagnostics: {} });

    const result = await registerForActivityAction("activity-1");

    expect(result).toMatchObject({ ok: false });
    expect(mocks.registerForActivity).not.toHaveBeenCalled();
  });

  it("rejects authenticated non-student (admin/organizer) for every action", async () => {
    mocks.getCurrentAuthUserResult.mockResolvedValue({ user: adminUser, diagnostics: {} });

    for (const action of [
      registerForActivityAction,
      cancelRegistrationAction,
      markAttendedAction,
    ]) {
      const result = await action("activity-1");
      expect(result.ok).toBe(false);
      if (!result.ok) {
        expect(result.message).toContain("sinh viên");
      }
    }

    const list = await listMyRegistrationsAction();
    expect(list.ok).toBe(false);

    const get = await getMyRegistrationForActivityAction("activity-1");
    expect(get.ok).toBe(false);

    expect(mocks.registerForActivity).not.toHaveBeenCalled();
    expect(mocks.cancelRegistration).not.toHaveBeenCalled();
    expect(mocks.markAttended).not.toHaveBeenCalled();
    expect(mocks.listRegistrationsForUser).not.toHaveBeenCalled();
    expect(mocks.getRegistrationForUser).not.toHaveBeenCalled();
  });

  it("allows a student and forwards the server session user id, never client input", async () => {
    mocks.getCurrentAuthUserResult.mockResolvedValue({ user: studentUser, diagnostics: {} });
    mocks.registerForActivity.mockResolvedValue({
      id: "reg-1",
      userId: studentUser.id,
      activityId: "activity-1",
      status: "registered",
      registeredAt: "2026-06-07T00:00:00.000Z",
    });

    const result = await registerForActivityAction("activity-1");

    expect(result.ok).toBe(true);
    expect(mocks.registerForActivity).toHaveBeenCalledWith(
      expect.anything(),
      studentUser.id,
      "activity-1",
    );
  });

  it("rejects fallback student sessions that do not have a persisted profile before mutating", async () => {
    mocks.getCurrentAuthUserResult.mockResolvedValue({
      user: studentUser,
      diagnostics: { profileFound: false },
    });

    const result = await registerForActivityAction("activity-1");

    expect(result.ok).toBe(false);
    expect(mocks.registerForActivity).not.toHaveBeenCalled();
    if (!result.ok) {
      expect(result.message).toContain("hồ sơ sinh viên");
    }
  });

  it("does not append raw Supabase cause details to registration action messages", async () => {
    mocks.getCurrentAuthUserResult.mockResolvedValue({
      user: studentUser,
      diagnostics: { profileFound: true },
    });
    mocks.registerForActivity.mockRejectedValue(
      new RegistrationRepositoryError(
        "Không thể đăng ký hoạt động.",
        "duplicate key value violates unique constraint registrations_user_id_activity_id_key",
      ),
    );

    const result = await registerForActivityAction("activity-1");

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.message).toBe("Không thể đăng ký hoạt động.");
      expect(result.message).not.toContain("duplicate key");
      expect(result.message).not.toContain("constraint");
      expect(result.message).not.toContain("registrations_user_id_activity_id_key");
    }
  });
});
