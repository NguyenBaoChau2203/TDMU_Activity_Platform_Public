import { ActivityFormPage } from "@/components/admin/activity-form";
import { loadAdminActivityFormProductionData } from "@/lib/server/admin-activity-loader";

export default async function Page() {
  const productionData = await loadAdminActivityFormProductionData();

  return <ActivityFormPage productionData={productionData} />;
}
