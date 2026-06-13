import type { SupabaseClient } from "@supabase/supabase-js";
import type {
  ActivityCategory,
  Faculty,
  Organization,
} from "@/lib/types";
import { ORGANIZATION_TYPES, normalizeSlug } from "@/lib/taxonomy";
import type { OrganizationType } from "@/lib/types";

export type TaxonomyData = {
  categories: ActivityCategory[];
  faculties: Faculty[];
  organizations: Organization[];
};

export type OrganizationInput = {
  name: string;
  slug: string;
  type: OrganizationType;
  fanpageUrl?: string;
  avatarUrl?: string;
  isActive: boolean;
};

export type ActivityCategoryInput = {
  name: string;
  slug: string;
  isActive: boolean;
};

type OrganizationRow = {
  id: string;
  slug: string;
  name: string;
  type: OrganizationType;
  faculty_id: string | null;
  fanpage_url?: string | null;
  avatar_url?: string | null;
  is_active: boolean;
};

type CategoryRow = {
  id: string;
  slug: string;
  name: string;
  is_active: boolean;
};

type FacultyRow = {
  id: string;
  slug: string;
  name: string;
  is_active: boolean;
};

export class TaxonomyRepositoryError extends Error {
  constructor(
    message: string,
    readonly causeMessage?: string,
  ) {
    super(message);
    this.name = "TaxonomyRepositoryError";
  }
}

export async function loadPublicTaxonomy(client: SupabaseClient): Promise<TaxonomyData> {
  const [organizations, categories, faculties] = await Promise.all([
    listOrganizations(client, { activeOnly: true }),
    listActivityCategories(client, { activeOnly: true }),
    listFaculties(client, { activeOnly: true }),
  ]);

  return { categories, faculties, organizations };
}

export async function loadAdminTaxonomy(client: SupabaseClient): Promise<TaxonomyData> {
  const [organizations, categories, faculties] = await Promise.all([
    listOrganizations(client, { activeOnly: false }),
    listActivityCategories(client, { activeOnly: false }),
    listFaculties(client, { activeOnly: false }),
  ]);

  return { categories, faculties, organizations };
}

export async function listOrganizations(
  client: SupabaseClient,
  { activeOnly }: { activeOnly: boolean },
) {
  let query = client
    .from("organizations")
    .select("id,slug,name,type,faculty_id,is_active")
    .order("name", { ascending: true });

  if (activeOnly) {
    query = query.eq("is_active", true);
  }

  const { data, error } = await query;

  if (error) {
    throw new TaxonomyRepositoryError("Không thể đọc danh mục đơn vị tổ chức.", error.message);
  }

  const baseRows = (data ?? []) as unknown as OrganizationRow[];
  const rows = await enrichOrganizationsWithFanpageFields(client, baseRows);

  return rows.map(organizationFromRow);
}

export async function listActivityCategories(
  client: SupabaseClient,
  { activeOnly }: { activeOnly: boolean },
) {
  let query = client
    .from("activity_categories")
    .select("id,slug,name,is_active")
    .order("name", { ascending: true });

  if (activeOnly) {
    query = query.eq("is_active", true);
  }

  const { data, error } = await query;

  if (error) {
    throw new TaxonomyRepositoryError("Không thể đọc danh mục chủ đề.", error.message);
  }

  return ((data ?? []) as unknown as CategoryRow[]).map(categoryFromRow);
}

export async function listFaculties(
  client: SupabaseClient,
  { activeOnly }: { activeOnly: boolean },
) {
  let query = client
    .from("faculties")
    .select("id,slug,name,is_active")
    .order("name", { ascending: true });

  if (activeOnly) {
    query = query.eq("is_active", true);
  }

  const { data, error } = await query;

  if (error) {
    throw new TaxonomyRepositoryError("Không thể đọc danh mục khoa/viện.", error.message);
  }

  return ((data ?? []) as unknown as FacultyRow[]).map(facultyFromRow);
}

export async function createOrganization(client: SupabaseClient, input: OrganizationInput) {
  const { data, error } = await client
    .from("organizations")
    .insert({
      name: input.name.trim(),
      slug: normalizeSlug(input.slug),
      type: input.type,
      fanpage_url: nullableUrl(input.fanpageUrl),
      avatar_url: nullableUrl(input.avatarUrl),
      is_active: input.isActive,
    })
    .select("id,slug,name,type,faculty_id,fanpage_url,avatar_url,is_active")
    .single();

  if (error) {
    throw new TaxonomyRepositoryError("Không thể tạo đơn vị tổ chức.", error.message);
  }

  return organizationFromRow(data as unknown as OrganizationRow);
}

export async function updateOrganization(
  client: SupabaseClient,
  id: string,
  input: OrganizationInput,
) {
  const { data, error } = await client
    .from("organizations")
    .update({
      name: input.name.trim(),
      slug: normalizeSlug(input.slug),
      type: input.type,
      fanpage_url: nullableUrl(input.fanpageUrl),
      avatar_url: nullableUrl(input.avatarUrl),
      is_active: input.isActive,
    })
    .eq("id", id)
    .select("id,slug,name,type,faculty_id,fanpage_url,avatar_url,is_active")
    .single();

  if (error) {
    throw new TaxonomyRepositoryError("Không thể cập nhật đơn vị tổ chức.", error.message);
  }

  return organizationFromRow(data as unknown as OrganizationRow);
}

