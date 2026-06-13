import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useState } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import {
  AppDataProvider,
  useAppData,
} from "@/components/providers/app-data-provider";
import type { AuthUser } from "@/lib/auth";

const mocks = vi.hoisted(() => ({
  getSupabaseAuthUserWithProfile: vi.fn(),
  listSavedActivityIdsAction: vi.fn(),
  saveActivityAction: vi.fn(),
  onSupabaseAuthSessionChange: vi.fn(),
  signOutSupabaseBrowser: vi.fn(),
  unsaveActivityAction: vi.fn(),
  unsubscribe: vi.fn(),
}));

vi.mock("@/app/saved/actions", () => ({
  listSavedActivityIdsAction: mocks.listSavedActivityIdsAction,
  saveActivityAction: mocks.saveActivityAction,
  unsaveActivityAction: mocks.unsaveActivityAction,
}));

vi.mock("@/lib/supabase/client", () => ({
  getSupabaseAuthUserWithProfile: mocks.getSupabaseAuthUserWithProfile,
  onSupabaseAuthSessionChange: mocks.onSupabaseAuthSessionChange,
  signOutSupabaseBrowser: mocks.signOutSupabaseBrowser,
}));

const serverAdminSession: AuthUser = {
  id: "server-admin-id",
  email: "admin@tdmu.edu.vn",
  name: "Server Admin",
  role: "admin",
};

describe("AppDataProvider initial auth hydration", () => {
  beforeEach(() => {
    window.localStorage.clear();
    vi.clearAllMocks();
    mocks.getSupabaseAuthUserWithProfile.mockReturnValue(new Promise(() => {}));
    mocks.listSavedActivityIdsAction.mockResolvedValue({
      ok: true,
      saved: false,
      savedActivityIds: [],
      message: "ok",
    });
    mocks.saveActivityAction.mockResolvedValue({ ok: true, saved: true, message: "saved" });
    mocks.unsaveActivityAction.mockResolvedValue({ ok: true, saved: false, message: "unsaved" });
    mocks.onSupabaseAuthSessionChange.mockReturnValue(mocks.unsubscribe);
    mocks.signOutSupabaseBrowser.mockResolvedValue(undefined);
  });

  it("shows initialSession before client Supabase hydrate resolves", () => {
    render(
      <AppDataProvider initialSession={serverAdminSession}>
        <SessionProbe />
      </AppDataProvider>,
    );

    expect(screen.getByTestId("session")).toHaveTextContent("Server Admin:admin");
  });

  it("does not wipe a valid initialSession when the first client hydrate returns null", async () => {
    mocks.getSupabaseAuthUserWithProfile.mockResolvedValue(null);

    render(
      <AppDataProvider initialSession={serverAdminSession}>
        <SessionProbe />
      </AppDataProvider>,
    );

    await waitFor(() => expect(mocks.getSupabaseAuthUserWithProfile).toHaveBeenCalled());

    expect(screen.getByTestId("session")).toHaveTextContent("Server Admin:admin");
  });

  it("clears the session on logout", () => {
    render(
      <AppDataProvider initialSession={serverAdminSession}>
        <SessionProbe showLogout />
      </AppDataProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "logout" }));

    expect(screen.getByTestId("session")).toHaveTextContent("none");
    expect(mocks.signOutSupabaseBrowser).toHaveBeenCalled();
  });

  it("hydrates initial production saved ids", () => {
    render(
      <AppDataProvider
        initialSavedActivityIds={["activity-001"]}
        initialSession={serverAdminSession}
      >
        <SavedProbe activityId="activity-001" />
      </AppDataProvider>,
    );

    expect(screen.getByTestId("saved")).toHaveTextContent("saved");
  });

  it("uses an explicit local demo fallback for demo sessions", async () => {
    const demoStudent: AuthUser = {
      id: "student-2250001@student.tdmu.edu.vn",
      email: "2250001@student.tdmu.edu.vn",
      name: "Student Demo",
      role: "student",
    };

    render(
      <AppDataProvider initialSession={demoStudent}>
        <SavedProbe activityId="activity-001" showToggle />
      </AppDataProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "toggle" }));

    await waitFor(() => expect(screen.getByTestId("saved")).toHaveTextContent("saved"));
    expect(screen.getByTestId("toggle-result")).toHaveTextContent("Đã cập nhật danh sách hoạt động đã lưu.");
    expect(mocks.saveActivityAction).not.toHaveBeenCalled();
  });

  it("rejects local demo activity ids before calling production saved actions", async () => {
    render(
      <AppDataProvider initialSession={serverAdminSession}>
        <SavedProbe activityId="local-11a6a00b-c740-416c-b3ba-c1fc10882347" showToggle />
      </AppDataProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "toggle" }));

    await waitFor(() => expect(screen.getByTestId("toggle-result")).toHaveTextContent("demo"));
    expect(mocks.saveActivityAction).not.toHaveBeenCalled();
    expect(mocks.unsaveActivityAction).not.toHaveBeenCalled();
  });

  it("calls production saved actions for real activity UUIDs", async () => {
    const activityId = "11a6a00b-c740-416c-b3ba-c1fc10882347";

    render(
      <AppDataProvider initialSession={serverAdminSession}>
        <SavedProbe activityId={activityId} showToggle />
      </AppDataProvider>,
    );

    fireEvent.click(screen.getByRole("button", { name: "toggle" }));

    await waitFor(() => expect(mocks.saveActivityAction).toHaveBeenCalledWith(activityId));
    expect(screen.getByTestId("toggle-result")).toHaveTextContent("saved");
  });

  it("does not wipe a local demo student session when Supabase hydrate returns null", async () => {
    const demoStudent: AuthUser = {
      id: "student-2250001@student.tdmu.edu.vn",
      email: "2250001@student.tdmu.edu.vn",
      name: "Student Demo",
      role: "student",
    };
    mocks.getSupabaseAuthUserWithProfile.mockResolvedValue(null);

    render(
      <AppDataProvider initialSession={demoStudent}>
        <SessionProbe />
      </AppDataProvider>,
    );

    await waitFor(() => expect(mocks.getSupabaseAuthUserWithProfile).toHaveBeenCalled());

    expect(screen.getByTestId("session")).toHaveTextContent("Student Demo:student");
  });
});

function SessionProbe({ showLogout = false }: { showLogout?: boolean }) {
  const { logout, session } = useAppData();

  return (
    <div>
      <output data-testid="session">
        {session ? `${session.name}:${session.role}` : "none"}
      </output>
      {showLogout ? (
        <button onClick={logout} type="button">
          logout
        </button>
      ) : null}
    </div>
  );
}

function SavedProbe({
  activityId,
  showToggle = false,
}: {
  activityId: string;
  showToggle?: boolean;
}) {
  const { isActivitySaved, toggleSavedActivity } = useAppData();
  const [result, setResult] = useState("");

  return (
    <div>
      <output data-testid="saved">{isActivitySaved(activityId) ? "saved" : "not saved"}</output>
      <output data-testid="toggle-result">{result}</output>
      {showToggle ? (
        <button
          onClick={async () => {
            const toggleResult = await toggleSavedActivity(activityId);
            setResult(toggleResult.message);
          }}
          type="button"
        >
          toggle
        </button>
      ) : null}
    </div>
  );
}
