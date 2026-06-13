import {
  getAdminActivityActor,
  getAdminActivityAuthFailureMessage,
  type AdminActivityActor,
  type AdminActivityAuthFailureReason,
} from "@/lib/server/admin-activity-auth";
import {
  listEvidenceForReview,
  type EvidenceReviewFilters,
} from "@/lib/server/evidence-review-repository";
import { createSupabaseSessionServerClient } from "@/lib/supabase/server";
import type { ReviewerEvidence } from "@/lib/types";

export type EvidenceReviewProductionUnavailableReason =
  | AdminActivityAuthFailureReason
  | "read_failed";

export type EvidenceReviewProductionStatus =
  | {
      mode: "production";
      allowed: true;
      actor: AdminActivityActor;
      message: string;
    }
  | {
      mode: "demo";
      allowed: false;
      reason: EvidenceReviewProductionUnavailableReason;
      message: string;
      demoFallbackAvailable: true;
    };

export type EvidenceReviewProductionData = {
  status: EvidenceReviewProductionStatus;
  evidence: ReviewerEvidence[];
};

export async function loadEvidenceReviewProductionData(
  filters: EvidenceReviewFilters = {},
): Promise<EvidenceReviewProductionData> {
  const client = await createSupabaseSessionServerClient();

  if (!client) {
    return {
      status: productionUnavailable("supabase_not_configured"),
      evidence: [],
    };
  }

  const auth = await getAdminActivityActor(client);

  if (!auth.ok) {
    return {
      status: productionUnavailable(auth.reason, auth.message),
      evidence: [],
    };
  }

  try {
    return {
      status: {
        mode: "production",
        allowed: true,
        actor: auth.actor,
        message: "Dang ket noi he thong review minh chung.",
      },
      evidence: await listEvidenceForReview(client, filters),
    };
  } catch (error) {
    return {
      status: productionUnavailable(
        "read_failed",
        error instanceof Error
          ? error.message
          : "Khong the tai danh sach minh chung review.",
      ),
      evidence: [],
    };
  }
}

function productionUnavailable(
  reason: EvidenceReviewProductionUnavailableReason,
  message = reason === "read_failed"
    ? "Khong the ket noi he thong review minh chung luc nay."
    : getAdminActivityAuthFailureMessage(reason),
): EvidenceReviewProductionStatus {
  return {
    mode: "demo",
    allowed: false,
    reason,
    message,
    demoFallbackAvailable: true,
  };
}
