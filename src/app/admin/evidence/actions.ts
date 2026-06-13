"use server";

import { revalidatePath } from "next/cache";
import {
  getAdminActivityActor,
} from "@/lib/server/admin-activity-auth";
import {
  EvidenceReviewRepositoryError,
  getReviewerEvidenceSignedUrl,
  updateEvidenceReview,
} from "@/lib/server/evidence-review-repository";
import { createSupabaseSessionServerClient } from "@/lib/supabase/server";
import type { EvidenceReviewStatus, ReviewerEvidence } from "@/lib/types";

export type EvidenceReviewActionResult =
  | {
      ok: true;
      evidence: ReviewerEvidence;
      message: string;
    }
  | {
      ok: false;
      message: string;
    };

export type ReviewerEvidenceSignedUrlActionResult =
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

export type EvidenceReviewActionInput = {
  evidenceId: string;
  status: EvidenceReviewStatus;
  reviewNoteInternal?: string | null;
};

export async function updateEvidenceReviewAction(
  input: EvidenceReviewActionInput,
): Promise<EvidenceReviewActionResult> {
  const guarded = await getGuardedReviewerClient();

  if (!guarded.ok) {
    return guarded;
  }

  try {
    const evidence = await updateEvidenceReview(guarded.client, input);

    revalidatePath("/admin/evidence");
    if (evidence.activitySlug) {
      revalidatePath(`/activities/${evidence.activitySlug}`);
    }

    return {
      ok: true,
      evidence,
      message: "Da cap nhat trang thai review minh chung.",
    };
  } catch (error) {
    return evidenceReviewActionError(error, "Khong the cap nhat review minh chung.");
  }
}

export async function getReviewerEvidenceSignedUrlAction(
  evidenceId: string,
): Promise<ReviewerEvidenceSignedUrlActionResult> {
  const guarded = await getGuardedReviewerClient();

  if (!guarded.ok) {
    return guarded;
  }

  try {
    const result = await getReviewerEvidenceSignedUrl(guarded.client, evidenceId);

    return {
      ok: true,
      url: result.url,
      fileName: result.fileName,
      message: "Da tao lien ket xem minh chung.",
    };
  } catch (error) {
    return evidenceReviewActionError(error, "Khong the tao lien ket xem minh chung.");
  }
}

async function getGuardedReviewerClient() {
  const client = await createSupabaseSessionServerClient();

  if (!client) {
    return {
      ok: false as const,
      message: "Tinh nang review minh chung dang tam thoi khong kha dung.",
    };
  }

  const auth = await getAdminActivityActor(client);

  if (!auth.ok) {
    return {
      ok: false as const,
      message: auth.message,
    };
  }

  return {
    ok: true as const,
    client,
  };
}

function evidenceReviewActionError(
  error: unknown,
  fallback: string,
): { ok: false; message: string } {
  if (error instanceof EvidenceReviewRepositoryError) {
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
