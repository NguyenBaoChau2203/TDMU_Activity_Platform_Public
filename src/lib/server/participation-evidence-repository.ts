import type { SupabaseClient } from "@supabase/supabase-js";
import {
  buildEvidenceStoragePath,
  ensureEvidenceFileName,
  EVIDENCE_BUCKET,
  EVIDENCE_SIGNED_URL_TTL_SECONDS,
  isOwnedEvidencePath,
  validateEvidenceUpload,
} from "@/lib/participation-evidence";
import type { EvidenceMimeType, EvidenceReviewStatus, ParticipationEvidence } from "@/lib/types";

export const PARTICIPATION_EVIDENCE_TABLE = "participation_evidence";

const EVIDENCE_COLUMNS =
  "id,user_id,activity_id,storage_path,file_name,mime_type,size_bytes,created_at,review_status,reviewed_at";

export type ParticipationEvidenceRow = {
  id: string;
  user_id: string;
  activity_id: string;
  storage_path: string;
  file_name: string;
  mime_type: EvidenceMimeType;
  size_bytes: number;
  created_at: string;
  review_status?: EvidenceReviewStatus | null;
  reviewed_at?: string | null;
};

export type EvidenceUploadInput = {
  fileName: string;
  mimeType: string;
  sizeBytes: number;
  body: ArrayBuffer | Uint8Array | Blob;
};

export class ParticipationEvidenceRepositoryError extends Error {
  constructor(
    message: string,
    readonly causeMessage?: string,
  ) {
    super(message);
    this.name = "ParticipationEvidenceRepositoryError";
  }
}

export function evidenceFromRow(row: ParticipationEvidenceRow): ParticipationEvidence {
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
  };
}

function generateUuid(): string {
  if (typeof globalThis.crypto?.randomUUID === "function") {
    return globalThis.crypto.randomUUID();
  }

  return `${Date.now()}-${Math.random().toString(36).slice(2)}`;
}

async function assertActivityPublished(client: SupabaseClient, activityId: string): Promise<void> {
  const { data, error } = await client
    .from("activities")
    .select("id,status")
    .eq("id", activityId)
    .eq("status", "published")
    .maybeSingle();

  if (error) {
    throw new ParticipationEvidenceRepositoryError(
      "Không thể kiểm tra hoạt động.",
      error.message,
    );
  }

  if (!data) {
    throw new ParticipationEvidenceRepositoryError(
      "Hoạt động không tồn tại hoặc chưa được công bố.",
    );
  }
}

export async function listEvidenceRowsForActivity(
  client: SupabaseClient,
  userId: string,
  activityId: string,
): Promise<ParticipationEvidenceRow[]> {
  const { data, error } = await client
    .from(PARTICIPATION_EVIDENCE_TABLE)
    .select(EVIDENCE_COLUMNS)
    .eq("user_id", userId)
    .eq("activity_id", activityId)
    .order("created_at", { ascending: false });

  if (error) {
    throw new ParticipationEvidenceRepositoryError(
      "Không thể đọc danh sách minh chứng.",
      error.message,
    );
  }

  return (data ?? []) as unknown as ParticipationEvidenceRow[];
}

export async function listEvidenceForActivity(
  client: SupabaseClient,
  userId: string,
  activityId: string,
): Promise<ParticipationEvidence[]> {
  const rows = await listEvidenceRowsForActivity(client, userId, activityId);

  return rows.map(evidenceFromRow);
}

async function getUserTotalEvidenceBytes(
  client: SupabaseClient,
  userId: string,
): Promise<number> {
  const { data, error } = await client
    .from(PARTICIPATION_EVIDENCE_TABLE)
    .select("size_bytes")
    .eq("user_id", userId);

  if (error) {
    throw new ParticipationEvidenceRepositoryError(
      "Không thể kiểm tra dung lượng minh chứng.",
      error.message,
    );
  }

  return ((data ?? []) as { size_bytes: number }[]).reduce(
    (total, row) => total + (row.size_bytes ?? 0),
    0,
  );
}

