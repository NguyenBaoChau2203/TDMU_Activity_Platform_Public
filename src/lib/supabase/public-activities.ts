import type { Activity } from "@/lib/types";

export const PUBLIC_ACTIVITY_VIEW = "public_activities";

export const PUBLIC_ACTIVITY_COLUMNS = [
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

const AUDIT_ACTIVITY_COLUMNS = new Set(["created_by", "approved_by"]);
const PRIVATE_IMPORT_COLUMNS = new Set(["raw_text", "parsed_data", "review_notes", "source_import_id"]);

export type PublicActivityRow = {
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
  status: "published";
  created_at?: string;
};

export function getPublicActivitySelectColumns() {
  return PUBLIC_ACTIVITY_COLUMNS.join(",");
}

export function assertPublicActivityProjectionSafe(columns: readonly string[] = PUBLIC_ACTIVITY_COLUMNS) {
  const leakedAuditColumns = columns.filter((column) => AUDIT_ACTIVITY_COLUMNS.has(column));
  const leakedPrivateImportColumns = columns.filter((column) => PRIVATE_IMPORT_COLUMNS.has(column));

  if (leakedAuditColumns.length > 0) {
    throw new Error(`Public activity projection exposes audit columns: ${leakedAuditColumns.join(", ")}`);
  }

  if (leakedPrivateImportColumns.length > 0) {
    throw new Error(`Public activity projection exposes private import columns: ${leakedPrivateImportColumns.join(", ")}`);
  }
}

export function activityFromPublicActivityRow(row: PublicActivityRow): Activity {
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
