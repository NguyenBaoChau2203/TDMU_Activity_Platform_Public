import { ActivityFormPage } from "@/components/admin/activity-form";
import { loadAdminActivityFormProductionData } from "@/lib/server/admin-activity-loader";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const productionData = await loadAdminActivityFormProductionData(id);

  return <ActivityFormPage activityId={id} productionData={productionData} />;
}