async function getEvidenceRowOwnedBy(
  client: SupabaseClient,
  userId: string,
  evidenceId: string,
): Promise<ParticipationEvidenceRow | null> {
  const { data, error } = await client
    .from(PARTICIPATION_EVIDENCE_TABLE)
    .select(EVIDENCE_COLUMNS)
    .eq("id", evidenceId)
    .eq("user_id", userId)
    .maybeSingle();

  if (error) {
    throw new ParticipationEvidenceRepositoryError(
      "Không thể đọc minh chứng.",
      error.message,
    );
  }

  return (data as unknown as ParticipationEvidenceRow | null) ?? null;
}

export async function addEvidence(
  client: SupabaseClient,
  userId: string,
  activityId: string,
  input: EvidenceUploadInput,
): Promise<ParticipationEvidence> {
  await assertActivityPublished(client, activityId);

  const existingRows = await listEvidenceRowsForActivity(client, userId, activityId);
  const totalBytes = await getUserTotalEvidenceBytes(client, userId);

  const validation = validateEvidenceUpload({
    mimeType: input.mimeType,
    sizeBytes: input.sizeBytes,
    existingCount: existingRows.length,
    existingTotalBytes: totalBytes,
  });

  if (!validation.ok) {
    throw new ParticipationEvidenceRepositoryError(validation.message);
  }

  const mimeType = validation.mimeType;
  const safeFileName = ensureEvidenceFileName(input.fileName, mimeType);
  const storagePath = buildEvidenceStoragePath({
    userId,
    activityId,
    uuid: generateUuid(),
    fileName: input.fileName,
    mimeType,
  });

  const { error: uploadError } = await client.storage
    .from(EVIDENCE_BUCKET)
    .upload(storagePath, input.body, {
      contentType: mimeType,
      upsert: false,
    });

  if (uploadError) {
    throw new ParticipationEvidenceRepositoryError(
      "Không thể tải minh chứng lên kho lưu trữ.",
      uploadError.message,
    );
  }

  const { data, error } = await client
    .from(PARTICIPATION_EVIDENCE_TABLE)
    .insert({
      user_id: userId,
      activity_id: activityId,
      storage_path: storagePath,
      file_name: safeFileName,
      mime_type: mimeType,
      size_bytes: input.sizeBytes,
    })
    .select(EVIDENCE_COLUMNS)
    .maybeSingle();

  if (error || !data) {
    // Best-effort rollback of the uploaded object so storage does not leak orphans.
    await client.storage
      .from(EVIDENCE_BUCKET)
      .remove([storagePath])
      .catch(() => undefined);

    throw new ParticipationEvidenceRepositoryError(
      "Không thể lưu thông tin minh chứng.",
      error?.message,
    );
  }

  return evidenceFromRow(data as unknown as ParticipationEvidenceRow);
}

