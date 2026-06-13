import { afterEach, describe, expect, it, vi } from "vitest";
import { getSupabaseAuthUserWithProfile } from "@/lib/supabase/client";

const mockGetUser = vi.fn();
const mockMaybeSingle = vi.fn();
const mockEq = vi.fn(() => ({ maybeSingle: mockMaybeSingle }));
const mockSelect = vi.fn(() => ({ eq: mockEq }));
const mockFrom = vi.fn(() => ({ select: mockSelect }));

vi.mock("@/lib/supabase/config", () => ({
  getSupabasePublicConfig: () => ({ url: "https://test.supabase.co", anonKey: "test-key" }),
  hasSupabasePublicConfig: () => true,
}));

vi.mock("@supabase/ssr", () => ({
  createBrowserClient: () => ({
    auth: { getUser: mockGetUser },
    from: mockFrom,
  }),
}));

describe("getSupabaseAuthUserWithProfile mapping", () => {
  afterEach(() => {
    vi.clearAllMocks();
  });

  it("maps admin profile to admin AuthUser", async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: "u1", email: "admin@tdmu.edu.vn", user_metadata: { name: "Test Admin" } } },
      error: null,
    });
    mockMaybeSingle.mockResolvedValue({
      data: { role: "admin", display_name: "Real Admin" },
    });

    const user = await getSupabaseAuthUserWithProfile();
    expect(user).toEqual({
      id: "u1",
      email: "admin@tdmu.edu.vn",
      name: "Real Admin",
      role: "admin",
    });
  });

  it("maps organizer profile to organizer AuthUser", async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: "u2", email: "org@tdmu.edu.vn" } },
      error: null,
    });
    mockMaybeSingle.mockResolvedValue({
      data: { role: "organizer", display_name: "Org User" },
    });

    const user = await getSupabaseAuthUserWithProfile();
    expect(user).toEqual({
      id: "u2",
      email: "org@tdmu.edu.vn",
      name: "Org User",
      role: "organizer",
    });
  });

  it("maps student email with missing profile to student AuthUser", async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: "u3", email: "2250001@student.tdmu.edu.vn", user_metadata: { full_name: "Student Name" } } },
      error: null,
    });
    mockMaybeSingle.mockResolvedValue({ data: null });

    const user = await getSupabaseAuthUserWithProfile();
    expect(user).toEqual({
      id: "u3",
      email: "2250001@student.tdmu.edu.vn",
      name: "Student Name",
      role: "student",
    });
  });

  it("maps student email with non-admin profile to student AuthUser", async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: "u4", email: "2250002@student.tdmu.edu.vn" } },
      error: null,
    });
    mockMaybeSingle.mockResolvedValue({
      data: { role: "student", display_name: "Student Profile Name" },
    });

    const user = await getSupabaseAuthUserWithProfile();
    expect(user).toEqual({
      id: "u4",
      email: "2250002@student.tdmu.edu.vn",
      name: "Student Profile Name",
      role: "student",
    });
  });

  it("returns null for missing profile and non-school email", async () => {
    mockGetUser.mockResolvedValue({
      data: { user: { id: "u5", email: "visitor@gmail.com" } },
      error: null,
    });
    mockMaybeSingle.mockResolvedValue({ data: null });

    const user = await getSupabaseAuthUserWithProfile();
    expect(user).toBeNull();
  });
});
