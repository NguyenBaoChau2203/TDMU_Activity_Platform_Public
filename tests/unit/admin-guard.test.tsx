import { render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { AdminGuard } from "@/components/admin/admin-guard";
import type { AuthUser } from "@/lib/auth";

const mocks = vi.hoisted(() => ({
  useAppData: vi.fn(),
}));

vi.mock("@/components/providers/app-data-provider", () => ({
  useAppData: mocks.useAppData,
}));

const demoAdmin: AuthUser = {
  id: "dev-admin",
  email: "admin.dev@tdmu.local",
  name: "Admin Dev",
  role: "admin",
};

function setSession(session: AuthUser | null) {
  mocks.useAppData.mockReturnValue({ session });
}

describe("AdminGuard demo admin gating", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.clearAllMocks();
  });

  it("lets a local admin session through when demo mode is allowed", () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("NEXT_PUBLIC_ENABLE_DEMO_MODE", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "");
    setSession(demoAdmin);

    render(
      <AdminGuard>
        <p>secret admin content</p>
      </AdminGuard>,
    );

    expect(screen.getByText("secret admin content")).toBeInTheDocument();
  });

  it("blocks a localStorage admin session in a real production runtime", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_ENABLE_DEMO_MODE", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "anon-key");
    setSession(demoAdmin);

    render(
      <AdminGuard>
        <p>secret admin content</p>
      </AdminGuard>,
    );

    expect(screen.queryByText("secret admin content")).not.toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Cần đăng nhập admin/organizer" })).toBeInTheDocument();
  });

  it("still allows a verified production admin actor regardless of client session", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("NEXT_PUBLIC_ENABLE_DEMO_MODE", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "anon-key");
    setSession(null);

    render(
      <AdminGuard
        productionStatus={{
          mode: "production",
          allowed: true,
          actor: { id: "actor-1", email: "admin@tdmu.edu.vn", role: "admin" },
          message: "ok",
        }}
      >
        <p>secret admin content</p>
      </AdminGuard>,
    );

    expect(screen.getByText("secret admin content")).toBeInTheDocument();
  });
});
