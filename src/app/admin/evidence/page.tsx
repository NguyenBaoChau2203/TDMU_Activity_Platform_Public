import { EvidenceReviewPage } from "@/components/admin/evidence-review-page";
import { loadEvidenceReviewProductionData } from "@/lib/server/evidence-review-loader";
import type { EvidenceReviewStatus } from "@/lib/types";

type PageProps = {
  searchParams?: Promise<{
    status?: string;
    q?: string;
  }>;
};

export default async function Page({ searchParams }: PageProps) {
  const params = await searchParams;
  const status = params?.status;
  const productionData = await loadEvidenceReviewProductionData({
    status:
      status === "pending" || status === "accepted" || status === "rejected"
        ? (status as EvidenceReviewStatus)
        : "all",
    query: params?.q,
  });

  return <EvidenceReviewPage productionData={productionData} />;
}
