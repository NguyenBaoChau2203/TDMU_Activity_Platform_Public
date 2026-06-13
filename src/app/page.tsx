import { ActivityFeed } from "@/components/activity/activity-feed";
import { AppShell } from "@/components/layout/app-shell";
import { loadPublicActivitiesFromSupabase } from "@/lib/server/public-activity-loader";

export default async function HomePage() {
  const publicActivities = await loadPublicActivitiesFromSupabase();

  return (
    <AppShell boxed={false}>
      <h1 className="sr-only">Bảng tin hoạt động sinh viên</h1>
      <ActivityFeed
        initialSupabaseActivities={publicActivities.ok ? publicActivities.activities : []}
        supabaseConfigured={publicActivities.configured}
        supabaseOk={publicActivities.ok}
      />
    </AppShell>
  );
}
