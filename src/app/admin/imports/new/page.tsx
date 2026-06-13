import { AssistedImportPage } from "@/components/admin/assisted-import-page";
import { loadAdminActivityFormProductionData } from "@/lib/server/admin-activity-loader";

export default async function Page() {
  const productionData = await loadAdminActivityFormProductionData();

  return <AssistedImportPage productionData={productionData} />;
}
