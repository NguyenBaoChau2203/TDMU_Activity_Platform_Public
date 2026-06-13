import type { SupabaseClient, User } from "@supabase/supabase-js";

export type AdminActivityRole = "admin" | "organizer";

export type AdminActivityActor = {
  id: string;
  email: string;
  displayName?: string;
  role: AdminActivityRole;
  organizationId?: string;
};

export type AdminActivityAuthFailureReason =
  | "supabase_not_configured"
  | "not_authenticated"
  | "forbidden";

export type AdminActivityAuthResult =
  | {
      ok: true;
      actor: AdminActivityActor;
    }
  | {
      ok: false;
      reason: AdminActivityAuthFailureReason;
      message: string;
    };

type ProfileRoleRow = {
  id: string;
  email: string;
  display_name: string | null;
  role: string;
  organization_id: string | null;
};

export function isAdminActivityRole(role: string | null | undefined): role is AdminActivityRole {
  return role === "admin" || role === "organizer";
}

export function getAdminActivityAuthFailureMessage(reason: AdminActivityAuthFailureReason) {
  switch (reason) {
    case "supabase_not_configured":
      return "Khu vực quản trị đang chạy ở chế độ dùng thử trên trình duyệt này.";
    case "not_authenticated":
      return "Cần đăng nhập bằng tài khoản được cấp quyền quản trị.";
    case "forbidden":
      return "Tài khoản hiện tại không có quyền quản trị.";
  }
}

export async function getAdminActivityActor(client: SupabaseClient): Promise<AdminActivityAuthResult> {
  const {
    data: { user },
    error: userError,
  } = await client.auth.getUser();

  if (userError || !user) {
    return {
      ok: false,
      reason: "not_authenticated",
      message: getAdminActivityAuthFailureMessage("not_authenticated"),
    };
  }

  const { data, error: profileError } = await client
    .from("profiles")
    .select("id,email,display_name,role,organization_id")
    .eq("id", user.id)
    .maybeSingle();

  const profile = data as ProfileRoleRow | null;

  if (profileError || !profile || !isAdminActivityRole(profile.role)) {
    return {
      ok: false,
      reason: "forbidden",
      message: getAdminActivityAuthFailureMessage("forbidden"),
    };
  }

  return {
    ok: true,
    actor: actorFromUserProfile(user, profile),
  };
}

function actorFromUserProfile(user: User, profile: ProfileRoleRow): AdminActivityActor {
  return {
    id: user.id,
    email: profile.email || user.email || "",
    displayName: profile.display_name ?? undefined,
    role: profile.role as AdminActivityRole,
    organizationId: profile.organization_id ?? undefined,
  };
}
