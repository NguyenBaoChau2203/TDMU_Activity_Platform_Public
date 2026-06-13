import type { SupabaseClient } from "@supabase/supabase-js";
import { ORGANIZATION_TYPES, normalizeSlug } from "@/lib/taxonomy";
import type { OfficialFanpage, OrganizationType } from "@/lib/types";

export type OfficialFanpageInput = {
  name: string;
  slug: string;
  type: OrganizationType;
  organizationId?: string;
  fanpageUrl: string;
  avatarUrl?: string;
  isActive: boolean;
};

type OfficialFanpageRow = {
  id: string;
  slug: string;
  name: string;
  type: OrganizationType;
  organization_id: string | null;
  fanpage_url: string;
  avatar_url: string | null;
  is_active: boolean;
};

export class FanpageRepositoryError extends Error {
  constructor(
    message: string,
    readonly causeMessage?: string,
  ) {
    super(message);
    this.name = "FanpageRepositoryError";
  }
}

export async function listOfficialFanpages(
  client: SupabaseClient,
  { activeOnly }: { activeOnly: boolean },
) {
  let query = client
    .from("official_fanpages")
    .select("id,slug,name,type,organization_id,fanpage_url,avatar_url,is_active")
    .order("name", { ascending: true });

  if (activeOnly) {
    query = query.eq("is_active", true);
  }

  const { data, error } = await query;

  if (error) {
    throw new FanpageRepositoryError("Không thể đọc danh sách fanpage chính thức.", error.message);
  }

  return ((data ?? []) as unknown as OfficialFanpageRow[]).map(fanpageFromRow);
}

export async function createOfficialFanpage(client: SupabaseClient, input: OfficialFanpageInput) {
  const { data, error } = await client
    .from("official_fanpages")
    .insert(toRowInput(input))
    .select("id,slug,name,type,organization_id,fanpage_url,avatar_url,is_active")
    .single();

  if (error) {
    throw new FanpageRepositoryError("Không thể tạo fanpage chính thức.", error.message);
  }

  return fanpageFromRow(data as unknown as OfficialFanpageRow);
}

export async function updateOfficialFanpage(
  client: SupabaseClient,
  id: string,
  input: OfficialFanpageInput,
) {
  const { data, error } = await client
    .from("official_fanpages")
    .update(toRowInput(input))
    .eq("id", id)
    .select("id,slug,name,type,organization_id,fanpage_url,avatar_url,is_active")
    .single();

  if (error) {
    throw new FanpageRepositoryError("Không thể cập nhật fanpage chính thức.", error.message);
  }

  return fanpageFromRow(data as unknown as OfficialFanpageRow);
}

export function validateOfficialFanpageInput(input: OfficialFanpageInput) {
  const errors: string[] = [];

  if (!input.name.trim()) {
    errors.push("Tên fanpage là bắt buộc.");
  }

  if (!normalizeSlug(input.slug)) {
    errors.push("Slug fanpage là bắt buộc.");
  }

  if (!ORGANIZATION_TYPES.some((option) => option.value === input.type)) {
    errors.push("Loại fanpage không hợp lệ.");
  }

  if (!isHttpUrl(input.fanpageUrl)) {
    errors.push("Link fanpage phải là URL http/https hợp lệ.");
  }

  if (input.avatarUrl && !isAvatarReference(input.avatarUrl)) {
    errors.push("Avatar fanpage phải là URL http/https hoặc đường dẫn bắt đầu bằng /.");
  }

  return errors;
}

function toRowInput(input: OfficialFanpageInput) {
  return {
    name: input.name.trim(),
    slug: normalizeSlug(input.slug),
    type: input.type,
    organization_id: input.organizationId?.trim() ? input.organizationId : null,
    fanpage_url: input.fanpageUrl.trim(),
    avatar_url: nullableUrl(input.avatarUrl),
    is_active: input.isActive,
  };
}

function fanpageFromRow(row: OfficialFanpageRow): OfficialFanpage {
  return {
    id: row.id,
    slug: row.slug,
    name: row.name,
    type: row.type,
    organizationId: row.organization_id ?? undefined,
    fanpageUrl: row.fanpage_url,
    avatarUrl: row.avatar_url ?? undefined,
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
