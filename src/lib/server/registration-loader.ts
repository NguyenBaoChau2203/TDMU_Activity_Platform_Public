import { getCurrentAuthUserResult } from "@/lib/server/current-auth-user";
import {
  listRegistrationsForUser,
  RegistrationRepositoryError,
} from "@/lib/server/registration-repository";
import {
  PUBLIC_ACTIVITY_VIEW,
  activityFromPublicActivityRow,
  getPublicActivitySelectColumns,
  type PublicActivityRow,
} from "@/lib/supabase/public-activities";
import { createSupabaseSessionServerClient } from "@/lib/supabase/server";
import type { Activity, Registration } from "@/lib/types";
import type { AuthUser } from "@/lib/auth";

export type RegistrationWithActivity = {
  registration: Registration;
  activity: Activity | null;
};

export type MyRegistrationsLoadResult =
  | {
      ok: true;
      user: AuthUser;
      items: RegistrationWithActivity[];
      message: string;
    }
  | {
      ok: false;
      user: null;
      items: [];
      message: string;
    };

export async function loadCurrentRegistrations(): Promise<MyRegistrationsLoadResult> {
  const client = await createSupabaseSessionServerClient();

  if (!client) {
    return unavailable(
      "Supabase đăng ký chưa được cấu hình. Local demo fallback chỉ dùng để thử UI.",
    );
  }

  const auth = await getCurrentAuthUserResult(client);

  if (!auth.user) {
    return unavailable("Cần đăng nhập bằng tài khoản TDMU để xem hoạt động đã đăng ký.");
  }

  if (auth.user.role !== "student") {
    return unavailable("Chỉ tài khoản sinh viên TDMU mới có danh sách hoạt động đã đăng ký.");
  }

  try {
    const registrations = await listRegistrationsForUser(client, auth.user.id);
    const activityIds = registrations.map((registration) => registration.activityId);
    const activityById = await loadActivitiesByIds(client, activityIds);

    return {
      ok: true,
      user: auth.user,
      items: registrations.map((registration) => ({
        registration,
        activity: activityById.get(registration.activityId) ?? null,
      })),
      message: "Hoạt động đã đăng ký được đọc từ Supabase và RLS theo user hiện tại.",
    };
  } catch (error) {
    return unavailable(
      error instanceof RegistrationRepositoryError
        ? `${error.message} ${error.causeMessage ?? ""}`.trim()
        : "Không thể đọc hoạt động đã đăng ký.",
    );
  }
}

async function loadActivitiesByIds(
  client: NonNullable<Awaited<ReturnType<typeof createSupabaseSessionServerClient>>>,
  activityIds: string[],
): Promise<Map<string, Activity>> {
  if (activityIds.length === 0) {
    return new Map();
  }

  const { data, error } = await client
    .from(PUBLIC_ACTIVITY_VIEW)
    .select(getPublicActivitySelectColumns())
    .in("id", activityIds);

  if (error) {
    throw new RegistrationRepositoryError("Không thể đọc hoạt động đã đăng ký.", error.message);
  }

  return new Map(
    ((data ?? []) as unknown as PublicActivityRow[]).map((row) => [
      row.id,
      activityFromPublicActivityRow(row),
    ]),
  );
}

export async function loadCurrentRegistrationsList(): Promise<Registration[]> {
  const client = await createSupabaseSessionServerClient();

  if (!client) {
    return [];
  }

  const auth = await getCurrentAuthUserResult(client);

  if (!auth.user || auth.user.role !== "student") {
    return [];
  }

  try {
    return await listRegistrationsForUser(client, auth.user.id);
  } catch {
    return [];
  }
}

function unavailable(message: string): MyRegistrationsLoadResult {
  return {
    ok: false,
    user: null,
    items: [],
    message,
  };
}
