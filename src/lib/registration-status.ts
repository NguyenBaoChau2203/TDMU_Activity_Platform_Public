import type { Activity, Registration, RegistrationStatus } from "@/lib/types";

export function isRegistrationOpen(activity: Activity, now: Date = new Date()): boolean {
  if (activity.status !== "published") {
    return false;
  }

  if (!activity.registrationDeadline) {
    return true;
  }

  const deadline = new Date(activity.registrationDeadline);

  if (Number.isNaN(deadline.getTime())) {
    return true;
  }

  return deadline.getTime() > now.getTime();
}

export function registrationStatusLabel(status: RegistrationStatus): string {
  const labels: Record<RegistrationStatus, string> = {
    registered: "Đã đăng ký",
    cancelled: "Đã hủy",
    attended: "Đã tham gia (cá nhân)",
  };

  return labels[status];
}

export function canReRegister(
  registration: Registration | null,
  activity: Activity,
  now: Date = new Date(),
): boolean {
  if (!registration || registration.status !== "cancelled") {
    return false;
  }

  return isRegistrationOpen(activity, now);
}
