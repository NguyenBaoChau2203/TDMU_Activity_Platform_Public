"use server";

import { revalidatePath } from "next/cache";
import { getAdminActivityActor } from "@/lib/server/admin-activity-auth";
import {
  createActivityCategory,
  createOrganization,
  type ActivityCategoryInput,
  TaxonomyRepositoryError,
  updateActivityCategory,
  updateOrganization,
  validateActivityCategoryInput,
  validateOrganizationInput,
  type OrganizationInput,
} from "@/lib/server/taxonomy-repository";
import { createSupabaseSessionServerClient } from "@/lib/supabase/server";
import type { ActivityCategory, Organization } from "@/lib/types";

export type OrganizationActionResult =
  | {
      ok: true;
      organization: Organization;
      message: string;
    }
  | {
      ok: false;
      message: string;
      errors?: string[];
    };

export type ActivityCategoryActionResult =
  | {
      ok: true;
      category: ActivityCategory;
      message: string;
    }
  | {
      ok: false;
      message: string;
      errors?: string[];
    };

export async function createActivityCategoryAction(
  input: ActivityCategoryInput,
): Promise<ActivityCategoryActionResult> {
  const validation = validateActivityCategoryInput(input);

  if (validation.length > 0) {
    return {
      ok: false,
      message: "Cần kiểm tra lại thông tin chủ đề.",
      errors: validation,
    };
  }

  const guarded = await getGuardedAdminClient();

  if (!guarded.ok) {
    return guarded;
  }

  try {
    const category = await createActivityCategory(guarded.client, input);
    revalidateTaxonomyPaths();

    return {
      ok: true,
      category,
      message: "Đã tạo chủ đề hoạt động.",
    };
  } catch (error) {
    return categoryActionError(error, "Không thể tạo chủ đề hoạt động.");
  }
}

export async function updateActivityCategoryAction(
  id: string,
  input: ActivityCategoryInput,
): Promise<ActivityCategoryActionResult> {
  const validation = validateActivityCategoryInput(input);

  if (validation.length > 0) {
    return {
      ok: false,
      message: "Cần kiểm tra lại thông tin chủ đề.",
      errors: validation,
    };
  }

  const guarded = await getGuardedAdminClient();

  if (!guarded.ok) {
    return guarded;
  }

  try {
    const category = await updateActivityCategory(guarded.client, id, input);
    revalidateTaxonomyPaths();

    return {
      ok: true,
      category,
      message: "Đã cập nhật chủ đề hoạt động.",
    };
  } catch (error) {
    return categoryActionError(error, "Không thể cập nhật chủ đề hoạt động.");
  }
}

export async function createOrganizationAction(
  input: OrganizationInput,
): Promise<OrganizationActionResult> {
  const validation = validateOrganizationInput(input);

  if (validation.length > 0) {
    return {
      ok: false,
      message: "Cần kiểm tra lại thông tin đơn vị.",
      errors: validation,
    };
  }

  const guarded = await getGuardedAdminClient();

  if (!guarded.ok) {
    return guarded;
  }

  try {
    const organization = await createOrganization(guarded.client, input);
    revalidateTaxonomyPaths();

    return {
      ok: true,
      organization,
      message: "Đã tạo đơn vị tổ chức.",
    };
  } catch (error) {
    return actionError(error, "Không thể tạo đơn vị tổ chức.");
  }
}

export async function updateOrganizationAction(
  id: string,
  input: OrganizationInput,
): Promise<OrganizationActionResult> {
  const validation = validateOrganizationInput(input);

  if (validation.length > 0) {
    return {
      ok: false,
      message: "Cần kiểm tra lại thông tin đơn vị.",
      errors: validation,
    };
  }

  const guarded = await getGuardedAdminClient();

  if (!guarded.ok) {
    return guarded;
  }

  try {
    const organization = await updateOrganization(guarded.client, id, input);
    revalidateTaxonomyPaths();

    return {
      ok: true,
      organization,
      message: "Đã cập nhật đơn vị tổ chức.",
    };
  } catch (error) {
    return actionError(error, "Không thể cập nhật đơn vị tổ chức.");
  }
}

async function getGuardedAdminClient() {
  const client = await createSupabaseSessionServerClient();

  if (!client) {
    return {
      ok: false as const,
      message: "Supabase chưa được cấu hình nên chưa thể chỉnh sửa danh mục bộ lọc.",
    };
  }

  const auth = await getAdminActivityActor(client);

  if (!auth.ok) {
    return {
      ok: false as const,
      message: auth.message,
    };
  }

  if (auth.actor.role !== "admin") {
    return {
      ok: false as const,
      message: "Chỉ tài khoản admin hệ thống được chỉnh sửa danh mục bộ lọc.",
    };
  }

  return {
    ok: true as const,
    client,
  };
}

function actionError(error: unknown, fallback: string): OrganizationActionResult {
  if (error instanceof TaxonomyRepositoryError) {
    if (isDuplicateSlugError(error.causeMessage)) {
      return {
        ok: false,
        message: "Slug này đã tồn tại. Hãy đổi sang một mã khác, ví dụ thêm hậu tố ngắn của đơn vị.",
      };
    }

    return {
      ok: false,
      message: error.message,
    };
  }

  return {
    ok: false,
    message: fallback,
  };
}

function categoryActionError(error: unknown, fallback: string): ActivityCategoryActionResult {
  if (error instanceof TaxonomyRepositoryError) {
    if (isDuplicateSlugError(error.causeMessage)) {
      return {
        ok: false,
        message: "Slug này đã tồn tại. Hãy đổi sang một mã chủ đề khác.",
      };
    }

    return {
      ok: false,
      message: error.message,
    };
  }

  return {
    ok: false,
    message: fallback,
  };
}

function isDuplicateSlugError(message?: string) {
  if (!message) return false;
  const normalized = message.toLowerCase();

  return normalized.includes("duplicate key") &&
    (normalized.includes("slug") || normalized.includes("organizations_slug") || normalized.includes("activity_categories_slug"));
}

function revalidateTaxonomyPaths() {
  revalidatePath("/");
  revalidatePath("/admin");
  revalidatePath("/admin/categories");
  revalidatePath("/admin/activities/new");
  revalidatePath("/admin/organizations");
}
