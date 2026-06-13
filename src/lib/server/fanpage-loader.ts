import { unstable_noStore as noStore } from "next/cache";
import {
  listOfficialFanpages,
} from "@/lib/server/fanpage-repository";
import { createSupabaseAnonServerClient } from "@/lib/supabase/server";
import type { OfficialFanpage } from "@/lib/types";

export type PublicFanpageLoadResult =
  | {
      ok: true;
      configured: true;
      fanpages: OfficialFanpage[];
    }
  | {
      ok: false;
      configured: boolean;
      fanpages: OfficialFanpage[];
      message: string;
    };

export async function loadPublicOfficialFanpages(): Promise<PublicFanpageLoadResult> {
  noStore();

  const client = createSupabaseAnonServerClient();

  if (!client) {
    return unavailable(false, "Supabase fanpage directory chưa được cấu hình.");
  }

  try {
    return {
      ok: true,
      configured: true,
      fanpages: await listOfficialFanpages(client, { activeOnly: true }),
    };
  } catch (error) {
    return unavailable(
      true,
      error instanceof Error ? error.message : "Không thể đọc danh sách fanpage chính thức.",
    );
  }
}

function unavailable(configured: boolean, message: string): PublicFanpageLoadResult {
  return {
    ok: false,
    configured,
    fanpages: [],
    message,
  };
}
