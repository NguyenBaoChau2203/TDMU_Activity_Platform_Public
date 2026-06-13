import type { Activity } from "./types";

export function sortActivitiesBySourceDate(activities: Activity[]): Activity[] {
  return [...activities].sort((a, b) => {
    // 1. sourcePublishedAt desc nulls last
    if (a.sourcePublishedAt && b.sourcePublishedAt) {
      const diff = new Date(b.sourcePublishedAt).getTime() - new Date(a.sourcePublishedAt).getTime();
      if (diff !== 0) return diff;
    } else if (a.sourcePublishedAt) {
      return -1;
    } else if (b.sourcePublishedAt) {
      return 1;
    }

    // 2. createdAt desc
    if (a.createdAt && b.createdAt) {
      const diff = new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
      if (diff !== 0) return diff;
    } else if (a.createdAt) {
      return -1;
    } else if (b.createdAt) {
      return 1;
    }

    // 3. startTime desc (fallback for local/demo)
    return new Date(b.startTime).getTime() - new Date(a.startTime).getTime();
  });
}
