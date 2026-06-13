import type { Activity, ActivityFilters, RegistrationStatus } from "@/lib/types";

export const DEFAULT_FILTERS: ActivityFilters = {
  query: "",
  organizationId: "all",
  categoryId: "all",
  deadlineStatus: "all",
  participationStatus: "all",
};

export const DEMO_REFERENCE_DATE = new Date("2026-06-05T09:00:00+07:00");

export function getRegistrationStatus(
  deadlineStr?: string,
  referenceDate: Date = new Date(),
) {
  if (!deadlineStr) {
    return { id: "open", label: "Còn hạn", variant: "success" as const };
  }

  const deadline = new Date(deadlineStr);

  if (deadline < referenceDate) {
    return { id: "closed", label: "Đã đóng", variant: "outline" as const };
  }

  const diffHours = (deadline.getTime() - referenceDate.getTime()) / (1000 * 60 * 60);

  if (diffHours <= 48) {
    return { id: "closingSoon", label: "Sắp hết hạn", variant: "warning" as const };
  }

  return { id: "open", label: "Còn hạn", variant: "success" as const };
}

export function getPublishedActivities(activities: Activity[]) {
  return activities.filter((activity) => activity.status === "published");
}

export function filterActivities(
  activities: Activity[],
  filters: ActivityFilters,
  referenceDate = new Date(),
  registrationStatusByActivityId: ReadonlyMap<string, RegistrationStatus> = new Map(),
) {
  const normalizedQuery = filters.query.trim().toLowerCase();

  return getPublishedActivities(activities).filter((activity) => {
    if (filters.organizationId !== "all" && activity.organizationId !== filters.organizationId) {
      return false;
    }

    if (filters.categoryId !== "all" && activity.categoryId !== filters.categoryId) {
      return false;
    }

    if (
      filters.deadlineStatus !== "all" &&
      getRegistrationStatus(activity.registrationDeadline, referenceDate).id !==
        filters.deadlineStatus
    ) {
      return false;
    }

    if (filters.participationStatus === "registered") {
      const registrationStatus = registrationStatusByActivityId.get(activity.id);

      if (registrationStatus !== "registered" && registrationStatus !== "attended") {
        return false;
      }
    }

    if (normalizedQuery) {
      const haystack = [
        activity.title,
        activity.summary,
        activity.description,
        activity.location,
      ]
        .filter(Boolean)
        .join(" ")
        .toLowerCase();

      if (!haystack.includes(normalizedQuery)) {
        return false;
      }
    }

    return true;
  });
}
