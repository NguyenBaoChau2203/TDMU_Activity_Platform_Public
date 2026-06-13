import type { SupabaseClient } from "@supabase/supabase-js";
import { beforeEach, describe, expect, it, vi } from "vitest";
import { getCurrentAuthUserResult } from "@/lib/server/current-auth-user";

const mockGetUser = vi.fn();
const mockMaybeSingle = vi.fn();
const mockEq = vi.fn(() => ({ maybeSingle: mockMaybeSingle }));
const mockSelect = vi.fn(() => ({ eq: mockEq }));
const mockFrom = vi.fn(() => ({ select: mockSelect }));

function mockClient() {
  return {
    auth: {
      getUser: mockGetUser,
    },
    from: mockFrom,
  } as unknown as SupabaseClient;
}

describe("getCurrentAuthUserResult", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    mockGetUser.mockResolvedValue({
      data: {
        user: {
          id: "user-1",
          email: "2424802010046@student.tdmu.edu.vn",
          user_metadata: { full_name: "Student Name" },
        },
      },
      error: null,
    });
    mockMaybeSingle.mockResolvedValue({ data: null, error: null });
  });

  it("maps an admin profile to an admin AuthUser", async () => {
    mockGetUser.mockResolvedValue({
      data: {
        user: {
          id: "admin-id",
          email: "admin@tdmu.edu.vn",
          user_metadata: { name: "OAuth Admin" },
        },
      },
      error: null,
    });
    mockMaybeSingle.mockResolvedValue({
      data: {
        id: "admin-id",
        email: "admin@tdmu.edu.vn",
        display_name: "Assigned Admin",
        role: "admin",
        organization_id: null,
      },
      error: null,
    });

    const result = await getCurrentAuthUserResult(mockClient());

    expect(mockFrom).toHaveBeenCalledWith("profiles");
    expect(mockEq).toHaveBeenCalledWith("id", "admin-id");
    expect(result.user).toEqual({
      id: "admin-id",
      email: "admin@tdmu.edu.vn",
      name: "Assigned Admin",
      role: "admin",
    });
    expect(result.diagnostics.profileFound).toBe(true);
    expect(result.diagnostics.serverUserIdMatchesProfileId).toBe(true);
  });

  it("maps an organizer profile to an organizer AuthUser", async () => {
    mockGetUser.mockResolvedValue({
      data: {
        user: {
          id: "organizer-id",
          email: "org@tdmu.edu.vn",
          user_metadata: {},
        },
      },
      error: null,
    });
    mockMaybeSingle.mockResolvedValue({
      data: {
        id: "organizer-id",
        email: "org@tdmu.edu.vn",
        display_name: "Org User",
        role: "organizer",
        organization_id: "org-1",
      },
      error: null,
    });

    const result = await getCurrentAuthUserResult(mockClient());

    expect(result.user).toEqual({
      id: "organizer-id",
      email: "org@tdmu.edu.vn",
      name: "Org User",
      role: "organizer",
    });
  });

  it("maps a valid student profile to a student AuthUser", async () => {
    mockMaybeSingle.mockResolvedValue({
      data: {
        id: "user-1",
        email: "2424802010046@student.tdmu.edu.vn",
        display_name: "Profile Student",
        role: "student",
        organization_id: null,
      },
      error: null,
    });

    const result = await getCurrentAuthUserResult(mockClient());

    expect(result.user).toEqual({
      id: "user-1",
      email: "2424802010046@student.tdmu.edu.vn",
      name: "Profile Student",
      role: "student",
    });
  });

  it("falls back to student for a missing profile with a TDMU student email", async () => {
    const result = await getCurrentAuthUserResult(mockClient());

    expect(result.user).toEqual({
      id: "user-1",
      email: "2424802010046@student.tdmu.edu.vn",
      name: "Student Name",
      role: "student",
    });
    expect(result.diagnostics.profileFound).toBe(false);
  });

  it("returns null for a missing profile with an external email", async () => {
    mockGetUser.mockResolvedValue({
      data: {
        user: {
          id: "external-id",
          email: "visitor@gmail.com",
          user_metadata: { name: "Visitor" },
        },
      },
      error: null,
    });

    const result = await getCurrentAuthUserResult(mockClient());

    expect(result.user).toBeNull();
    expect(result.diagnostics.userEmailDomainAllowed).toBe(false);
  });

  it("fails safely on profile query errors and only keeps student-domain fallback", async () => {
    mockMaybeSingle.mockResolvedValue({
      data: null,
      error: {
        code: "42501",
        message: "permission denied for table profiles with token abcdefghijklmnopqrstuvwxyz",
      },
    });

    const studentResult = await getCurrentAuthUserResult(mockClient());

    expect(studentResult.user?.role).toBe("student");
    expect(studentResult.diagnostics.profileQueryErrorCode).toBe("42501");
    expect(studentResult.diagnostics.profileQueryErrorMessage).toContain("[redacted]");

    mockGetUser.mockResolvedValue({
      data: {
        user: {
          id: "external-id",
          email: "visitor@gmail.com",
          user_metadata: {},
        },
      },
      error: null,
    });

    const externalResult = await getCurrentAuthUserResult(mockClient());

    expect(externalResult.user).toBeNull();
  });
});
