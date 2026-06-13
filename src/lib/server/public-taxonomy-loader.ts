import { unstable_noStore as noStore } from "next/cache";
import { categories, faculties, organizations } from "@/data/activities";
import { isDemoModeAllowed } from "@/lib/demo-mode";
import {
  loadPublicTaxonomy,
  type TaxonomyData,
} from "@/lib/server/taxonomy-repository";
import { createSupabaseAnonServerClient } from "@/lib/supabase/server";

export type PublicTaxonomyLoadResult =
  | {
      ok: true;
      configured: true;
      taxonomy: TaxonomyData;
    }
  | {
      ok: false;
      configured: boolean;
      taxonomy: TaxonomyData;
      message: string;
    };

const EMPTY_TAXONOMY: TaxonomyData = {
  categories: [],
  faculties: [],
  organizations: [],
};

export async function loadPublicTaxonomyFromSupabase(): Promise<PublicTaxonomyLoadResult> {
  noStore();

  const client = createSupabaseAnonServerClient();

  if (!client) {
    return unavailable(false, "Supabase taxonomy chưa được cấu hình.");
  }

  try {
    return {
      ok: true,
      configured: true,
      taxonomy: await loadPublicTaxonomy(client),
    };
  } catch (error) {
    return unavailable(
      true,
      error instanceof Error ? error.message : "Không thể đọc taxonomy public.",
    );
  }
}

function unavailable(configured: boolean, message: string): PublicTaxonomyLoadResult {
  return {
    ok: false,
    configured,
    taxonomy: isDemoModeAllowed()
      ? { categories, faculties, organizations }
      : EMPTY_TAXONOMY,
    message,
  };
}
