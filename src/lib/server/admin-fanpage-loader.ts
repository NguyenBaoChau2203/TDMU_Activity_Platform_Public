import {
  getAdminActivityActor,
  getAdminActivityAuthFailureMessage,
  type AdminActivityActor,
  type AdminActivityAuthFailureReason,
} from "@/lib/server/admin-activity-auth";
import { listOfficialFanpages } from "@/lib/server/fanpage-repository";
import { listOrganizations } from "@/lib/server/taxonomy-repository";
import { createSupabaseSessionServerClient } from "@/lib/supabase/server";
import type { OfficialFanpage, Organization } from "@/lib/types";

export type AdminFanpageProductionStatus =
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

export type AdminFanpageProductionData = {
  status: AdminFanpageProductionStatus;
  fanpages: OfficialFanpage[];
  organizations: Organization[];
};

export async function loadAdminFanpageProductionData(): Promise<AdminFanpageProductionData> {
  const client = await createSupabaseSessionServerClient();

  if (!client) {
    return unavailable("supabase_not_configured");
  }

  const auth = await getAdminActivityActor(client);

  if (!auth.ok) {
    return unavailable(auth.reason, auth.message);
  }

  if (auth.actor.role !== "admin") {
    return unavailable("forbidden", "Chỉ tài khoản admin hệ thống được chỉnh sửa fanpage chính thức.");
  }

  try {
    const [fanpages, organizations] = await Promise.all([
      listOfficialFanpages(client, { activeOnly: false }),
      listOrganizations(client, { activeOnly: false }),
    ]);

    return {
      status: {
        mode: "production",
        allowed: true,
        actor: auth.actor,
        message: "Đang kết nối danh sách fanpage chính thức từ Supabase.",
      },
      fanpages,
      organizations,
    };
  } catch (error) {
    return unavailable(
      "read_failed",
      error instanceof Error ? error.message : "Không thể tải danh sách fanpage chính thức.",
    );
  }
}

function unavailable(
  reason: AdminActivityAuthFailureReason | "read_failed",
  message = reason === "read_failed"
    ? "Không thể kết nối danh sách fanpage chính thức lúc này."
    : getAdminActivityAuthFailureMessage(reason),
): AdminFanpageProductionData {
  return {
    status: {
      mode: "demo",
      allowed: false,
      reason,
      message,
      demoFallbackAvailable: true,
    },
    fanpages: [],
    organizations: [],
  };
}
