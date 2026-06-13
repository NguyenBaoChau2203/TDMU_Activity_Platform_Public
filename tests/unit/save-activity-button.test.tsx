import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { SaveActivityButton } from "@/components/activity/save-activity-button";
import type { AuthUser } from "@/lib/auth";

const mocks = vi.hoisted(() => ({
  push: vi.fn(),
  useAppData: vi.fn(),
}));

vi.mock("next/navigation", () => ({
  usePathname: () => "/activities/demo",
  useRouter: () => ({
    push: mocks.push,
  }),
}));

vi.mock("@/components/providers/app-data-provider", () => ({
  useAppData: mocks.useAppData,
}));

const realStudentSession: AuthUser = {
  id: "c79b9190-143f-4792-beac-6ce9a80fb247",
  email: "2424802010046@student.tdmu.edu.vn",
  name: "Student Real",
  role: "student",
};

const demoStudentSession: AuthUser = {
  id: "student-2250001@student.tdmu.edu.vn",
  email: "2250001@student.tdmu.edu.vn",
  name: "Student Demo",
  role: "student",
};

function mockAppData(session: AuthUser | null, toggleSavedActivity = vi.fn()) {
  mocks.useAppData.mockReturnValue({
    isActivitySaved: () => false,
    session,
    toggleSavedActivity,
  });

  return toggleSavedActivity;
}

describe("SaveActivityButton", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("disables saving local demo activities for real Supabase sessions", () => {
    const toggleSavedActivity = mockAppData(realStudentSession);

    render(
      <SaveActivityButton
        activityId="local-11a6a00b-c740-416c-b3ba-c1fc10882347"
        labelVisible
      />,
    );

    const button = screen.getByRole("button", { name: /hoạt động dùng thử/i });

    expect(button).toBeDisabled();
    expect(screen.getByText("Hoạt động dùng thử không thể lưu vào tài khoản thật.")).toBeInTheDocument();
    expect(toggleSavedActivity).not.toHaveBeenCalled();
  });

  it("keeps local demo saves available for local demo sessions", async () => {
    const toggleSavedActivity = mockAppData(
      demoStudentSession,
      vi.fn().mockResolvedValue({
        ok: true,
        saved: true,
        mode: "demo",
        message: "Đã cập nhật danh sách hoạt động đã lưu.",
      }),
    );

    render(
      <SaveActivityButton
        activityId="local-11a6a00b-c740-416c-b3ba-c1fc10882347"
        labelVisible
      />,
    );

    fireEvent.click(screen.getByRole("button", { name: /lưu hoạt động/i }));

    await waitFor(() => expect(toggleSavedActivity).toHaveBeenCalledWith(
      "local-11a6a00b-c740-416c-b3ba-c1fc10882347",
    ));
  });

  it("allows production UUID activities for real Supabase sessions", async () => {
    const activityId = "11a6a00b-c740-416c-b3ba-c1fc10882347";
    const toggleSavedActivity = mockAppData(
      realStudentSession,
      vi.fn().mockResolvedValue({
        ok: true,
        saved: true,
        mode: "production",
        message: "Đã lưu hoạt động.",
      }),
    );

    render(<SaveActivityButton activityId={activityId} labelVisible />);

    fireEvent.click(screen.getByRole("button", { name: /lưu hoạt động/i }));

    await waitFor(() => expect(toggleSavedActivity).toHaveBeenCalledWith(activityId));
  });
});
