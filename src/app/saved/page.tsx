import { SavedActivitiesPage } from "@/components/activity/saved-activities-page";
import { loadCurrentSavedActivities } from "@/lib/server/saved-activity-loader";
import { loadPublicActivitiesFromSupabase } from "@/lib/server/public-activity-loader";

export default async function Page() {
  const [savedActivities, publicActivities] = await Promise.all([
    loadCurrentSavedActivities(),
    loadPublicActivitiesFromSupabase(),
  ]);

  return (
    <SavedActivitiesPage
      allPublicActivities={publicActivities.ok ? publicActivities.activities : []}
      initialActivities={savedActivities.activities}
      initialMessage={savedActivities.message}
      initialUser={savedActivities.user}
    />
  );
}
