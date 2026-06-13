import type { SupabaseClient } from "@supabase/supabase-js";
import { isRegistrationOpen } from "@/lib/registration-status";
import {
  PUBLIC_ACTIVITY_VIEW,
  activityFromPublicActivityRow,
  getPublicActivitySelectColumns,
  type PublicActivityRow,
} from "@/lib/supabase/public-activities";
import type { Activity, Registration, RegistrationStatus } from "@/lib/types";

export { isRegistrationOpen };

export const REGISTRATIONS_TABLE = "registrations";

export type RegistrationRow = {
  id: string;
  user_id: string;
  activity_id: string;
  status: RegistrationStatus;
  registered_at: string;
  cancelled_at: string | null;
  attended_at: string | null;
};

export type RegistrationInsert = {
  user_id: string;
  activity_id: string;
};

export class RegistrationRepositoryError extends Error {
  constructor(
    message: string,
    readonly causeMessage?: string,
  ) {
    super(message);
    this.name = "RegistrationRepositoryError";
  }
}

export function registrationInsertForUser(userId: string, activityId: string): RegistrationInsert {
  return {
    user_id: userId,
    activity_id: activityId,
  };
}

export function registrationFromRow(row: RegistrationRow): Registration {
  return {
    id: row.id,
    userId: row.user_id,
    activityId: row.activity_id,
    status: row.status,
    registeredAt: row.registered_at,
    cancelledAt: row.cancelled_at ?? undefined,
    attendedAt: row.attended_at ?? undefined,
  };
}

const REGISTRATION_COLUMNS =
  "id,user_id,activity_id,status,registered_at,cancelled_at,attended_at";

async function loadPublishedActivity(
  client: SupabaseClient,
  activityId: string,
): Promise<Activity | null> {
  const { data, error } = await client
    .from(PUBLIC_ACTIVITY_VIEW)
    .select(getPublicActivitySelectColumns())
    .eq("id", activityId)
    .maybeSingle();

  if (error) {
    throw new RegistrationRepositoryError("Không thể kiểm tra hoạt động.", error.message);
  }

  if (!data) {
    return null;
  }

  return activityFromPublicActivityRow(data as unknown as PublicActivityRow);
}

export async function getRegistrationRowForUser(
  client: SupabaseClient,
  userId: string,
  activityId: string,
): Promise<RegistrationRow | null> {
  const { data, error } = await client
    .from(REGISTRATIONS_TABLE)
    .select(REGISTRATION_COLUMNS)
    .eq("user_id", userId)
    .eq("activity_id", activityId)
    .maybeSingle();

  if (error) {
    throw new RegistrationRepositoryError("Không thể đọc trạng thái đăng ký.", error.message);
  }

  return (data as unknown as RegistrationRow | null) ?? null;
}

export async function getRegistrationForUser(
  client: SupabaseClient,
  userId: string,
  activityId: string,
): Promise<Registration | null> {
  const row = await getRegistrationRowForUser(client, userId, activityId);

  return row ? registrationFromRow(row) : null;
}

export async function listRegistrationRowsForUser(
  client: SupabaseClient,
  userId: string,
): Promise<RegistrationRow[]> {
  const { data, error } = await client
    .from(REGISTRATIONS_TABLE)
    .select(REGISTRATION_COLUMNS)
    .eq("user_id", userId)
    .order("registered_at", { ascending: false });

  if (error) {
    throw new RegistrationRepositoryError("Không thể đọc danh sách đăng ký.", error.message);
  }

  return (data ?? []) as unknown as RegistrationRow[];
}

export async function listRegistrationsForUser(
  client: SupabaseClient,
  userId: string,
): Promise<Registration[]> {
  const rows = await listRegistrationRowsForUser(client, userId);

  return rows.map(registrationFromRow);
}

export async function registerForActivity(
  client: SupabaseClient,
  userId: string,
  activityId: string,
): Promise<Registration> {
  const activity = await loadPublishedActivity(client, activityId);

  if (!activity) {
    throw new RegistrationRepositoryError("Hoạt động không tồn tại hoặc chưa được công bố.");
  }

  if (!isRegistrationOpen(activity)) {
    throw new RegistrationRepositoryError("Hoạt động đã đóng đăng ký.");
  }

  const existing = await getRegistrationRowForUser(client, userId, activityId);

  if (existing && existing.status === "registered") {
    return registrationFromRow(existing);
  }

  if (existing) {
    const { data, error } = await client
      .from(REGISTRATIONS_TABLE)
      .update({ status: "registered" })
      .eq("user_id", userId)
      .eq("activity_id", activityId)
      .select(REGISTRATION_COLUMNS)
      .maybeSingle();

    if (error) {
      throw new RegistrationRepositoryError("Không thể đăng ký lại hoạt động.", error.message);
    }

    if (!data) {
      throw new RegistrationRepositoryError("Không thể đăng ký lại hoạt động.");
    }

    return registrationFromRow(data as unknown as RegistrationRow);
  }

  const { data, error } = await client
    .from(REGISTRATIONS_TABLE)
    .insert(registrationInsertForUser(userId, activityId))
    .select(REGISTRATION_COLUMNS)
    .maybeSingle();

  if (error) {
    throw new RegistrationRepositoryError("Không thể đăng ký hoạt động.", error.message);
  }

  if (!data) {
    throw new RegistrationRepositoryError("Không thể đăng ký hoạt động.");
  }

  return registrationFromRow(data as unknown as RegistrationRow);
}

export async function cancelRegistration(
  client: SupabaseClient,
  userId: string,
  activityId: string,
): Promise<Registration> {
  const { data, error } = await client
    .from(REGISTRATIONS_TABLE)
    .update({ status: "cancelled" })
    .eq("user_id", userId)
    .eq("activity_id", activityId)
    .select(REGISTRATION_COLUMNS)
    .maybeSingle();

  if (error) {
    throw new RegistrationRepositoryError("Không thể hủy đăng ký.", error.message);
  }

  if (!data) {
    throw new RegistrationRepositoryError("Không tìm thấy đăng ký để hủy.");
  }

  return registrationFromRow(data as unknown as RegistrationRow);
}

export async function markAttended(
  client: SupabaseClient,
  userId: string,
  activityId: string,
): Promise<Registration> {
  const { data, error } = await client
    .from(REGISTRATIONS_TABLE)
    .update({ status: "attended" })
    .eq("user_id", userId)
    .eq("activity_id", activityId)
    .select(REGISTRATION_COLUMNS)
    .maybeSingle();

  if (error) {
    throw new RegistrationRepositoryError("Không thể đánh dấu đã tham gia.", error.message);
  }

  if (!data) {
    throw new RegistrationRepositoryError("Không tìm thấy đăng ký để đánh dấu.");
  }

  return registrationFromRow(data as unknown as RegistrationRow);
}
