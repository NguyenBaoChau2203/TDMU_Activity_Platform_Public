import type { ActivityCategory } from "@/lib/types";

// UI-only visual identity for activity categories. It derives from id/slug/name
// so Supabase-created categories with UUID ids still get meaningful icons.
export type CategoryAccent = "blue" | "green" | "violet" | "amber" | "cyan" | "coral";

type CategoryStyle = {
  iconName: string;
  accent: CategoryAccent;
};

type CategorySignal = string | Pick<ActivityCategory, "id" | "slug" | "name"> | undefined;

function classify(
  input: CategorySignal,
):
  | "academic"
  | "study"
  | "volunteer"
  | "volunteerTeam"
  | "sport"
  | "artsSport"
  | "contest"
  | "collaborator"
  | "kickoff"
  | "miniGame"
  | "default" {
  const signal = categorySignal(input);

  if (signal.includes("cong-tac-vien") || signal.includes("ctv") || signal.includes("collaborator")) {
    return "collaborator";
  }

  if (signal.includes("mini-game") || signal.includes("minigame") || signal.includes("game")) {
    return "miniGame";
  }

  if (signal.includes("tinh-nguyen-vien") || signal.includes("volunteer-team")) {
    return "volunteerTeam";
  }

  if (signal.includes("khoi-dong") || signal.includes("cong-dong") || signal.includes("community")) {
    return "kickoff";
  }

  if (
    signal.includes("hoi-thao") ||
    signal.includes("toa-dam") ||
    signal.includes("workshop") ||
    signal.includes("sem") ||
    signal.includes("cat-1")
  ) {
    return "academic";
  }

  if (signal.includes("tinh-nguyen") || signal.includes("volunteer") || signal.includes("cat-2")) {
    return "volunteer";
  }

  if (signal.includes("the-thao-van-nghe") || signal.includes("van-nghe")) {
    return "artsSport";
  }

  if (
    signal.includes("the-thao") ||
    signal.includes("sport") ||
    signal.includes("cat-3")
  ) {
    return "sport";
  }

  if (signal.includes("hoc-thuat") && !signal.includes("cuoc-thi") && !signal.includes("cat-4")) {
    return "study";
  }

  if (
    signal.includes("cuoc-thi") ||
    signal.includes("hoc-thuat") ||
    signal.includes("academic") ||
    signal.includes("cat-4")
  ) {
    return "contest";
  }

  return "default";
}

export function getCategoryStyle(category: CategorySignal): CategoryStyle {
  switch (classify(category)) {
    case "academic":
      return { iconName: "record_voice_over", accent: "blue" };
    case "study":
      return { iconName: "school", accent: "cyan" };
    case "volunteer":
      return { iconName: "volunteer_activism", accent: "green" };
    case "volunteerTeam":
      return { iconName: "diversity_3", accent: "violet" };
    case "sport":
      return { iconName: "sports_soccer", accent: "violet" };
    case "artsSport":
      return { iconName: "music_note", accent: "coral" };
    case "contest":
      return { iconName: "emoji_events", accent: "amber" };
    case "collaborator":
      return { iconName: "group", accent: "coral" };
    case "kickoff":
      return { iconName: "groups", accent: "cyan" };
    case "miniGame":
      return { iconName: "sports_esports", accent: "amber" };
    default:
      return { iconName: "event", accent: "blue" };
  }
}

export function categoryCoverClass(accent: CategoryAccent): string {
  const map: Record<CategoryAccent, string> = {
    blue: "from-[#dbe9ff] to-[#c2d9ff] text-primary",
    green: "from-[#d8f3e4] to-[#b9e9cf] text-success",
    violet: "from-[#e9e2fb] to-[#d8ccf6] text-violet",
    amber: "from-[#fdeccb] to-[#fbdfa6] text-warning",
    cyan: "from-[#d8f3ff] to-[#b6e8ff] text-[#00658d]",
    coral: "from-[#fde6e1] to-[#f8c9bf] text-coral",
  };
  return map[accent];
}

export function categoryChipClass(accent: CategoryAccent): string {
  const map: Record<CategoryAccent, string> = {
    blue: "bg-surface-container text-primary-strong",
    green: "bg-success-surface text-success",
    violet: "bg-violet-surface text-violet",
    amber: "bg-warning-surface text-warning",
    cyan: "bg-[#d8f3ff] text-[#00658d]",
    coral: "bg-coral-surface text-coral",
  };
  return map[accent];
}

export function getCategoryIconName(id: string): string {
  return getCategoryStyle(id).iconName;
}

function categorySignal(input: CategorySignal) {
  if (!input) return "";
  const raw = typeof input === "string" ? input : `${input.id} ${input.slug} ${input.name}`;

  return raw
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .replace(/Ä‘/g, "d")
    .replace(/Ä/g, "D")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-");
}
