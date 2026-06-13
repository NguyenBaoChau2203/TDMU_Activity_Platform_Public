import type { SupabaseClient } from "@supabase/supabase-js";
import {
  normalizeEvidenceReviewStatus,
  normalizeReviewNote,
} from "@/lib/evidence-review";
import {
  EVIDENCE_BUCKET,
  EVIDENCE_SIGNED_URL_TTL_SECONDS,
} from "@/lib/participation-evidence";
import type {
  EvidenceMimeType,
  EvidenceReviewStatus,
  ReviewerEvidence,
} from "@/lib/types";

const REVIEWER_EVIDENCE_COLUMNS = `
  id,
  user_id,
  activity_id,
  storage_path,
  file_name,
  mime_type,
  size_bytes,
  created_at,
  review_status,
  reviewed_at,
  activity:activities!participation_evidence_activity_id_fkey(
    id,
    slug,
    title,
    organization:organizations!activities_organization_id_fkey(name)
  ),
  student:profiles!participation_evidence_user_id_fkey(
    email,
    display_name
  ),
  review_note:participation_evidence_review_notes(
    review_note_internal
  )
`;

type ReviewNoteRow =
  | { review_note_internal: string | null }
  | { review_note_internal: string | null }[]
  | null;

export type ReviewerEvidenceRow = {
  id: string;
  user_id: string;
  activity_id: string;
  storage_path: string;
  file_name: string;
  mime_type: EvidenceMimeType;
  size_bytes: number;
  created_at: string;
  review_status: EvidenceReviewStatus | null;
  reviewed_at: string | null;
  activity: {
    id: string;
    slug: string;
    title: string;
    organization: { name: string | null } | null;
  } | null;
  student: {
    email: string | null;
    display_name: string | null;
  } | null;
  review_note: ReviewNoteRow;
};

export type EvidenceReviewFilters = {
  status?: EvidenceReviewStatus | "all";
  query?: string;
};

export type EvidenceReviewUpdateInput = {
  evidenceId: string;
  status: string;
  reviewNoteInternal?: string | null;
};

export class EvidenceReviewRepositoryError extends Error {
  constructor(
    message: string,
    readonly causeMessage?: string,
  ) {
    super(message);
    this.name = "EvidenceReviewRepositoryError";
  }
}

export function reviewerEvidenceFromRow(row: ReviewerEvidenceRow): ReviewerEvidence {
  const note = Array.isArray(row.review_note) ? row.review_note[0] : row.review_note;

  return {
    id: row.id,
    userId: row.user_id,
    activityId: row.activity_id,
    storagePath: row.storage_path,
    fileName: row.file_name,
    mimeType: row.mime_type,
    sizeBytes: row.size_bytes,
    createdAt: row.created_at,
    reviewStatus: row.review_status ?? "pending",
    reviewedAt: row.reviewed_at ?? undefined,
    activityTitle: row.activity?.title ?? "Hoat dong khong xac dinh",
    activitySlug: row.activity?.slug ?? "",
    organizationName: row.activity?.organization?.name ?? "TDMU",
    studentEmail: row.student?.email ?? row.user_id,
    studentDisplayName: row.student?.display_name ?? undefined,
    reviewNoteInternal: note?.review_note_internal ?? undefined,
  };
}

export async function listEvidenceForReview(
  client: SupabaseClient,
  filters: EvidenceReviewFilters = {},
): Promise<ReviewerEvidence[]> {
  let query = client
    .from("participation_evidence")
    .select(REVIEWER_EVIDENCE_COLUMNS)
    .order("created_at", { ascending: false });

  if (filters.status && filters.status !== "all") {
    query = query.eq("review_status", filters.status);
  }

  const { data, error } = await query;

  if (error) {
    throw new EvidenceReviewRepositoryError(
      "Khong the tai danh sach minh chung review.",
      error.message,
    );
  }

  const evidence = ((data ?? []) as unknown as ReviewerEvidenceRow[]).map(
    reviewerEvidenceFromRow,
  );
  const keyword = filters.query?.trim().toLowerCase();

  if (!keyword) {
    return evidence;
  }

  return evidence.filter((item) =>
    [
      item.activityTitle,
      item.organizationName,
      item.studentEmail,
      item.studentDisplayName,
      item.fileName,
    ]
      .filter(Boolean)
      .some((value) => value?.toLowerCase().includes(keyword)),
  );
}

export async function getReviewerEvidenceSignedUrl(
  client: SupabaseClient,
  evidenceId: string,
): Promise<{ url: string; fileName: string }> {
  const { data, error } = await client
    .from("participation_evidence")
    .select("id,storage_path,file_name")
    .eq("id", evidenceId)
    .maybeSingle();

  const row = data as { id: string; storage_path: string; file_name: string } | null;

  if (error || !row) {
    throw new EvidenceReviewRepositoryError(
      "Khong tim thay minh chung hoac khong co quyen review.",
      error?.message,
    );
  }

  const { data: signedData, error: signedError } = await client.storage
    .from(EVIDENCE_BUCKET)
    .createSignedUrl(row.storage_path, EVIDENCE_SIGNED_URL_TTL_SECONDS);

  if (signedError || !signedData?.signedUrl) {
    throw new EvidenceReviewRepositoryError(
      "Khong the tao lien ket xem minh chung.",
      signedError?.message,
    );
  }

  return { url: signedData.signedUrl, fileName: row.file_name };
}

export async function updateEvidenceReview(
  client: SupabaseClient,
  input: EvidenceReviewUpdateInput,
): Promise<ReviewerEvidence> {
  const status = normalizeEvidenceReviewStatus(input.status);
  const reviewNoteInternal = normalizeReviewNote(input.reviewNoteInternal);

  const { error: updateError } = await client
    .from("participation_evidence")
    .update({
      review_status: status,
    })
    .eq("id", input.evidenceId);

  if (updateError) {
    throw new EvidenceReviewRepositoryError(
      "Khong the cap nhat trang thai review.",
      updateError.message,
    );
  }

  const { error: noteError } = await client
    .from("participation_evidence_review_notes")
    .upsert(
      {
        evidence_id: input.evidenceId,
        review_note_internal: reviewNoteInternal,
      },
      { onConflict: "evidence_id" },
    );

  if (noteError) {
    throw new EvidenceReviewRepositoryError(
      "Khong the luu ghi chu review noi bo.",
      noteError.message,
    );
  }

  const evidence = await getReviewerEvidenceById(client, input.evidenceId);

  if (!evidence) {
    throw new EvidenceReviewRepositoryError(
      "Khong the doc lai minh chung sau khi cap nhat review.",
    );
  }

  return evidence;
}

async function getReviewerEvidenceById(
  client: SupabaseClient,
  evidenceId: string,
): Promise<ReviewerEvidence | null> {
  const { data, error } = await client
    .from("participation_evidence")
    .select(REVIEWER_EVIDENCE_COLUMNS)
    .eq("id", evidenceId)
    .maybeSingle();

  if (error) {
    throw new EvidenceReviewRepositoryError(
      "Khong the doc minh chung review.",
      error.message,
    );
  }

  return data
    ? reviewerEvidenceFromRow(data as unknown as ReviewerEvidenceRow)
    : null;
}
