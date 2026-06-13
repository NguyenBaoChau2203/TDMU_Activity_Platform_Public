import type { OrganizationType } from "@/lib/types";

export const ORGANIZATION_TYPES: { value: OrganizationType; label: string }[] = [
  { value: "faculty", label: "Khoa" },
  { value: "institute", label: "Viện" },
  { value: "club", label: "Câu lạc bộ" },
  { value: "youth_union", label: "Đoàn" },
  { value: "association", label: "Hội / Liên chi hội" },
  { value: "other", label: "Khác" },
];

export function getOrganizationTypeLabel(type: OrganizationType) {
  return ORGANIZATION_TYPES.find((option) => option.value === type)?.label ?? "Khác";
}

export function buildSlugFromName(name: string) {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)+/g, "");
}

export function normalizeSlugInput(input: string) {
  return input
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .replace(/[^a-z0-9-]+/g, "-")
    .replace(/^-+/g, "");
}

export function normalizeSlug(slug: string) {
  return buildSlugFromName(slug);
}
