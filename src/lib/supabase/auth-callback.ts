import { STUDENT_EMAIL_DOMAIN } from "@/lib/auth";
import { guardAuthenticatedStudentEmail } from "@/lib/student-signup-guard";

export const AUTH_CALLBACK_ERRORS = {
  missingCode: "missing_code",
  supabaseDisabled: "supabase_disabled",
  exchangeFailed: "exchange_failed",
  missingUser: "missing_user",
  invalidStudentEmail: "invalid_student_email",
} as const;

export type AuthCallbackError = (typeof AUTH_CALLBACK_ERRORS)[keyof typeof AUTH_CALLBACK_ERRORS];

export function sanitizeAuthRedirectPath(value: string | null | undefined, fallback = "/") {
  if (!value) {
    return fallback;
  }

  const trimmed = value.trim();

  if (
    !trimmed.startsWith("/") ||
    trimmed.startsWith("//") ||
    trimmed.startsWith("/\\") ||
    trimmed.includes("\n") ||
    trimmed.includes("\r")
  ) {
    return fallback;
  }

  return trimmed;
}

export function buildAuthCallbackUrl(origin: string, next = "/") {
  const url = new URL("/auth/callback", origin);
  url.searchParams.set("next", sanitizeAuthRedirectPath(next));
  return url.toString();
}

export function buildLoginRedirectUrl(origin: string, error: AuthCallbackError, next = "/") {
  const url = new URL("/login", origin);
  url.searchParams.set("auth_error", error);
  url.searchParams.set("next", sanitizeAuthRedirectPath(next));
  return url;
}

export function getAuthCallbackDecision(email: string | null | undefined, next: string | null | undefined) {
  const safeNext = sanitizeAuthRedirectPath(next);
  const guard = guardAuthenticatedStudentEmail(email);

  if (!guard.allowed) {
    return {
      allowed: false as const,
      error: AUTH_CALLBACK_ERRORS.invalidStudentEmail,
      next: safeNext,
      reason: `Chỉ Google account có email kết thúc bằng ${STUDENT_EMAIL_DOMAIN} được đăng nhập sinh viên.`,
    };
  }

  return {
    allowed: true as const,
    email: guard.normalizedEmail,
    next: safeNext,
    role: "student" as const,
  };
}

export function getAuthErrorMessage(error: string | null | undefined) {
  switch (error) {
    case AUTH_CALLBACK_ERRORS.supabaseDisabled:
      return "Đăng nhập đang tạm thời không khả dụng. Vui lòng thử lại sau.";
    case AUTH_CALLBACK_ERRORS.missingCode:
      return "Đăng nhập với Google chưa hoàn tất. Hãy thử đăng nhập lại.";
    case AUTH_CALLBACK_ERRORS.exchangeFailed:
      return "Không thể hoàn tất đăng nhập với Google. Hãy thử lại.";
    case AUTH_CALLBACK_ERRORS.missingUser:
      return "Không đọc được email từ phiên đăng nhập Google.";
    case AUTH_CALLBACK_ERRORS.invalidStudentEmail:
      return `Chỉ Google account có email kết thúc bằng ${STUDENT_EMAIL_DOMAIN} được đăng nhập sinh viên.`;
    default:
      return null;
  }
}
