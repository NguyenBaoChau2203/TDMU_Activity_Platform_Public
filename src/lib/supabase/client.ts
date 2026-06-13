import { createBrowserClient } from "@supabase/ssr";
import type { SupabaseClient } from "@supabase/supabase-js";
import type { AuthUser } from "@/lib/auth";
import { guardAuthenticatedStudentEmail } from "@/lib/student-signup-guard";
import { getSupabasePublicConfig, hasSupabasePublicConfig } from "@/lib/supabase/config";

let browserClient: SupabaseClient | null = null;

export function isSupabaseRuntimeConfigured() {
  return hasSupabasePublicConfig();
}

export function createSupabaseBrowserClient() {
  const config = getSupabasePublicConfig();

  if (!config) {
    return null;
  }

  browserClient ??= createBrowserClient(config.url, config.anonKey);

  return browserClient;
}

export async function signInWithGoogleForStudents(redirectTo: string) {
  const supabase = createSupabaseBrowserClient();

  if (!supabase) {
    return {
      ok: false as const,
      message: "Đăng nhập đang tạm thời không khả dụng. Vui lòng thử lại sau.",
    };
  }

  const { error } = await supabase.auth.signInWithOAuth({
    provider: "google",
    options: {
      redirectTo,
      queryParams: {
        prompt: "select_account",
      },
    },
  });

  if (error) {
    return { ok: false as const, message: error.message };
  }

  return { ok: true as const };
}

export async function getSupabaseAuthUserWithProfile(): Promise<AuthUser | null> {
  const supabase = createSupabaseBrowserClient();

  if (!supabase) {
    return null;
  }

  const { data: { user }, error: userError } = await supabase.auth.getUser();

  if (userError || !user) {
    return null;
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role, display_name")
    .eq("id", user.id)
    .maybeSingle();

  if (profile && (profile.role === "admin" || profile.role === "organizer")) {
    return {
      id: user.id,
      email: user.email || "",
      name: profile.display_name || user.user_metadata?.full_name || user.user_metadata?.name || user.email?.split("@")[0] || "Admin",
      role: profile.role as import("@/lib/auth").UserRole,
    };
  }

  const guard = guardAuthenticatedStudentEmail(user.email);

  if (!guard.allowed) {
    return null;
  }

  const metadata = user.user_metadata ?? {};
  const displayName =
    profile?.display_name ||
    (typeof metadata.full_name === "string" ? metadata.full_name : undefined) ||
    (typeof metadata.name === "string" ? metadata.name : undefined) ||
    guard.normalizedEmail.split("@")[0] ||
    "Sinh viên TDMU";

  return {
    id: user.id,
    email: guard.normalizedEmail,
    name: displayName,
    role: "student",
  };
}

export function onSupabaseAuthSessionChange(
  callback: (user: AuthUser | null, event: string) => void,
) {
  const supabase = createSupabaseBrowserClient();

  if (!supabase) {
    return () => {};
  }

  const {
    data: { subscription },
  } = supabase.auth.onAuthStateChange(async (_event, session) => {
    if (!session?.user) {
      callback(null, _event);
      return;
    }
    const user = await getSupabaseAuthUserWithProfile();
    callback(user, _event);
  });

  return () => subscription.unsubscribe();
}

export async function signOutSupabaseBrowser() {
  const supabase = createSupabaseBrowserClient();

  if (!supabase) {
    return;
  }

  await supabase.auth.signOut();
}
