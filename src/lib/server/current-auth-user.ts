import type { SupabaseClient, User } from "@supabase/supabase-js";
import { cookies } from "next/headers";
import type { AuthUser, UserRole } from "@/lib/auth";
import { guardAuthenticatedStudentEmail } from "@/lib/student-signup-guard";
import { hasSupabasePublicConfig } from "@/lib/supabase/config";
import { createSupabaseSessionServerClient } from "@/lib/supabase/server";

type ProfileRoleRow = {
  id: string;
  email: string | null;
  display_name: string | null;
  role: string | null;
  organization_id: string | null;
};

type ProfileQueryError = {
  code?: string;
  message?: string;
};

export type CurrentAuthUserDiagnostics = {
  hasSupabaseConfig: boolean;
  hasServerUser: boolean;
  userEmailDomainAllowed: boolean;
  profileFound: boolean;
  profileRole: string | null;
  profileQueryErrorCode: string | null;
  profileQueryErrorMessage: string | null;
  serverUserIdMatchesProfileId: boolean | null;
};

export type CurrentAuthUserResult = {
  user: AuthUser | null;
  diagnostics: CurrentAuthUserDiagnostics;
};

export const MISSING_STUDENT_PROFILE_MESSAGE =
  "Tài khoản sinh viên của bạn chưa có hồ sơ trong hệ thống. Vui lòng đăng xuất rồi đăng nhập lại, hoặc liên hệ quản trị viên để đồng bộ hồ sơ.";

const EMPTY_DIAGNOSTICS: CurrentAuthUserDiagnostics = {
  hasSupabaseConfig: false,
  hasServerUser: false,
  userEmailDomainAllowed: false,
  profileFound: false,
  profileRole: null,
  profileQueryErrorCode: null,
  profileQueryErrorMessage: null,
  serverUserIdMatchesProfileId: null,
};

export async function getCurrentAuthUser(): Promise<AuthUser | null> {
  const result = await getCurrentAuthUserResult();
  return result.user;
}

export async function getCurrentAuthUserResult(
  client?: SupabaseClient,
): Promise<CurrentAuthUserResult> {
  if (!client) {
    if (!hasSupabasePublicConfig()) {
      return {
        user: null,
        diagnostics: EMPTY_DIAGNOSTICS,
      };
    }

    if (!(await hasSupabaseAuthCookie())) {
      return {
        user: null,
        diagnostics: {
          ...EMPTY_DIAGNOSTICS,
          hasSupabaseConfig: true,
        },
      };
    }
  }

  const supabase = client ?? await createSupabaseSessionServerClient();

  if (!supabase) {
    return {
      user: null,
      diagnostics: EMPTY_DIAGNOSTICS,
    };
  }

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    return {
      user: null,
      diagnostics: {
        ...EMPTY_DIAGNOSTICS,
        hasSupabaseConfig: true,
      },
    };
  }

  const studentGuard = guardAuthenticatedStudentEmail(user.email);
  const {
    data: profileData,
    error: profileError,
  } = await supabase
    .from("profiles")
    .select("id,email,display_name,role,organization_id")
    .eq("id", user.id)
    .maybeSingle();

  const profile = profileData as ProfileRoleRow | null;
  const profileRole = profile?.role ?? null;
  const diagnostics: CurrentAuthUserDiagnostics = {
    hasSupabaseConfig: true,
    hasServerUser: true,
    userEmailDomainAllowed: studentGuard.allowed,
    profileFound: Boolean(profile),
    profileRole,
    profileQueryErrorCode: profileError?.code ?? null,
    profileQueryErrorMessage: sanitizeProfileQueryError(profileError),
    serverUserIdMatchesProfileId: profile ? profile.id === user.id : null,
  };

  return {
    user: mapCurrentAuthUser(user, profile, studentGuard.allowed),
    diagnostics,
  };
}

export function isMissingStudentProfileFallback(result: CurrentAuthUserResult): boolean {
  return result.user?.role === "student" && result.diagnostics?.profileFound === false;
}

async function hasSupabaseAuthCookie() {
  const cookieStore = await cookies();

  return cookieStore.getAll().some((cookie) => cookie.name.startsWith("sb-"));
}

function mapCurrentAuthUser(
  user: User,
  profile: ProfileRoleRow | null,
  userEmailDomainAllowed: boolean,
): AuthUser | null {
  if (profile?.role === "admin" || profile?.role === "organizer") {
    return authUserFromProfile(user, profile, profile.role);
  }

  if (profile?.role === "student" && userEmailDomainAllowed) {
    return authUserFromProfile(user, profile, "student");
  }

  if (userEmailDomainAllowed) {
    return studentFallbackFromUser(user);
  }

  return null;
}

function authUserFromProfile(user: User, profile: ProfileRoleRow, role: UserRole): AuthUser {
  return {
    id: user.id,
    email: profile.email || user.email || "",
    name: getDisplayName(user, profile.display_name),
    role,
  };
}

function studentFallbackFromUser(user: User): AuthUser {
  const email = user.email?.trim().toLowerCase() ?? "";

  return {
    id: user.id,
    email,
    name: getDisplayName(user, null),
    role: "student",
  };
}

function getDisplayName(user: User, profileDisplayName: string | null) {
  const metadata = user.user_metadata ?? {};
  const fullName = typeof metadata.full_name === "string" ? metadata.full_name : undefined;
  const name = typeof metadata.name === "string" ? metadata.name : undefined;

  return profileDisplayName || fullName || name || user.email?.split("@")[0] || "TDMU user";
}

function sanitizeProfileQueryError(error: ProfileQueryError | null | undefined) {
  if (!error?.message) {
    return null;
  }

  return error.message.replace(/[A-Za-z0-9+/_=-]{24,}/g, "[redacted]").slice(0, 300);
}
