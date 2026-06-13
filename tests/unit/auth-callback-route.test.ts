import { NextRequest } from "next/server";
import { beforeEach, describe, expect, it, vi } from "vitest";

const mocks = vi.hoisted(() => ({
  clearSupabaseAuthCookies: vi.fn(),
  createSupabaseOAuthCallbackClient: vi.fn(),
  exchangeCodeForSession: vi.fn(),
  from: vi.fn(),
  getUser: vi.fn(),
  maybeSingleProfile: vi.fn(),
  signOut: vi.fn(),
}));

vi.mock("@/lib/supabase/server", () => ({
  clearSupabaseAuthCookies: mocks.clearSupabaseAuthCookies,
  createSupabaseOAuthCallbackClient: mocks.createSupabaseOAuthCallbackClient,
}));


import { GET } from "@/app/auth/callback/route";

describe("auth callback route", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mocks.exchangeCodeForSession.mockResolvedValue({ error: null });
    mocks.maybeSingleProfile.mockResolvedValue({ data: null, error: null });
    mocks.from.mockReturnValue({
      select: vi.fn(() => ({
        eq: vi.fn(() => ({
          maybeSingle: mocks.maybeSingleProfile,
        })),
      })),
    });
    mocks.getUser.mockResolvedValue({
      data: { user: { id: "user-student", email: "2250001@student.tdmu.edu.vn" } },
      error: null,
    });
    mocks.signOut.mockResolvedValue({ error: null });
    mocks.createSupabaseOAuthCallbackClient.mockReturnValue({
      auth: {
        exchangeCodeForSession: mocks.exchangeCodeForSession,
        getUser: mocks.getUser,
        signOut: mocks.signOut,
      },
      from: mocks.from,
    });
  });


  it("accepts a valid student email and redirects to the sanitized next path", async () => {
    const response = await GET(
      new NextRequest("http://localhost/auth/callback?code=oauth-code&next=/my-activities"),
    );

    expect(mocks.exchangeCodeForSession).toHaveBeenCalledWith("oauth-code");
    expect(mocks.getUser).toHaveBeenCalled();
    expect(mocks.signOut).not.toHaveBeenCalled();
    expect(mocks.clearSupabaseAuthCookies).not.toHaveBeenCalled();
    expect(response.headers.get("location")).toBe("http://localhost/my-activities");
  });

  it("rejects a non-school email, signs out, clears auth cookies, and returns to login", async () => {
    mocks.getUser.mockResolvedValue({
      data: { user: { id: "user-visitor", email: "visitor@gmail.com" } },
      error: null,
    });

    const response = await GET(
      new NextRequest("http://localhost/auth/callback?code=oauth-code&next=/admin"),
    );
    const location = new URL(response.headers.get("location") ?? "");

    expect(mocks.signOut).toHaveBeenCalled();
    expect(mocks.clearSupabaseAuthCookies).toHaveBeenCalled();
    expect(location.origin).toBe("http://localhost");
    expect(location.pathname).toBe("/login");
    expect(location.searchParams.get("auth_error")).toBe("invalid_student_email");
    expect(location.searchParams.get("next")).toBe("/admin");
  });

  it("allows a manually assigned admin profile even when the email is not a student domain", async () => {
    mocks.getUser.mockResolvedValue({
      data: { user: { id: "user-admin", email: "admin@tdmu.edu.vn" } },
      error: null,
    });
    mocks.maybeSingleProfile.mockResolvedValue({
      data: { role: "admin" },
      error: null,
    });

    const response = await GET(
      new NextRequest("http://localhost/auth/callback?code=oauth-code&next=/admin"),
    );

    expect(mocks.signOut).not.toHaveBeenCalled();
    expect(mocks.clearSupabaseAuthCookies).not.toHaveBeenCalled();
    expect(response.headers.get("location")).toBe("http://localhost/admin");
  });

  it("sanitizes unsafe next parameters before redirecting", async () => {
    const response = await GET(
      new NextRequest(
        "http://localhost/auth/callback?code=oauth-code&next=https%3A%2F%2Fevil.example%2Fphish",
      ),
    );

    expect(response.headers.get("location")).toBe("http://localhost/");
  });

  it("redirects missing code requests with a sanitized login next parameter", async () => {
    const response = await GET(
      new NextRequest("http://localhost/auth/callback?next=%2F%2Fevil.example%2Fphish"),
    );
    const location = new URL(response.headers.get("location") ?? "");

    expect(mocks.createSupabaseOAuthCallbackClient).not.toHaveBeenCalled();
    expect(location.pathname).toBe("/login");
    expect(location.searchParams.get("auth_error")).toBe("missing_code");
    expect(location.searchParams.get("next")).toBe("/");
  });
});
