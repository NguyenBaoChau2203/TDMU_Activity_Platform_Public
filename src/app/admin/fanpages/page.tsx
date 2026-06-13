import { FanpageManagementPage } from "@/components/admin/fanpage-management-page";
import { loadAdminFanpageProductionData } from "@/lib/server/admin-fanpage-loader";

export default async function Page() {
  const productionData = await loadAdminFanpageProductionData();

  return <FanpageManagementPage productionData={productionData} />;
}
