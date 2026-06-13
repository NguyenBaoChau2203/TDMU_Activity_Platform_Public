import { AdminDashboard } from "@/components/admin/admin-dashboard";
import { loadAdminDashboardProductionData } from "@/lib/server/admin-activity-loader";

export default async function Page() {
  const productionData = await loadAdminDashboardProductionData();

  return <AdminDashboard productionData={productionData} />;
}
