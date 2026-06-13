import { getCurrentAuthUserResult } from "@/lib/server/current-auth-user";
import {
  listSavedActivitiesForUser,
  listSavedActivityIdsForUser,
  SavedActivityRepositoryError,
} from "@/lib/server/saved-activity-repository";
import { createSupabaseSessionServerClient } from "@/lib/supabase/server";
import type { Activity } from "@/lib/types";
import type { AuthUser } from "@/lib/auth";

export type SavedActivitiesLoadResult =
  | {
      ok: true;
      user: AuthUser;
      activities: Activity[];
      savedActivityIds: string[];
      message: string;
    }
  | {
      ok: false;
      user: null;
      activities: [];
      savedActivityIds: [];
      message: string;
    };

export async function loadCurrentSavedActivityIds() {
  const client = await createSupabaseSessionServerClient();

  if (!client) {
    return [];
  }

  const auth = await getCurrentAuthUserResult(client);

  if (!auth.user) {
    return [];
  }

  try {
    return await listSavedActivityIdsForUser(client, auth.user.id);
  } catch {
    return [];
  }
}

export async function loadCurrentSavedActivities(): Promise<SavedActivitiesLoadResult> {
  const client = await createSupabaseSessionServerClient();

  if (!client) {
    return unavailable("Supabase saved activities chưa được cấu hình. Local demo fallback chỉ dùng để thử UI.");
  }

  const auth = await getCurrentAuthUserResult(client);

  if (!auth.user) {
    return unavailable("Cần đăng nhập bằng tài khoản TDMU để xem hoạt động đã lưu.");
  }

  try {
    const activities = await listSavedActivitiesForUser(client, auth.user.id);

    return {
      ok: true,
      user: auth.user,
      activities,
      savedActivityIds: activities.map((activity) => activity.id),
      message: "Hoạt động đã lưu được đọc từ Supabase và RLS theo user hiện tại.",
    };
  } catch (error) {
    return unavailable(
      error instanceof SavedActivityRepositoryError
        ? `${error.message} ${error.causeMessage ?? ""}`.trim()
        : "Không thể đọc hoạt động đã lưu.",
    );
  }
}

function unavailable(message: string): SavedActivitiesLoadResult {
  return {
    ok: false,
    user: null,
    activities: [],
    savedActivityIds: [],
    message,
  };
}
