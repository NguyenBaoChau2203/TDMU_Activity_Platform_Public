import {
  getAdminActivityActor,
  getAdminActivityAuthFailureMessage,
  type AdminActivityActor,
  type AdminActivityAuthFailureReason,
} from "@/lib/server/admin-activity-auth";
import {
  loadAdminTaxonomy,
  type TaxonomyData,
} from "@/lib/server/taxonomy-repository";
import { createSupabaseSessionServerClient } from "@/lib/supabase/server";

export type AdminTaxonomyProductionStatus =
  | {
      mode: "production";
      allowed: true;
      actor: AdminActivityActor;
      message: string;
    }
  | {
      mode: "demo";
      allowed: false;
      reason: AdminActivityAuthFailureReason | "read_failed";
      message: string;
      demoFallbackAvailable: true;
    };

export type AdminOrganizationProductionData = {
  status: AdminTaxonomyProductionStatus;
  taxonomy: TaxonomyData;
};

const EMPTY_TAXONOMY: TaxonomyData = {
  categories: [],
  faculties: [],
  organizations: [],
};

export async function loadAdminOrganizationProductionData(): Promise<AdminOrganizationProductionData> {
  const client = await createSupabaseSessionServerClient();

  if (!client) {
    return {
      status: productionUnavailable("supabase_not_configured"),
      taxonomy: EMPTY_TAXONOMY,
    };
  }

  const auth = await getAdminActivityActor(client);

  if (!auth.ok) {
    return {
      status: productionUnavailable(auth.reason, auth.message),
      taxonomy: EMPTY_TAXONOMY,
    };
  }

  if (auth.actor.role !== "admin") {
    return {
      status: productionUnavailable(
        "forbidden",
        "Chỉ tài khoản admin hệ thống được chỉnh sửa danh mục bộ lọc.",
      ),
      taxonomy: EMPTY_TAXONOMY,
    };
  }

  try {
    return {
      status: {
        mode: "production",
        allowed: true,
        actor: auth.actor,
        message: "Đang kết nối danh mục bộ lọc từ Supabase.",
      },
      taxonomy: await loadAdminTaxonomy(client),
    };
  } catch (error) {
    return {
      status: productionUnavailable(
        "read_failed",
        error instanceof Error ? error.message : "Không thể tải danh mục bộ lọc.",
      ),
      taxonomy: EMPTY_TAXONOMY,
    };
  }
}

function productionUnavailable(
  reason: AdminActivityAuthFailureReason | "read_failed",
  message = reason === "read_failed"
    ? "Không thể kết nối danh mục bộ lọc lúc này."
    : getAdminActivityAuthFailureMessage(reason),
): AdminTaxonomyProductionStatus {
  return {
    mode: "demo",
    allowed: false,
    reason,
    message,
    demoFallbackAvailable: true,
  };
}
