"use server";

import { revalidatePath } from "next/cache";
import { validateActivityInput, type ActivityFormInput } from "@/lib/activity-validation";
import { validateImportedActivitySaveInput } from "@/lib/import-activity-guard";
import { getAdminActivityActor } from "@/lib/server/admin-activity-auth";
import {
  ActivityRepositoryError,
  createAdminActivity,
  deleteDraftAdminActivity,
  updateAdminActivity,
  updateAdminActivityStatus,
} from "@/lib/server/activity-repository";
import {
  createSourceImportRecord,
  SourceImportRepositoryError,
  type SourceImportRepositoryInput,
} from "@/lib/server/source-import-repository";
import { createSupabaseSessionServerClient } from "@/lib/supabase/server";
import type { Activity } from "@/lib/types";

export type AdminActivityActionResult =
  | {
      ok: true;
      activity: Activity;
      message: string;
    }
  | {
      ok: false;
      message: string;
      errors?: string[];
    };

export async function createAdminActivityAction(
  input: ActivityFormInput,
): Promise<AdminActivityActionResult> {
  const validation = validateActivityInput(input);

  if (validation.length > 0) {
    return {
      ok: false,
      message: "Cần kiểm tra lại thông tin hoạt động.",
      errors: validation,
    };
  }

  const guarded = await getGuardedSupabaseClient();

  if (!guarded.ok) {
    return guarded;
  }

  try {
    const activity = await createAdminActivity(guarded.client, input);
    revalidateActivityPaths(activity);

    return {
      ok: true,
      activity,
      message: "Đã tạo hoạt động.",
    };
  } catch (error) {
    return actionError(error, "Không thể tạo hoạt động.");
  }
}

export type ImportedAdminActivityInput = Omit<SourceImportRepositoryInput, "activityId">;

export async function createImportedAdminActivityAction(
  input: ActivityFormInput,
  importInput: ImportedAdminActivityInput,
): Promise<AdminActivityActionResult> {
  const validation = validateImportedActivitySaveInput(input);
  const importErrors: string[] = [];

  if (!importInput.rawText.trim()) {
    importErrors.push("Noi dung import la bat buoc de luu nhat ky nguon.");
  }

  if (validation.length > 0 || importErrors.length > 0) {
    return {
      ok: false,
      message: "Can kiem tra lai thong tin import.",
      errors: [...validation, ...importErrors],
    };
  }

  const guarded = await getGuardedSupabaseClient();

  if (!guarded.ok) {
    return guarded;
  }

  try {
    const activity = await createAdminActivity(guarded.client, input);

    await createSourceImportRecord(guarded.client, {
      ...importInput,
      activityId: activity.id,
    });

    revalidateActivityPaths(activity);

    return {
      ok: true,
      activity,
      message: input.status === "published"
        ? "Da tao va xuat ban hoat dong tu import."
        : "Da tao hoat dong tu import.",
    };
  } catch (error) {
    return actionError(error, "Khong the tao hoat dong tu import.");
  }
}

export async function updateAdminActivityAction(
  id: string,
  input: ActivityFormInput,
): Promise<AdminActivityActionResult> {
  const validation = validateActivityInput(input);

  if (validation.length > 0) {
    return {
      ok: false,
      message: "Cần kiểm tra lại thông tin hoạt động.",
      errors: validation,
    };
  }

  const guarded = await getGuardedSupabaseClient();

  if (!guarded.ok) {
    return guarded;
  }

  try {
    const activity = await updateAdminActivity(guarded.client, id, input);
    revalidateActivityPaths(activity);

    return {
      ok: true,
      activity,
      message: "Đã cập nhật hoạt động.",
    };
  } catch (error) {
    return actionError(error, "Không thể cập nhật hoạt động.");
  }
}

export async function publishAdminActivityAction(id: string): Promise<AdminActivityActionResult> {
  return updateProductionStatus(id, "published", "Đã đăng hoạt động.");
}

export async function unpublishAdminActivityAction(id: string): Promise<AdminActivityActionResult> {
  return updateProductionStatus(id, "draft", "Đã gỡ hoạt động về bản nháp.");
}

export async function deleteDraftAdminActivityAction(
  id: string,
): Promise<AdminActivityActionResult> {
  const guarded = await getGuardedSupabaseClient();

  if (!guarded.ok) {
    return guarded;
  }

  try {
    const activity = await deleteDraftAdminActivity(guarded.client, id);
    revalidateActivityPaths(activity);

    return {
      ok: true,
      activity,
      message: "Đã xóa bản nháp.",
    };
  } catch (error) {
    return actionError(error, "Không thể xóa bản nháp.");
  }
}

async function updateProductionStatus(
  id: string,
  status: "draft" | "published",
  message: string,
): Promise<AdminActivityActionResult> {
  const guarded = await getGuardedSupabaseClient();

  if (!guarded.ok) {
    return guarded;
  }

  try {
    const activity = await updateAdminActivityStatus(guarded.client, id, status);
    revalidateActivityPaths(activity);

    return {
      ok: true,
      activity,
      message,
    };
  } catch (error) {
    return actionError(error, "Không thể cập nhật trạng thái hoạt động.");
  }
}

async function getGuardedSupabaseClient() {
  const client = await createSupabaseSessionServerClient();

  if (!client) {
    return {
      ok: false as const,
      message: "Khu vực quản trị đang chạy ở chế độ dùng thử trên trình duyệt này.",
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
    actor: auth.actor,
  };
}

function actionError(error: unknown, fallback: string): AdminActivityActionResult {
  if (error instanceof ActivityRepositoryError || error instanceof SourceImportRepositoryError) {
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

function revalidateActivityPaths(activity: Activity) {
  revalidatePath("/");
  revalidatePath("/admin");
  revalidatePath(`/activities/${activity.slug}`);
}