export async function createActivityCategory(
  client: SupabaseClient,
  input: ActivityCategoryInput,
) {
  const { data, error } = await client
    .from("activity_categories")
    .insert({
      name: input.name.trim(),
      slug: normalizeSlug(input.slug),
      is_active: input.isActive,
    })
    .select("id,slug,name,is_active")
    .single();

  if (error) {
    throw new TaxonomyRepositoryError("Không thể tạo chủ đề hoạt động.", error.message);
  }

  return categoryFromRow(data as unknown as CategoryRow);
}

export async function updateActivityCategory(
  client: SupabaseClient,
  id: string,
  input: ActivityCategoryInput,
) {
  const { data, error } = await client
    .from("activity_categories")
    .update({
      name: input.name.trim(),
      slug: normalizeSlug(input.slug),
      is_active: input.isActive,
    })
    .eq("id", id)
    .select("id,slug,name,is_active")
    .single();

  if (error) {
    throw new TaxonomyRepositoryError("Không thể cập nhật chủ đề hoạt động.", error.message);
  }

  return categoryFromRow(data as unknown as CategoryRow);
}

export function validateOrganizationInput(input: OrganizationInput) {
  const errors: string[] = [];

  if (!input.name.trim()) {
    errors.push("Tên đơn vị là bắt buộc.");
  }

  if (!normalizeSlug(input.slug)) {
    errors.push("Slug đơn vị là bắt buộc.");
  }

  if (!ORGANIZATION_TYPES.some((option) => option.value === input.type)) {
    errors.push("Loại đơn vị không hợp lệ.");
  }

  if (input.fanpageUrl && !isHttpUrl(input.fanpageUrl)) {
    errors.push("Link fanpage phai la URL http/https hop le.");
  }

  if (input.avatarUrl && !isAvatarReference(input.avatarUrl)) {
    errors.push("Avatar fanpage phai la URL http/https hoac duong dan bat dau bang /.");
  }

  return errors;
}

export function validateActivityCategoryInput(input: ActivityCategoryInput) {
  const errors: string[] = [];

  if (!input.name.trim()) {
    errors.push("Tên chủ đề là bắt buộc.");
  }

  if (!normalizeSlug(input.slug)) {
    errors.push("Slug chủ đề là bắt buộc.");
  }

  return errors;
}

function organizationFromRow(row: OrganizationRow): Organization {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    type: row.type,
    facultyId: row.faculty_id ?? undefined,
    fanpageUrl: row.fanpage_url ?? undefined,
    avatarUrl: row.avatar_url ?? undefined,
    isActive: row.is_active,
  };
}

async function enrichOrganizationsWithFanpageFields(
  client: SupabaseClient,
  rows: OrganizationRow[],
): Promise<OrganizationRow[]> {
  if (rows.length === 0) {
    return rows;
  }

  const ids = rows.map((row) => row.id);
  const { data, error } = await client
    .from("organizations")
    .select("id,fanpage_url,avatar_url")
    .in("id", ids);

  if (error) {
    if (isMissingFanpageColumnError(error.message)) {
      return rows;
    }

    throw new TaxonomyRepositoryError("KhÃ´ng thá»ƒ Ä‘á»c thÃ´ng tin fanpage Ä‘Æ¡n vá»‹.", error.message);
  }

  const fanpageById = new Map(
    ((data ?? []) as Array<{ id: string; fanpage_url: string | null; avatar_url: string | null }>).map((row) => [
      row.id,
      row,
    ]),
  );

  return rows.map((row) => {
    const fanpage = fanpageById.get(row.id);

    return fanpage
      ? {
          ...row,
          fanpage_url: fanpage.fanpage_url,
          avatar_url: fanpage.avatar_url,
        }
      : row;
  });
}

function categoryFromRow(row: CategoryRow): ActivityCategory {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    isActive: row.is_active,
  };
}

function facultyFromRow(row: FacultyRow): Faculty {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    isActive: row.is_active,
  };
}

function nullableUrl(value?: string) {
  const trimmed = value?.trim();
  return trimmed ? trimmed : null;
}

function isHttpUrl(value: string) {
  try {
    const url = new URL(value);
    return url.protocol === "http:" || url.protocol === "https:";
  } catch {
    return false;
  }
}

function isAvatarReference(value: string) {
  return value.startsWith("/") || isHttpUrl(value);
}

function isMissingFanpageColumnError(message?: string) {
  if (!message) return false;
  const normalized = message.toLowerCase();

  return (
    (normalized.includes("fanpage_url") || normalized.includes("avatar_url")) &&
    (
      normalized.includes("column") ||
      normalized.includes("schema cache") ||
      normalized.includes("could not find") ||
      normalized.includes("does not exist")
    )
  );
}
