import {
  getAdminActivityActor,
  getAdminActivityAuthFailureMessage,
  type AdminActivityActor,
  type AdminActivityAuthFailureReason,
} from "@/lib/server/admin-activity-auth";
import {
  getAdminActivityById,
  listAdminActivities,
} from "@/lib/server/activity-repository";
import {
  loadAdminTaxonomy,
  type TaxonomyData,
} from "@/lib/server/taxonomy-repository";
import { createSupabaseSessionServerClient } from "@/lib/supabase/server";
import type { Activity } from "@/lib/types";

export type AdminProductionUnavailableReason =
  | AdminActivityAuthFailureReason
  | "read_failed";

export type AdminProductionStatus =
  | {
      mode: "production";
      allowed: true;
      actor: AdminActivityActor;
      message: string;
    }
  | {
      mode: "demo";
      allowed: false;
      reason: AdminProductionUnavailableReason;
      message: string;
      demoFallbackAvailable: true;
    };

export type AdminDashboardProductionData = {
  status: AdminProductionStatus;
  activities: Activity[];
  taxonomy: TaxonomyData;
};

export type AdminActivityFormProductionData = {
  status: AdminProductionStatus;
  activity: Activity | null;
  taxonomy: TaxonomyData;
};

const EMPTY_TAXONOMY: TaxonomyData = {
  categories: [],
  faculties: [],
  organizations: [],
};

export async function loadAdminDashboardProductionData(): Promise<AdminDashboardProductionData> {
  const client = await createSupabaseSessionServerClient();

  if (!client) {
    return {
      status: productionUnavailable("supabase_not_configured"),
      activities: [],
      taxonomy: EMPTY_TAXONOMY,
    };
  }

  const auth = await getAdminActivityActor(client);

  if (!auth.ok) {
    return {
      status: productionUnavailable(auth.reason, auth.message),
      activities: [],
      taxonomy: EMPTY_TAXONOMY,
    };
  }

  try {
    return {
      status: {
        mode: "production",
        allowed: true,
        actor: auth.actor,
        message: "Đang kết nối hệ thống quản trị.",
      },
      activities: await listAdminActivities(client),
      taxonomy: await loadAdminTaxonomy(client),
    };
  } catch (error) {
    return {
      status: productionUnavailable(
        "read_failed",
        error instanceof Error ? error.message : "Không thể tải danh sách hoạt động.",
      ),
      activities: [],
      taxonomy: EMPTY_TAXONOMY,
    };
  }
}

export async function loadAdminActivityFormProductionData(
  activityId?: string,
): Promise<AdminActivityFormProductionData> {
  const dashboardData = await loadAdminDashboardProductionData();

  if (dashboardData.status.mode !== "production" || !activityId) {
    return {
      status: dashboardData.status,
      activity: null,
      taxonomy: dashboardData.taxonomy,
    };
  }

  const activity = dashboardData.activities.find((item) => item.id === activityId);

  if (activity) {
    return {
      status: dashboardData.status,
      activity,
      taxonomy: dashboardData.taxonomy,
    };
  }

  const client = await createSupabaseSessionServerClient();

  if (!client) {
    return {
      status: productionUnavailable("supabase_not_configured"),
      activity: null,
      taxonomy: EMPTY_TAXONOMY,
    };
  }

  try {
    return {
      status: dashboardData.status,
      activity: await getAdminActivityById(client, activityId),
      taxonomy: dashboardData.taxonomy,
    };
  } catch {
    return {
      status: productionUnavailable("read_failed", "Không thể tải hoạt động để chỉnh sửa."),
      activity: null,
      taxonomy: EMPTY_TAXONOMY,
    };
  }
}

function productionUnavailable(
  reason: AdminProductionUnavailableReason,
  message = reason === "read_failed"
    ? "Không thể kết nối hệ thống quản trị lúc này."
    : getAdminActivityAuthFailureMessage(reason),
): AdminProductionStatus {
  return {
    mode: "demo",
    allowed: false,
    reason,
    message,
    demoFallbackAvailable: true,
  };
}
