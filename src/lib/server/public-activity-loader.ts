import {
  PUBLIC_ACTIVITY_VIEW,
  activityFromPublicActivityRow,
  assertPublicActivityProjectionSafe,
  getPublicActivitySelectColumns,
  type PublicActivityRow,
} from "@/lib/supabase/public-activities";
import { createSupabaseAnonServerClient } from "@/lib/supabase/server";
import type { Activity } from "@/lib/types";
import { unstable_noStore as noStore } from "next/cache";

export type PublicActivityLoadResult =
  | {
      ok: true;
      configured: true;
      activities: Activity[];
    }
  | {
      ok: false;
      configured: boolean;
      activities: [];
      message: string;
    };

export async function loadPublicActivitiesFromSupabase(): Promise<PublicActivityLoadResult> {
  noStore();

  const client = createSupabaseAnonServerClient();

  if (!client) {
    return {
      ok: false,
      configured: false,
      activities: [],
      message: "Supabase public read chưa được cấu hình; dùng seed/local demo fallback.",
    };
  }

  assertPublicActivityProjectionSafe();

  const { data, error } = await client
    .from(PUBLIC_ACTIVITY_VIEW)
    .select(getPublicActivitySelectColumns())
    // Sort by source_published_at desc so manually-entered source dates drive order.
    // nullsFirst: false means rows without source_published_at sink to the bottom of this sort key.
    // The secondary created_at desc provides a stable fallback for null-source-date rows.
    .order("source_published_at", { ascending: false, nullsFirst: false })
    .order("created_at", { ascending: false });

  if (error) {
    return {
      ok: false,
      configured: true,
      activities: [],
      message: "Không thể đọc public_activities; dùng seed/local demo fallback.",
    };
  }

  return {
    ok: true,
    configured: true,
    activities: ((data ?? []) as unknown as PublicActivityRow[]).map(activityFromPublicActivityRow),
  };
}

export async function loadPublicActivityBySlugFromSupabase(slug: string) {
  noStore();

  const client = createSupabaseAnonServerClient();

  if (!client) {
    return null;
  }

  assertPublicActivityProjectionSafe();

  const { data, error } = await client
    .from(PUBLIC_ACTIVITY_VIEW)
    .select(getPublicActivitySelectColumns())
    .eq("slug", slug)
    .maybeSingle();

  if (error || !data) {
    return null;
  }

  return activityFromPublicActivityRow(data as unknown as PublicActivityRow);
}
