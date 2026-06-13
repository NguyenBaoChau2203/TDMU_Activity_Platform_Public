"use server";

import { revalidatePath } from "next/cache";
import {
  getCurrentAuthUserResult,
  isMissingStudentProfileFallback,
  MISSING_STUDENT_PROFILE_MESSAGE,
} from "@/lib/server/current-auth-user";
import { getProductionActivityIdErrorMessage } from "@/lib/activity-id";
import {
  listSavedActivityIdsForUser,
  saveActivityForUser,
  SavedActivityRepositoryError,
  unsaveActivityForUser,
} from "@/lib/server/saved-activity-repository";
import { createSupabaseSessionServerClient } from "@/lib/supabase/server";

export type SavedActivityActionResult =
  | {
      ok: true;
      saved: boolean;
      savedActivityIds?: string[];
      message: string;
    }
  | {
      ok: false;
      message: string;
    };

export async function listSavedActivityIdsAction(): Promise<SavedActivityActionResult> {
  const guarded = await getGuardedSavedActivityClient();

  if (!guarded.ok) {
    return guarded;
  }

  try {
    const savedActivityIds = await listSavedActivityIdsForUser(guarded.client, guarded.userId);

    return {
      ok: true,
      saved: false,
      savedActivityIds,
      message: "Đã tải trạng thái hoạt động đã lưu.",
    };
  } catch (error) {
    return savedActionError(error, "Không thể tải trạng thái hoạt động đã lưu.");
  }
}

export async function saveActivityAction(activityId: string): Promise<SavedActivityActionResult> {
  const activityIdErrorMessage = getProductionActivityIdErrorMessage(activityId);

  if (activityIdErrorMessage) {
    return {
      ok: false,
      message: activityIdErrorMessage,
    };
  }

  const guarded = await getGuardedSavedActivityClient();

  if (!guarded.ok) {
    return guarded;
  }

  try {
    await saveActivityForUser(guarded.client, guarded.userId, activityId);
    revalidateSavedActivityPaths();

    return {
      ok: true,
      saved: true,
      message: "Đã lưu hoạt động.",
    };
  } catch (error) {
    return savedActionError(error, "Không thể lưu hoạt động.");
  }
}

export async function unsaveActivityAction(activityId: string): Promise<SavedActivityActionResult> {
  const activityIdErrorMessage = getProductionActivityIdErrorMessage(activityId);

  if (activityIdErrorMessage) {
    return {
      ok: false,
      message: activityIdErrorMessage,
    };
  }

  const guarded = await getGuardedSavedActivityClient();

  if (!guarded.ok) {
    return guarded;
  }

  try {
    await unsaveActivityForUser(guarded.client, guarded.userId, activityId);
    revalidateSavedActivityPaths();

    return {
      ok: true,
      saved: false,
      message: "Đã bỏ lưu hoạt động.",
    };
  } catch (error) {
    return savedActionError(error, "Không thể bỏ lưu hoạt động.");
  }
}

async function getGuardedSavedActivityClient() {
  const client = await createSupabaseSessionServerClient();

  if (!client) {
    return {
      ok: false as const,
      message: "Tính năng lưu hoạt động đang tạm thời không khả dụng.",
    };
  }

  const auth = await getCurrentAuthUserResult(client);

  if (!auth.user) {
    return {
      ok: false as const,
      message: "Cần đăng nhập bằng tài khoản TDMU để lưu hoạt động.",
    };
  }

  if (isMissingStudentProfileFallback(auth)) {
    return {
      ok: false as const,
      message: MISSING_STUDENT_PROFILE_MESSAGE,
    };
  }

  return {
    ok: true as const,
    client,
    userId: auth.user.id,
  };
}

function savedActionError(error: unknown, fallback: string): SavedActivityActionResult {
  if (error instanceof SavedActivityRepositoryError) {
    if (isMissingSavedActivitiesTable(error.causeMessage)) {
      return {
        ok: false,
        message:
          "Tính năng lưu hoạt động chưa sẵn sàng. Vui lòng chạy migration mới nhất rồi thử lại.",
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

function isMissingSavedActivitiesTable(message?: string) {
  if (!message) return false;
  const normalized = message.toLowerCase();
  return normalized.includes("saved_activities") &&
    (normalized.includes("could not find the table") ||
      normalized.includes("schema cache") ||
      (normalized.includes("relation") && normalized.includes("does not exist")));
}

function revalidateSavedActivityPaths() {
  revalidatePath("/");
  revalidatePath("/saved");
}
