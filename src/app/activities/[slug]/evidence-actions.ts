"use server";

import { revalidatePath } from "next/cache";
import {
  getCurrentAuthUserResult,
  isMissingStudentProfileFallback,
  MISSING_STUDENT_PROFILE_MESSAGE,
} from "@/lib/server/current-auth-user";
import {
  addEvidence,
  deleteEvidence,
  getEvidenceSignedUrl,
  listEvidenceForActivity,
  ParticipationEvidenceRepositoryError,
  replaceEvidence,
} from "@/lib/server/participation-evidence-repository";
import { isAllowedEvidenceMimeType } from "@/lib/participation-evidence";
import { createSupabaseSessionServerClient } from "@/lib/supabase/server";
import type { ParticipationEvidence } from "@/lib/types";

export type EvidenceListActionResult =
  | {
      ok: true;
      evidence: ParticipationEvidence[];
      message: string;
    }
  | {
      ok: false;
      message: string;
    };

export type EvidenceMutationActionResult =
  | {
      ok: true;
      evidence: ParticipationEvidence | null;
      message: string;
    }
  | {
      ok: false;
      message: string;
    };

export type EvidenceSignedUrlActionResult =
  | {
      ok: true;
      url: string;
      fileName: string;
      message: string;
    }
  | {
      ok: false;
      message: string;
    };

export async function listMyEvidenceAction(
  activityId: string,
): Promise<EvidenceListActionResult> {
  const guarded = await getGuardedEvidenceClient();

  if (!guarded.ok) {
    return guarded;
  }

  try {
    const evidence = await listEvidenceForActivity(guarded.client, guarded.userId, activityId);

    return {
      ok: true,
      evidence,
      message: "Đã tải danh sách minh chứng.",
    };
  } catch (error) {
    return evidenceActionError(error, "Không thể tải danh sách minh chứng.");
  }
}

export async function addEvidenceAction(
  activityId: string,
  formData: FormData,
): Promise<EvidenceMutationActionResult> {
  const guarded = await getGuardedEvidenceClient();

  if (!guarded.ok) {
    return guarded;
  }

  const file = formData.get("file");

  if (!(file instanceof File)) {
    return { ok: false, message: "Không tìm thấy tệp minh chứng." };
  }

  if (!isAllowedEvidenceMimeType(file.type)) {
    return {
      ok: false,
      message: "Chỉ chấp nhận ảnh JPEG, PNG, WebP hoặc PDF. Không hỗ trợ video.",
    };
  }

  try {
    const body = await file.arrayBuffer();
    const evidence = await addEvidence(guarded.client, guarded.userId, activityId, {
      fileName: file.name,
      mimeType: file.type,
      sizeBytes: file.size,
      body,
    });

    revalidatePath("/registrations");

    return {
      ok: true,
      evidence,
      message: "Đã tải minh chứng cá nhân lên.",
    };
  } catch (error) {
    return evidenceActionError(error, "Không thể tải minh chứng lên.");
  }
}

export async function replaceEvidenceAction(
  activityId: string,
  evidenceId: string,
  formData: FormData,
): Promise<EvidenceMutationActionResult> {
  const guarded = await getGuardedEvidenceClient();

  if (!guarded.ok) {
    return guarded;
  }

  const file = formData.get("file");

  if (!(file instanceof File)) {
    return { ok: false, message: "Không tìm thấy tệp minh chứng." };
  }

  if (!isAllowedEvidenceMimeType(file.type)) {
    return {
      ok: false,
      message: "Chỉ chấp nhận ảnh JPEG, PNG, WebP hoặc PDF. Không hỗ trợ video.",
    };
  }

  try {
    const body = await file.arrayBuffer();
    const evidence = await replaceEvidence(guarded.client, guarded.userId, activityId, evidenceId, {
      fileName: file.name,
      mimeType: file.type,
      sizeBytes: file.size,
      body,
    });

    revalidatePath("/registrations");

    return {
      ok: true,
      evidence,
      message: "Đã thay tệp minh chứng cá nhân.",
    };
  } catch (error) {
    return evidenceActionError(error, "Không thể thay tệp minh chứng.");
  }
}

export async function getEvidenceSignedUrlAction(
  evidenceId: string,
): Promise<EvidenceSignedUrlActionResult> {
  const guarded = await getGuardedEvidenceClient();

  if (!guarded.ok) {
    return guarded;
  }

  try {
    const result = await getEvidenceSignedUrl(guarded.client, guarded.userId, evidenceId);

    return {
      ok: true,
      url: result.url,
      fileName: result.fileName,
      message: "Đã tạo liên kết xem minh chứng.",
    };
  } catch (error) {
    return evidenceActionError(error, "Không thể tạo liên kết xem minh chứng.");
  }
}

export async function deleteEvidenceAction(
  evidenceId: string,
): Promise<EvidenceMutationActionResult> {
  const guarded = await getGuardedEvidenceClient();

  if (!guarded.ok) {
    return guarded;
  }

  try {
    await deleteEvidence(guarded.client, guarded.userId, evidenceId);
    revalidatePath("/registrations");

    return {
      ok: true,
      evidence: null,
      message: "Đã xóa minh chứng.",
    };
  } catch (error) {
    return evidenceActionError(error, "Không thể xóa minh chứng.");
  }
}

async function getGuardedEvidenceClient() {
  const client = await createSupabaseSessionServerClient();

  if (!client) {
    return {
      ok: false as const,
      message: "Tính năng minh chứng đang tạm thời không khả dụng.",
    };
  }

  const auth = await getCurrentAuthUserResult(client);

  if (!auth.user) {
    return {
      ok: false as const,
      message: "Cần đăng nhập bằng tài khoản TDMU để lưu minh chứng.",
    };
  }

  if (isMissingStudentProfileFallback(auth)) {
    return {
      ok: false as const,
      message: MISSING_STUDENT_PROFILE_MESSAGE,
    };
  }

  if (auth.user.role !== "student") {
    return {
      ok: false as const,
      message: "Chỉ tài khoản sinh viên TDMU mới có thể lưu minh chứng cá nhân.",
    };
  }

  return {
    ok: true as const,
    client,
    userId: auth.user.id,
  };
}

function evidenceActionError(error: unknown, fallback: string): { ok: false; message: string } {
  if (error instanceof ParticipationEvidenceRepositoryError) {
    return {
      ok: false,
      message: error.message,
    };
  }

  return {
    ok: false,
    message: fallback,
  };
}
