import { ActivityDetailPage } from "@/components/activity/activity-detail-page";
import { loadPublicActivityBySlugFromSupabase } from "@/lib/server/public-activity-loader";

export default async function Page({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const activity = await loadPublicActivityBySlugFromSupabase(slug);

  return <ActivityDetailPage initialActivity={activity ?? undefined} slug={slug} />;
}
