import { isDemoModeAllowed } from "@/lib/demo-mode";

export type UserRole = "student" | "admin" | "organizer";

export type AuthUser = {
  id: string;
  email: string;
  name: string;
  role: UserRole;
};

export type LocalUserRecord = AuthUser & {
  password: string;
};

export const STUDENT_EMAIL_DOMAIN = "@student.tdmu.edu.vn";

export const DEV_ADMIN_ACCOUNT = {
  email: "admin.dev@tdmu.local",
  password: "admin-dev-only",
  name: "Admin Dev",
} as const;

export function isStudentEmail(email: string) {
  return email.trim().toLowerCase().endsWith(STUDENT_EMAIL_DOMAIN);
}

export function canRegisterStudent(email: string) {
  return isStudentEmail(email);
}

export function getStudentEmailValidationMessage(email: string) {
  if (!email.trim()) {
    return "Email sinh viên là bắt buộc.";
  }

  if (!canRegisterStudent(email)) {
    return `Chỉ email sinh viên dạng ${STUDENT_EMAIL_DOMAIN} được đăng ký tài khoản sinh viên.`;
  }

  return null;
}

export function createStudentUser(email: string, password: string, name?: string): LocalUserRecord {
  const normalizedEmail = email.trim().toLowerCase();

  const emailError = getStudentEmailValidationMessage(normalizedEmail);

  if (emailError) {
    throw new Error(emailError);
  }

  if (password.trim().length < 6) {
    throw new Error("Mật khẩu demo cần ít nhất 6 ký tự.");
  }

  return {
    id: `student-${normalizedEmail}`,
    email: normalizedEmail,
    name: name?.trim() || normalizedEmail.split("@")[0] || "Sinh viên TDMU",
    password,
    role: "student",
  };
}

export function createDevAdminUser(): LocalUserRecord {
  return {
    id: "dev-admin",
    email: DEV_ADMIN_ACCOUNT.email,
    name: DEV_ADMIN_ACCOUNT.name,
    password: DEV_ADMIN_ACCOUNT.password,
    role: "admin",
  };
}

export function isLocalDemoSession(session: AuthUser) {
  if (!isDemoModeAllowed()) {
    return false;
  }

  return (
    session.id.startsWith("student-") ||
    session.id === "dev-admin" ||
    session.id === "demo-user-id"
  );
}