export async function replaceEvidence(
  client: SupabaseClient,
  userId: string,
  activityId: string,
  evidenceId: string,
  input: EvidenceUploadInput,
): Promise<ParticipationEvidence> {
  await assertActivityPublished(client, activityId);

  const existingRow = await getEvidenceRowOwnedBy(client, userId, evidenceId);

  if (!existingRow || existingRow.activity_id !== activityId) {
    throw new ParticipationEvidenceRepositoryError("Không tìm thấy minh chứng cần thay.");
  }

  if (!isOwnedEvidencePath(existingRow.storage_path, userId)) {
    throw new ParticipationEvidenceRepositoryError("Không có quyền thay minh chứng này.");
  }

  const existingRows = await listEvidenceRowsForActivity(client, userId, activityId);
  const totalBytes = await getUserTotalEvidenceBytes(client, userId);

  const validation = validateEvidenceUpload({
    mimeType: input.mimeType,
    sizeBytes: input.sizeBytes,
    existingCount: existingRows.filter((row) => row.id !== evidenceId).length,
    existingTotalBytes: Math.max(0, totalBytes - existingRow.size_bytes),
  });

  if (!validation.ok) {
    throw new ParticipationEvidenceRepositoryError(validation.message);
  }

  const mimeType = validation.mimeType;
  const safeFileName = ensureEvidenceFileName(input.fileName, mimeType);
  const storagePath = buildEvidenceStoragePath({
    userId,
    activityId,
    uuid: generateUuid(),
    fileName: input.fileName,
    mimeType,
  });

  const { error: uploadError } = await client.storage
    .from(EVIDENCE_BUCKET)
    .upload(storagePath, input.body, {
      contentType: mimeType,
      upsert: false,
    });

  if (uploadError) {
    throw new ParticipationEvidenceRepositoryError(
      "Không thể tải tệp minh chứng mới lên kho lưu trữ.",
      uploadError.message,
    );
  }

  const { data, error } = await client
    .from(PARTICIPATION_EVIDENCE_TABLE)
    .update({
      storage_path: storagePath,
      file_name: safeFileName,
      mime_type: mimeType,
      size_bytes: input.sizeBytes,
    })
    .eq("id", evidenceId)
    .eq("user_id", userId)
    .select(EVIDENCE_COLUMNS)
    .maybeSingle();

  if (error || !data) {
    await client.storage
      .from(EVIDENCE_BUCKET)
      .remove([storagePath])
      .catch(() => undefined);

    throw new ParticipationEvidenceRepositoryError(
      "Không thể lưu thông tin tệp minh chứng mới.",
      error?.message,
    );
  }

  await client.storage
    .from(EVIDENCE_BUCKET)
    .remove([existingRow.storage_path])
    .catch(() => undefined);

  return evidenceFromRow(data as unknown as ParticipationEvidenceRow);
}

export async function getEvidenceSignedUrl(
  client: SupabaseClient,
  userId: string,
  evidenceId: string,
): Promise<{ url: string; fileName: string }> {
  const row = await getEvidenceRowOwnedBy(client, userId, evidenceId);

  if (!row) {
    throw new ParticipationEvidenceRepositoryError("Không tìm thấy minh chứng.");
  }

  if (!isOwnedEvidencePath(row.storage_path, userId)) {
    throw new ParticipationEvidenceRepositoryError("Không có quyền truy cập minh chứng này.");
  }

  const { data, error } = await client.storage
    .from(EVIDENCE_BUCKET)
    .createSignedUrl(row.storage_path, EVIDENCE_SIGNED_URL_TTL_SECONDS);

  if (error || !data?.signedUrl) {
    throw new ParticipationEvidenceRepositoryError(
      "Không thể tạo liên kết xem minh chứng.",
      error?.message,
    );
  }

  return { url: data.signedUrl, fileName: row.file_name };
}

export async function deleteEvidence(
  client: SupabaseClient,
  userId: string,
  evidenceId: string,
): Promise<void> {
  const row = await getEvidenceRowOwnedBy(client, userId, evidenceId);

  if (!row) {
    throw new ParticipationEvidenceRepositoryError("Không tìm thấy minh chứng để xóa.");
  }

  if (!isOwnedEvidencePath(row.storage_path, userId)) {
    throw new ParticipationEvidenceRepositoryError("Không có quyền xóa minh chứng này.");
  }

  const { error: removeError } = await client.storage
    .from(EVIDENCE_BUCKET)
    .remove([row.storage_path]);

  if (removeError) {
    throw new ParticipationEvidenceRepositoryError(
      "Không thể xóa tệp minh chứng khỏi kho lưu trữ.",
      removeError.message,
    );
  }

  const { error: deleteError } = await client
    .from(PARTICIPATION_EVIDENCE_TABLE)
    .delete()
    .eq("id", evidenceId)
    .eq("user_id", userId);

  if (deleteError) {
    throw new ParticipationEvidenceRepositoryError(
      "Đã xóa tệp nhưng không thể xóa thông tin minh chứng. Vui lòng thử lại.",
      deleteError.message,
    );
  }
}
