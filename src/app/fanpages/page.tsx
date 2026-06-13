import type { Metadata } from "next";
import { FanpageDirectory } from "@/components/fanpage/fanpage-directory";
import { isDemoModeAllowed } from "@/lib/demo-mode";
import { loadPublicOfficialFanpages } from "@/lib/server/fanpage-loader";

export const metadata: Metadata = {
  title: "Fanpage TDMU | TDMU Activity Platform",
  description: "Danh sách fanpage khoa, viện, câu lạc bộ, Đoàn và Liên chi hội trong hệ sinh viên TDMU.",
};

export default async function FanpagesPage() {
  const result = await loadPublicOfficialFanpages();

  return (
    <FanpageDirectory
      demoFallbackEnabled={isDemoModeAllowed() && result.fanpages.length === 0}
      initialFanpages={result.fanpages}
    />
  );
}
