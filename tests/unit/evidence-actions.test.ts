import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  addEvidence: vi.fn(),
  createSupabaseSessionServerClient: vi.fn(),
  deleteEvidence: vi.fn(),
  getCurrentAuthUserResult: vi.fn(),
  getEvidenceSignedUrl: vi.fn(),
  listEvidenceForActivity: vi.fn(),
  replaceEvidence: vi.fn(),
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

vi.mock("@/lib/server/participation-evidence-repository", async () => {
  const actual = await vi.importActual<
    typeof import("@/lib/server/participation-evidence-repository")
  >("@/lib/server/participation-evidence-repository");

  return {
    ...actual,
    addEvidence: mocks.addEvidence,
    deleteEvidence: mocks.deleteEvidence,
    getEvidenceSignedUrl: mocks.getEvidenceSignedUrl,
    listEvidenceForActivity: mocks.listEvidenceForActivity,
    replaceEvidence: mocks.replaceEvidence,
  };
});

import { addEvidenceAction } from "@/app/activities/[slug]/evidence-actions";
import { ParticipationEvidenceRepositoryError } from "@/lib/server/participation-evidence-repository";

const studentUser = {
  id: "student-1",
  email: "2250001@student.tdmu.edu.vn",
  name: "Student",
  role: "student" as const,
};

describe("evidence actions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.createSupabaseSessionServerClient.mockResolvedValue({ from: vi.fn(), storage: {} });
    mocks.getCurrentAuthUserResult.mockResolvedValue({
      user: studentUser,
      diagnostics: { profileFound: true },
    });
  });

  it("rejects fallback student sessions that do not have a persisted profile before uploading", async () => {
    mocks.getCurrentAuthUserResult.mockResolvedValue({
      user: studentUser,
      diagnostics: { profileFound: false },
    });

    const formData = new FormData();
    formData.set("file", new File(["proof"], "proof.png", { type: "image/png" }));

    const result = await addEvidenceAction("activity-1", formData);

    expect(result.ok).toBe(false);
    expect(mocks.addEvidence).not.toHaveBeenCalled();
    if (!result.ok) {
      expect(result.message).toContain("hồ sơ sinh viên");
    }
  });

  it("does not append raw Supabase cause details to evidence action messages", async () => {
    mocks.addEvidence.mockRejectedValue(
      new ParticipationEvidenceRepositoryError(
        "Không thể lưu thông tin minh chứng.",
        "duplicate key value violates unique constraint participation_evidence_user_activity_unique",
      ),
    );

    const formData = new FormData();
    formData.set("file", new File(["proof"], "proof.png", { type: "image/png" }));

    const result = await addEvidenceAction("activity-1", formData);

    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.message).toBe("Không thể lưu thông tin minh chứng.");
      expect(result.message).not.toContain("duplicate key");
      expect(result.message).not.toContain("constraint");
      expect(result.message).not.toContain("participation_evidence_user_activity_unique");
    }
  });
});
