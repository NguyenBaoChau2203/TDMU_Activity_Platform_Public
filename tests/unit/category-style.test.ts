import { describe, expect, it } from "vitest";
import { getCategoryStyle } from "@/lib/category-style";

describe("category visual style", () => {
  it("uses slug/name, not only ids, for Supabase-created categories", () => {
    const collaborator = getCategoryStyle({
      id: "6b5681b7-9de5-4f5b-a7f7-ff1dd6179e88",
      slug: "cong-tac-vien",
      name: "Cộng tác viên",
    });
    const kickoff = getCategoryStyle({
      id: "8b5681b7-9de5-4f5b-a7f7-ff1dd6179e88",
      slug: "khoi-dong",
      name: "Khối đông",
    });
    const volunteerTeam = getCategoryStyle({
      id: "9b5681b7-9de5-4f5b-a7f7-ff1dd6179e88",
      slug: "tinh-nguyen-vien",
      name: "Tình nguyện viên",
    });
    const miniGame = getCategoryStyle({
      id: "ab5681b7-9de5-4f5b-a7f7-ff1dd6179e88",
      slug: "mini-game",
      name: "Mini game",
    });

    expect(collaborator).toEqual({ iconName: "group", accent: "coral" });
    expect(kickoff).toEqual({ iconName: "groups", accent: "cyan" });
    expect(volunteerTeam).toEqual({ iconName: "diversity_3", accent: "violet" });
    expect(miniGame).toEqual({ iconName: "sports_esports", accent: "amber" });
    expect(new Set([collaborator.iconName, kickoff.iconName, volunteerTeam.iconName, miniGame.iconName]).size).toBe(4);
  });
});
