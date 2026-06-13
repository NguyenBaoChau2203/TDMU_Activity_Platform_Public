import { OrganizationTaxonomyPage } from "@/components/admin/organization-taxonomy-page";
import { loadAdminOrganizationProductionData } from "@/lib/server/admin-taxonomy-loader";

export default async function Page() {
  const productionData = await loadAdminOrganizationProductionData();

  return <OrganizationTaxonomyPage mode="organizations" productionData={productionData} />;
}
