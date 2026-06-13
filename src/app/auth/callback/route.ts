import { NextRequest, NextResponse } from "next/server";
import {
  AUTH_CALLBACK_ERRORS,
  buildLoginRedirectUrl,
  getAuthCallbackDecision,
  sanitizeAuthRedirectPath,
} from "@/lib/supabase/auth-callback";
import {
  clearSupabaseAuthCookies,
  createSupabaseOAuthCallbackClient,
} from "@/lib/supabase/server";
import { isAdminActivityRole } from "@/lib/server/admin-activity-auth";

export const dynamic = "force-dynamic";

export async function GET(request: NextRequest) {
  const code = request.nextUrl.searchParams.get("code");
  const next = sanitizeAuthRedirectPath(request.nextUrl.searchParams.get("next"));

  if (!code) {
    return NextResponse.redirect(
      buildLoginRedirectUrl(request.nextUrl.origin, AUTH_CALLBACK_ERRORS.missingCode, next),
    );
  }

  // Tạo một response redirect tạm để truyền vào client — cookies sẽ được set vào response này.
  const successRedirect = NextResponse.redirect(new URL(next, request.nextUrl.origin));

  // Dùng request+response pattern để exchangeCodeForSession có thể ghi cookies vào response.
  const supabase = createSupabaseOAuthCallbackClient(request, successRedirect);

  if (!supabase) {
    return NextResponse.redirect(
      buildLoginRedirectUrl(request.nextUrl.origin, AUTH_CALLBACK_ERRORS.supabaseDisabled, next),
    );
  }

  const { error: exchangeError } = await supabase.auth.exchangeCodeForSession(code);

  if (exchangeError) {
    const failedResponse = NextResponse.redirect(
      buildLoginRedirectUrl(request.nextUrl.origin, AUTH_CALLBACK_ERRORS.exchangeFailed, next),
    );
    clearSupabaseAuthCookies(request, failedResponse);
    return failedResponse;
  }

  const {
    data: { user },
    error: userError,
  } = await supabase.auth.getUser();

  if (userError || !user) {
    const missingUserResponse = NextResponse.redirect(
      buildLoginRedirectUrl(request.nextUrl.origin, AUTH_CALLBACK_ERRORS.missingUser, next),
    );
    clearSupabaseAuthCookies(request, missingUserResponse);
    return missingUserResponse;
  }

  const { data: profile } = await supabase
    .from("profiles")
    .select("role")
    .eq("id", user.id)
    .maybeSingle();

  if (profile && isAdminActivityRole((profile as { role?: string }).role)) {
    // Trả về successRedirect đã có cookies được set sẵn
    return successRedirect;
  }

  const decision = getAuthCallbackDecision(user.email, next);

  if (!decision.allowed) {
    await supabase.auth.signOut();
    const rejectedResponse = NextResponse.redirect(
      buildLoginRedirectUrl(request.nextUrl.origin, decision.error, next),
    );
    clearSupabaseAuthCookies(request, rejectedResponse);
    return rejectedResponse;
  }

  // Trả về successRedirect — đã có session cookies được đính kèm
  return successRedirect;
}
