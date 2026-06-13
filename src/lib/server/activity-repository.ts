import type { SupabaseClient } from "@supabase/supabase-js";
import {
  cleanOptionalString,
  optionalDateTime,
  toIsoWithVietnamOffset,
  type ActivityFormInput,
} from "@/lib/activity-validation";
import type { Activity, ActivityStatus } from "@/lib/types";

export const ADMIN_ACTIVITY_SELECT_COLUMNS = [
  "id",
  "slug",
  "title",
  "summary",
  "description",
  "organization_id",
  "category_id",
  "faculty_id",
  "start_time",
  "end_time",
  "registration_deadline",
  "location",
  "mode",
  "registration_url",
  "source_url",
  "source_type",
  "source_published_at",
  "poster_url",
  "status",
  "published_at",
  "created_at",
  "updated_at",
] as const;

export type ActivityRow = {
  id: string;
  slug: string;
  title: string;
  summary: string | null;
  description: string;
  organization_id: string;
  category_id: string;
  faculty_id: string | null;
  start_time: string;
  end_time: string | null;
  registration_deadline: string | null;
  location: string | null;
  mode: Activity["mode"];
  registration_url: string | null;
  source_url: string | null;
  source_type: string;
  source_published_at: string | null;
  poster_url: string | null;
  status: ActivityStatus;
  published_at?: string | null;
  created_at?: string;
  updated_at?: string;
};

type ActivityInsert = {
  slug: string;
  title: string;
  summary: string | null;
  description: string;
  organization_id: string;
  category_id: string;
  faculty_id: string | null;
  start_time: string;
  end_time: string | null;
  registration_deadline: string | null;
  location: string | null;
  mode: Activity["mode"];
  registration_url: string | null;
  source_url: string | null;
  source_type: Activity["sourceType"];
  source_published_at: string | null;
  poster_url: string | null;
  status: ActivityStatus;
};

type ActivityUpdate = Omit<ActivityInsert, "slug" | "source_type"> & {
  source_type: Activity["sourceType"];
};

export class ActivityRepositoryError extends Error {
  constructor(
    message: string,
    readonly causeMessage?: string,
  ) {
    super(message);
    this.name = "ActivityRepositoryError";
  }
}

export function getAdminActivitySelectColumns() {
  return ADMIN_ACTIVITY_SELECT_COLUMNS.join(",");
}

export function activityInsertFromInput(
  input: ActivityFormInput,
  slugSuffix = Date.now().toString(36),
): ActivityInsert {
  const title = input.title.trim();

  return {
    ...activityUpdateFromInput(input),
    slug: buildActivitySlug(title, slugSuffix),
  };
}

export function activityUpdateFromInput(input: ActivityFormInput): ActivityUpdate {
  return {
    title: input.title.trim(),
    summary: nullableString(input.summary),
    description: input.description.trim(),
    organization_id: input.organizationId,
    category_id: input.categoryId,
    faculty_id: nullableString(input.facultyId),
    start_time: toIsoWithVietnamOffset(input.startTime),
    end_time: optionalDateTime(input.endTime) ?? null,
    registration_deadline: optionalDateTime(input.registrationDeadline) ?? null,
    location: nullableString(input.location),
    mode: input.mode,
    registration_url: nullableString(input.registrationUrl),
    source_url: nullableString(input.sourceUrl),
    source_type: input.sourceType ?? "manual",
    source_published_at: optionalDateTime(input.sourcePublishedAt) ?? null,
    poster_url: nullableString(input.posterUrl),
    status: input.status,
  };
}

export function activityFromActivityRow(row: ActivityRow): Activity {
  return {
    id: row.id,
    slug: row.slug,
    title: row.title,
    summary: row.summary ?? undefined,
    description: row.description,
    organizationId: row.organization_id,
    categoryId: row.category_id,
    facultyId: row.faculty_id ?? undefined,
    tagIds: [],
    startTime: row.start_time,
    endTime: row.end_time ?? undefined,
    registrationDeadline: row.registration_deadline ?? undefined,
    location: row.location ?? undefined,
    mode: row.mode,
    registrationUrl: row.registration_url ?? undefined,
    sourceUrl: row.source_url ?? undefined,
    sourceType: row.source_type as Activity["sourceType"],
    sourcePublishedAt: row.source_published_at ?? undefined,
    posterUrl: row.poster_url ?? undefined,
    status: row.status,
    createdAt: row.created_at ?? undefined,
  };
}

export async function listAdminActivities(client: SupabaseClient) {
  const { data, error } = await client
    .from("activities")
    .select(getAdminActivitySelectColumns())
    .order("source_published_at", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false });

  if (error) {
    throw new ActivityRepositoryError("Không thể đọc danh sách activity production.", error.message);
  }

  return ((data ?? []) as unknown as ActivityRow[]).map(activityFromActivityRow);
}

export async function getAdminActivityById(client: SupabaseClient, id: string) {
  const { data, error } = await client
    .from("activities")
    .select(getAdminActivitySelectColumns())
    .eq("id", id)
    .maybeSingle();

  if (error) {
    throw new ActivityRepositoryError("Không thể đọc activity production.", error.message);
  }

  return data ? activityFromActivityRow(data as unknown as ActivityRow) : null;
}

export async function createAdminActivity(client: SupabaseClient, input: ActivityFormInput) {
  const { data, error } = await client
    .from("activities")
    .insert(activityInsertFromInput(input))
    .select(getAdminActivitySelectColumns())
    .single();

  if (error) {
    throw new ActivityRepositoryError("Không thể tạo activity production.", error.message);
  }

  return activityFromActivityRow(data as unknown as ActivityRow);
}

export async function updateAdminActivity(client: SupabaseClient, id: string, input: ActivityFormInput) {
  const { data, error } = await client
    .from("activities")
    .update(activityUpdateFromInput(input))
    .eq("id", id)
    .select(getAdminActivitySelectColumns())
    .single();

  if (error) {
    throw new ActivityRepositoryError("Không thể cập nhật activity production.", error.message);
  }

  return activityFromActivityRow(data as unknown as ActivityRow);
}

export async function updateAdminActivityStatus(
  client: SupabaseClient,
  id: string,
  status: Extract<ActivityStatus, "draft" | "published">,
) {
  const { data, error } = await client
    .from("activities")
    .update({ status })
    .eq("id", id)
    .select(getAdminActivitySelectColumns())
    .single();

  if (error) {
    throw new ActivityRepositoryError("Không thể cập nhật trạng thái activity production.", error.message);
  }

  return activityFromActivityRow(data as unknown as ActivityRow);
}

export async function deleteDraftAdminActivity(client: SupabaseClient, id: string) {
  const { data, error } = await client
    .from("activities")
    .delete()
    .eq("id", id)
    .eq("status", "draft")
    .select(getAdminActivitySelectColumns())
    .maybeSingle();

  if (error) {
    throw new ActivityRepositoryError("Không thể xóa bản nháp production.", error.message);
  }

  if (!data) {
    throw new ActivityRepositoryError(
      "Chỉ có thể xóa bản nháp chưa có dữ liệu sinh viên liên quan.",
    );
  }

  return activityFromActivityRow(data as unknown as ActivityRow);
}

export function buildActivitySlug(title: string, suffix: string) {
  const slug = title
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");

  return `${slug || "hoat-dong"}-${suffix}`;
}

function nullableString(value?: string) {
  return cleanOptionalString(value) ?? null;
}
