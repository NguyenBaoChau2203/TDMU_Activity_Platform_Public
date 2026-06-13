import type { SupabaseClient } from "@supabase/supabase-js";
import {
  PUBLIC_ACTIVITY_VIEW,
  activityFromPublicActivityRow,
  getPublicActivitySelectColumns,
  type PublicActivityRow,
} from "@/lib/supabase/public-activities";
import type { Activity } from "@/lib/types";

export type SavedActivityRow = {
  user_id: string;
  activity_id: string;
  created_at: string;
};

export type SavedActivityInsert = {
  user_id: string;
  activity_id: string;
};

export class SavedActivityRepositoryError extends Error {
  constructor(
    message: string,
    readonly causeMessage?: string,
  ) {
    super(message);
    this.name = "SavedActivityRepositoryError";
  }
}

export function savedActivityInsertForUser(userId: string, activityId: string): SavedActivityInsert {
  return {
    user_id: userId,
    activity_id: activityId,
  };
}

export async function listSavedActivityRowsForUser(client: SupabaseClient, userId: string) {
  const { data, error } = await client
    .from("saved_activities")
    .select("user_id,activity_id,created_at")
    .eq("user_id", userId)
    .order("created_at", { ascending: false });

  if (error) {
    throw new SavedActivityRepositoryError("Không thể đọc danh sách hoạt động đã lưu.", error.message);
  }

  return (data ?? []) as unknown as SavedActivityRow[];
}

export async function listSavedActivityIdsForUser(client: SupabaseClient, userId: string) {
  const rows = await listSavedActivityRowsForUser(client, userId);

  return rows.map((row) => row.activity_id);
}

export async function listSavedActivitiesForUser(client: SupabaseClient, userId: string): Promise<Activity[]> {
  const savedRows = await listSavedActivityRowsForUser(client, userId);
  const activityIds = savedRows.map((row) => row.activity_id);

  if (activityIds.length === 0) {
    return [];
  }

  const { data, error } = await client
    .from(PUBLIC_ACTIVITY_VIEW)
    .select(getPublicActivitySelectColumns())
    .in("id", activityIds);

  if (error) {
    throw new SavedActivityRepositoryError("Không thể đọc hoạt động đã lưu.", error.message);
  }

  const activityById = new Map(
    ((data ?? []) as unknown as PublicActivityRow[]).map((row) => [
      row.id,
      activityFromPublicActivityRow(row),
    ]),
  );

  return activityIds
    .map((activityId) => activityById.get(activityId))
    .filter((activity): activity is Activity => Boolean(activity));
}

export async function saveActivityForUser(client: SupabaseClient, userId: string, activityId: string) {
  const { error } = await client
    .from("saved_activities")
    .upsert(savedActivityInsertForUser(userId, activityId), {
      ignoreDuplicates: true,
      onConflict: "user_id,activity_id",
    });

  if (error) {
    throw new SavedActivityRepositoryError("Không thể lưu hoạt động.", error.message);
  }
}

export async function unsaveActivityForUser(client: SupabaseClient, userId: string, activityId: string) {
  const { error } = await client
    .from("saved_activities")
    .delete()
    .eq("user_id", userId)
    .eq("activity_id", activityId);

  if (error) {
    throw new SavedActivityRepositoryError("Không thể bỏ lưu hoạt động.", error.message);
  }
}
