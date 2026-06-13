import { STUDENT_EMAIL_DOMAIN, canRegisterStudent } from "@/lib/auth";

export type StudentSignupGuardResult =
  | {
      allowed: true;
      normalizedEmail: string;
      profileRole: "student";
    }
  | {
      allowed: false;
      normalizedEmail: string;
      reason: string;
    };

export function normalizeSignupEmail(email: string) {
  return email.trim().toLowerCase();
}

export function guardStudentSignupEmail(email: string): StudentSignupGuardResult {
  const normalizedEmail = normalizeSignupEmail(email);

  if (!normalizedEmail) {
    return {
      allowed: false,
      normalizedEmail,
      reason: "Email sinh vien la bat buoc.",
    };
  }

  if (!canRegisterStudent(normalizedEmail)) {
    return {
      allowed: false,
      normalizedEmail,
      reason: `Chi email sinh vien dang ${STUDENT_EMAIL_DOMAIN} duoc tao profile student.`,
    };
  }

  return {
    allowed: true,
    normalizedEmail,
    profileRole: "student",
  };
}

export function assertStudentSignupAllowed(email: string) {
  const result = guardStudentSignupEmail(email);

  if (!result.allowed) {
    throw new Error(result.reason);
  }

  return result;
}

export function guardAuthenticatedStudentEmail(email: string | null | undefined): StudentSignupGuardResult {
  return guardStudentSignupEmail(email ?? "");
}
