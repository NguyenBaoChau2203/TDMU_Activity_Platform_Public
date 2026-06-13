import type { Activity } from "@/lib/types";
import { sortActivitiesBySourceDate } from "@/lib/activity-sorting";
type ResolvePublicFeedActivitiesInput = {
  demoFallbackAllowed: boolean;
  demoActivities: Activity[];
  supabaseActivities: Activity[];
};

export function resolvePublicFeedActivities({
  demoFallbackAllowed,
  demoActivities,
  supabaseActivities,
}: ResolvePublicFeedActivitiesInput) {
  if (supabaseActivities.length > 0) {
    return supabaseActivities;
  }

  return demoFallbackAllowed ? sortActivitiesBySourceDate(demoActivities) : [];
}
