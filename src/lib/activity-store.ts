import {
  cleanOptionalString,
  optionalDateTime,
  toIsoWithVietnamOffset,
  type ActivityFormInput,
} from "@/lib/activity-validation";
import type { Activity, ActivityStatus } from "@/lib/types";

export { validateActivityInput, type ActivityFormInput } from "@/lib/activity-validation";

export function mergeActivities(seedActivities: Activity[], localActivities: Activity[]) {
  const byId = new Map(seedActivities.map((activity) => [activity.id, activity]));

  for (const activity of localActivities) {
    byId.set(activity.id, activity);
  }

  return [...byId.values()].sort(
    (a, b) => new Date(a.startTime).getTime() - new Date(b.startTime).getTime(),
  );
}

export function activityFromForm(input: ActivityFormInput, existing?: Activity): Activity {
  const title = input.title.trim();
  const id = existing?.id ?? createLocalActivityId();

  return {
    id,
    slug: existing?.slug ?? slugify(title),
    title,
    summary: cleanOptionalString(input.summary),
    description: input.description.trim(),
    organizationId: input.organizationId,
    categoryId: input.categoryId,
    facultyId: cleanOptionalString(input.facultyId),
    tagIds: input.tagIds ?? [],
    startTime: toIsoWithVietnamOffset(input.startTime),
    endTime: optionalDateTime(input.endTime),
    registrationDeadline: optionalDateTime(input.registrationDeadline),
    location: cleanOptionalString(input.location),
    mode: input.mode,
    registrationUrl: cleanOptionalString(input.registrationUrl),
    sourceUrl: cleanOptionalString(input.sourceUrl),
    sourceType: input.sourceType,
    sourcePublishedAt: optionalDateTime(input.sourcePublishedAt),
    posterUrl: cleanOptionalString(input.posterUrl),
    status: input.status,
    createdAt: existing?.createdAt ?? new Date().toISOString(),
  };
}

export function setActivityStatus(activity: Activity, status: ActivityStatus): Activity {
  return { ...activity, status };
}

export function toDateTimeLocalValue(value?: string) {
  if (!value) return "";
  return value.replace(/\+07:00$/, "").slice(0, 16);
}

function slugify(value: string) {
  const slug = value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");

  return `${slug || "hoat-dong"}-${Date.now().toString(36)}`;
}

function createLocalActivityId() {
  if (typeof globalThis.crypto?.randomUUID === "function") {
    return `local-${globalThis.crypto.randomUUID()}`;
  }

  return `local-${Date.now()}-${Math.random().toString(36).slice(2)}`;
}
