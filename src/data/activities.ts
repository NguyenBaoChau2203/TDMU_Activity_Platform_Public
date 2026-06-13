import type {
  Activity,
  ActivityCategory,
  ActivityTag,
  Faculty,
  Organization,
} from "@/lib/types";

export const faculties: Faculty[] = [];

export const organizations: Organization[] = [];

export const categories: ActivityCategory[] = [
  { id: "cat-academic", slug: "cuoc-thi-hoc-thuat", name: "Cuộc thi & Học thuật" },
  { id: "cat-workshop", slug: "hoi-thao-toa-dam", name: "Hội thảo & Tọa đàm" },
  { id: "cat-community", slug: "khoi-dong", name: "Khối đông" },
  { id: "cat-mini-game", slug: "mini-game", name: "Mini game" },
  { id: "cat-sports", slug: "the-thao-van-nghe", name: "Thể thao & Văn nghệ" },
  { id: "cat-volunteer", slug: "tinh-nguyen", name: "Tình nguyện" },
];

export const tags: ActivityTag[] = [
  { id: "tag-registration", slug: "dang-ky", name: "Có đăng ký" },
  { id: "tag-workshop", slug: "workshop", name: "Workshop" },
  { id: "tag-community", slug: "khoi-dong", name: "Khối đông" },
  { id: "tag-deadline-soon", slug: "sap-het-han", name: "Sắp hết hạn" },
];

// No hardcoded activity records are shown on the website. Manual testing should
// create real activities through Supabase-backed admin CRUD; automated tests use
// fixtures under tests/ instead of leaking sample events into the product.
export const activities: Activity[] = [];

export function getOrganizationById(id: string, source: Organization[] = organizations) {
  return source.find((organization) => organization.id === id);
}

export function getFacultyById(id?: string, source: Faculty[] = faculties) {
  if (!id) {
    return undefined;
  }

  return source.find((faculty) => faculty.id === id);
}

export function getCategoryById(id: string, source: ActivityCategory[] = categories) {
  return source.find((category) => category.id === id);
}

export function getTagsByIds(ids: string[]) {
  return ids
    .map((id) => tags.find((tag) => tag.id === id))
    .filter((tag): tag is ActivityTag => Boolean(tag));
}

export function getActivityBySlug(slug: string) {
  return activities.find((activity) => activity.slug === slug && activity.status === "published");
}
