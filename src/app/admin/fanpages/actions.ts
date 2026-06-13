"use server";

import { revalidatePath } from "next/cache";
import { getAdminActivityActor } from "@/lib/server/admin-activity-auth";
import {
  createOfficialFanpage,
  FanpageRepositoryError,
  type OfficialFanpageInput,
  updateOfficialFanpage,
  validateOfficialFanpageInput,
} from "@/lib/server/fanpage-repository";
import { createSupabaseSessionServerClient } from "@/lib/supabase/server";
import type { OfficialFanpage } from "@/lib/types";

export type OfficialFanpageActionResult =
  | {
      ok: true;
      fanpage: OfficialFanpage;
      message: string;
    }
  | {
      ok: false;
      message: string;
      errors?: string[];
    };

export async function createOfficialFanpageAction(
  input: OfficialFanpageInput,
): Promise<OfficialFanpageActionResult> {
  const validation = validateOfficialFanpageInput(input);

  if (validation.length > 0) {
    return {
      ok: false,
      message: "Cần kiểm tra lại thông tin fanpage.",
      errors: validation,
    };
  }

  const guarded = await getGuardedAdminClient();

  if (!guarded.ok) {
    return guarded;
  }

  try {
    const fanpage = await createOfficialFanpage(guarded.client, input);
    revalidateFanpagePaths();

    return {
      ok: true,
      fanpage,
      message: "Đã tạo fanpage chính thức.",
    };
  } catch (error) {
    return actionError(error, "Không thể tạo fanpage chính thức.");
  }
}

export async function updateOfficialFanpageAction(
  id: string,
  input: OfficialFanpageInput,
): Promise<OfficialFanpageActionResult> {
  const validation = validateOfficialFanpageInput(input);

  if (validation.length > 0) {
    return {
      ok: false,
      message: "Cần kiểm tra lại thông tin fanpage.",
      errors: validation,
    };
  }

  const guarded = await getGuardedAdminClient();

  if (!guarded.ok) {
    return guarded;
  }

  try {
    const fanpage = await updateOfficialFanpage(guarded.client, id, input);
    revalidateFanpagePaths();

    return {
      ok: true,
      fanpage,
      message: "Đã cập nhật fanpage chính thức.",
    };
  } catch (error) {
    return actionError(error, "Không thể cập nhật fanpage chính thức.");
  }
}

async function getGuardedAdminClient() {
  const client = await createSupabaseSessionServerClient();

  if (!client) {
    return {
      ok: false as const,
      message: "Supabase chưa được cấu hình nên chưa thể chỉnh sửa fanpage chính thức.",
    };
  }

  const auth = await getAdminActivityActor(client);

  if (!auth.ok) {
    return {
      ok: false as const,
      message: auth.message,
    };
  }

  if (auth.actor.role !== "admin") {
    return {
      ok: false as const,
      message: "Chỉ tài khoản admin hệ thống được chỉnh sửa fanpage chính thức.",
    };
  }

  return {
    ok: true as const,
    client,
  };
}

function actionError(error: unknown, fallback: string): OfficialFanpageActionResult {
  if (error instanceof FanpageRepositoryError) {
    if (isDuplicateSlugError(error.causeMessage)) {
      return {
        ok: false,
        message: "Slug fanpage này đã tồn tại. Hãy đổi sang một mã khác.",
      };
    }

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

function isDuplicateSlugError(message?: string) {
  if (!message) return false;
  const normalized = message.toLowerCase();

  return normalized.includes("duplicate key") && normalized.includes("slug");
}

function revalidateFanpagePaths() {
  revalidatePath("/fanpages");
  revalidatePath("/admin");
  revalidatePath("/admin/fanpages");
  revalidatePath("/admin/organizations");
}
