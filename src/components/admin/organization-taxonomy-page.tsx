"use client";

import { useState, useTransition } from "react";
import type { Route } from "next";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  createActivityCategoryAction,
  createOrganizationAction,
  updateActivityCategoryAction,
  updateOrganizationAction,
} from "@/app/admin/organizations/actions";
import { AdminGuard } from "@/components/admin/admin-guard";
import { AppShell } from "@/components/layout/app-shell";
import { useAppData } from "@/components/providers/app-data-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Input } from "@/components/ui/input";
import type { AdminOrganizationProductionData } from "@/lib/server/admin-taxonomy-loader";
import { buildSlugFromName, getOrganizationTypeLabel, normalizeSlugInput, ORGANIZATION_TYPES } from "@/lib/taxonomy";
import type { ActivityCategory, Organization, OrganizationType } from "@/lib/types";

type CategoryDraft = {
  name: string;
  slug: string;
  isActive: boolean;
};

type OrganizationDraft = {
  name: string;
  slug: string;
  type: OrganizationType;
  fanpageUrl?: string;
  avatarUrl?: string;
  isActive: boolean;
};

const emptyCategoryDraft: CategoryDraft = {
  name: "",
  slug: "",
  isActive: true,
};

const emptyOrganizationDraft: OrganizationDraft = {
  name: "",
  slug: "",
  type: "club",
  fanpageUrl: "",
  avatarUrl: "",
  isActive: true,
};

export function OrganizationTaxonomyPage({
  mode = "all",
  productionData,
}: {
  mode?: "all" | "categories" | "organizations";
  productionData: AdminOrganizationProductionData;
}) {
  const {
    categories: demoCategories,
    organizations: demoOrganizations,
    saveDemoCategory,
    saveDemoOrganization,
  } = useAppData();
  const isProduction = productionData.status.mode === "production";
  const categories = isProduction
    ? productionData.taxonomy.categories
    : demoCategories;
  const organizations = isProduction
    ? productionData.taxonomy.organizations
    : demoOrganizations;
  const showCategories = mode !== "organizations";
  const showOrganizations = mode !== "categories";
  const headerCopy =
    mode === "categories"
      ? {
          eyebrow: "Bộ lọc hoạt động",
          title: "Quản lý bộ lọc",
          description:
            "Quản lý chủ đề đang xuất hiện trên trang khám phá. Fanpage chính thức được quản lý ở trang riêng để không lẫn với taxonomy lọc hoạt động.",
        }
      : mode === "organizations"
        ? {
            eyebrow: "Đơn vị tổ chức",
            title: "Quản lý đơn vị tổ chức",
            description:
              "Quản lý các đơn vị dùng cho bộ lọc hoạt động (tên, slug, loại, ẩn/hiện). Fanpage chính thức (link, avatar) được quản lý riêng ở /admin/fanpages.",
          }
        : {
            eyebrow: "Bộ lọc hoạt động",
            title: "Quản lý bộ lọc",
            description:
              "Quản lý chủ đề và đơn vị tổ chức đang xuất hiện trên trang khám phá. Có thể ẩn các mục ít dùng khỏi bộ lọc mà vẫn giữ dữ liệu cũ an toàn.",
          };

  return (
    <AppShell>
      <AdminGuard productionStatus={productionData.status}>
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 py-2">
          <header className="flex flex-col gap-4 border-b border-outline-variant/60 pb-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-bold uppercase tracking-wide text-primary">
                <Icon name="filter_alt" className="text-sm" />
                {headerCopy.eyebrow}
              </div>
              <h1 className="mt-2 text-headline-lg-mobile font-extrabold tracking-tight text-on-surface">
                {headerCopy.title}
              </h1>
              <p className="mt-1 max-w-3xl text-sm leading-relaxed text-on-surface-variant">
                {headerCopy.description}
              </p>
            </div>
            <Button asChild className="h-9 rounded-lg px-4" size="sm" variant="outline">
              <Link href={"/admin" as Route} className="flex items-center gap-1">
                <Icon name="arrow_back" className="text-base" />
                Về quản trị
              </Link>
            </Button>
          </header>

          <ModeNotice isProduction={isProduction} message={productionData.status.message} />

          <div className={showCategories && showOrganizations ? "grid gap-6 xl:grid-cols-2" : "grid gap-6"}>
            {showCategories ? (
            <div className="space-y-4">
              <CategoryCreatePanel
                isProduction={isProduction}
                onSaveDemo={saveDemoCategory}
              />
              <CategoryListPanel
                categories={categories}
                isProduction={isProduction}
                onSaveDemo={saveDemoCategory}
              />
            </div>
            ) : null}

            {showOrganizations ? (
            <div className="space-y-4">
              <OrganizationCreatePanel
                isProduction={isProduction}
                onSaveDemo={saveDemoOrganization}
              />
              <OrganizationListPanel
                isProduction={isProduction}
                onSaveDemo={saveDemoOrganization}
                organizations={organizations}
              />
            </div>
            ) : null}
          </div>
        </div>
      </AdminGuard>
    </AppShell>
  );
}

function CategoryCreatePanel({
  isProduction,
  onSaveDemo,
}: {
  isProduction: boolean;
  onSaveDemo: (draft: CategoryDraft) => ActivityCategory;
}) {
  const router = useRouter();
  const [draft, setDraft] = useState<CategoryDraft>(emptyCategoryDraft);
  const [message, setMessage] = useState<string | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [isPending, startTransition] = useTransition();

  function submit() {
    const validation = validateCategoryDraft(draft);

    if (validation.length > 0) {
      setErrors(validation);
      setMessage(null);
      return;
    }

    if (!isProduction) {
      onSaveDemo(draft);
      setDraft(emptyCategoryDraft);
      setErrors([]);
      setMessage("Đã tạo chủ đề demo local.");
      return;
    }

    startTransition(async () => {
      const result = await createActivityCategoryAction(draft);

      if (!result.ok) {
        setErrors(result.errors ?? [result.message]);
        setMessage(null);
        return;
      }

      setDraft(emptyCategoryDraft);
      setErrors([]);
      setMessage(result.message);
      router.refresh();
    });
  }

  return (
    <section className="rounded-2xl border border-outline-variant bg-surface-white p-4 shadow-(--shadow-soft)">
      <h2 className="mb-3 flex items-center gap-2 text-base font-bold text-on-surface">
        <Icon name="add_circle" className="text-xl text-primary" />
        Thêm chủ đề mới
      </h2>
      <CategoryFields draft={draft} onChange={setDraft} />
      <Feedback errors={errors} message={message} />
      <div className="mt-3 flex justify-end">
        <Button disabled={isPending} onClick={submit} type="button">
          <Icon name="save" className="text-base" />
          {isPending ? "Đang lưu..." : "Tạo chủ đề"}
        </Button>
      </div>
    </section>
  );
}

function CategoryListPanel({
  categories,
  isProduction,
  onSaveDemo,
}: {
  categories: ActivityCategory[];
  isProduction: boolean;
  onSaveDemo: (draft: CategoryDraft, existingId: string) => ActivityCategory;
}) {
  const activeCount = categories.filter((category) => category.isActive !== false).length;

  return (
    <section className="rounded-2xl border border-outline-variant bg-surface-white p-4 shadow-(--shadow-soft)">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-base font-bold text-on-surface">Chủ đề</h2>
        <div className="flex flex-wrap justify-end gap-2">
          <Badge variant="outline">{categories.length} chủ đề</Badge>
          <Badge variant="success">{activeCount} đang hiện</Badge>
        </div>
      </div>

      {categories.length > 0 ? (
        <div className="grid gap-3">
          {categories.map((category) => (
            <CategoryEditRow
              category={category}
              isProduction={isProduction}
              key={category.id}
              onSaveDemo={onSaveDemo}
            />
          ))}
        </div>
      ) : (
        <EmptyList
          body="Tạo ít nhất một chủ đề trước khi thêm hoạt động thật."
          title="Chưa có chủ đề"
        />
      )}
    </section>
  );
}

function CategoryEditRow({
  category,
  isProduction,
  onSaveDemo,
}: {
  category: ActivityCategory;
  isProduction: boolean;
  onSaveDemo: (draft: CategoryDraft, existingId: string) => ActivityCategory;
}) {
  const router = useRouter();
  const [draft, setDraft] = useState<CategoryDraft>(() => ({
    name: category.name,
    slug: category.slug,
    isActive: category.isActive ?? true,
  }));
  const [message, setMessage] = useState<string | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [isPending, startTransition] = useTransition();

  function submit() {
    const validation = validateCategoryDraft(draft);

    if (validation.length > 0) {
      setErrors(validation);
      setMessage(null);
      return;
    }

    if (!isProduction) {
      onSaveDemo(draft, category.id);
      setErrors([]);
      setMessage("Đã cập nhật chủ đề demo local.");
      return;
    }

    startTransition(async () => {
      const result = await updateActivityCategoryAction(category.id, draft);

      if (!result.ok) {
        setErrors(result.errors ?? [result.message]);
        setMessage(null);
        return;
      }

      setErrors([]);
      setMessage(result.message);
      router.refresh();
    });
  }

  return (
    <article className="rounded-xl border border-outline-variant bg-surface-container-low/45 p-3">
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <Badge variant={draft.isActive ? "success" : "outline"}>
          {draft.isActive ? "Đang hiện trên bộ lọc" : "Ẩn khỏi bộ lọc"}
        </Badge>
        <span className="text-xs font-semibold text-on-surface-variant">
          Chủ đề hoạt động
        </span>
      </div>
      <CategoryFields draft={draft} onChange={setDraft} />
      <Feedback errors={errors} message={message} />
      <RowActions
        isActive={draft.isActive}
        isPending={isPending}
        onSave={submit}
        onToggle={() => setDraft((current) => ({ ...current, isActive: !current.isActive }))}
      />
    </article>
  );
}

function OrganizationCreatePanel({
  isProduction,
  onSaveDemo,
}: {
  isProduction: boolean;
  onSaveDemo: (draft: OrganizationDraft) => Organization;
}) {
  const router = useRouter();
  const [draft, setDraft] = useState<OrganizationDraft>(emptyOrganizationDraft);
  const [message, setMessage] = useState<string | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [isPending, startTransition] = useTransition();

  function submit() {
    const validation = validateOrganizationDraft(draft);

    if (validation.length > 0) {
      setErrors(validation);
      setMessage(null);
      return;
    }

    if (!isProduction) {
      onSaveDemo(draft);
      setDraft(emptyOrganizationDraft);
      setErrors([]);
      setMessage("Đã tạo đơn vị demo local.");
      return;
    }

    startTransition(async () => {
      const result = await createOrganizationAction(draft);

      if (!result.ok) {
        setErrors(result.errors ?? [result.message]);
        setMessage(null);
        return;
      }

      setDraft(emptyOrganizationDraft);
      setErrors([]);
      setMessage(result.message);
      router.refresh();
    });
  }

  return (
    <section className="rounded-2xl border border-outline-variant bg-surface-white p-4 shadow-(--shadow-soft)">
      <h2 className="mb-3 flex items-center gap-2 text-base font-bold text-on-surface">
        <Icon name="add_business" className="text-xl text-primary" />
        Thêm đơn vị mới
      </h2>
      <OrganizationFields draft={draft} onChange={setDraft} />
      <Feedback errors={errors} message={message} />
      <div className="mt-3 flex justify-end">
        <Button disabled={isPending} onClick={submit} type="button">
          <Icon name="save" className="text-base" />
          {isPending ? "Đang lưu..." : "Tạo đơn vị"}
        </Button>
      </div>
    </section>
  );
}

function OrganizationListPanel({
  isProduction,
  onSaveDemo,
  organizations,
}: {
  isProduction: boolean;
  onSaveDemo: (draft: OrganizationDraft, existingId: string) => Organization;
  organizations: Organization[];
}) {
  const activeCount = organizations.filter((organization) => organization.isActive !== false).length;

  return (
    <section className="rounded-2xl border border-outline-variant bg-surface-white p-4 shadow-(--shadow-soft)">
      <div className="mb-3 flex items-center justify-between gap-3">
        <h2 className="text-base font-bold text-on-surface">Đơn vị tổ chức</h2>
        <div className="flex flex-wrap justify-end gap-2">
          <Badge variant="outline">{organizations.length} đơn vị</Badge>
          <Badge variant="success">{activeCount} đang hiện</Badge>
        </div>
      </div>

      {organizations.length > 0 ? (
        <div className="grid gap-3">
          {organizations.map((organization) => (
            <OrganizationEditRow
              isProduction={isProduction}
              key={organization.id}
              onSaveDemo={onSaveDemo}
              organization={organization}
            />
          ))}
        </div>
      ) : (
        <EmptyList
          body="Tạo ít nhất một đơn vị trước khi thêm hoạt động thật."
          title="Chưa có đơn vị tổ chức"
        />
      )}
    </section>
  );
}

function OrganizationEditRow({
  isProduction,
  onSaveDemo,
  organization,
}: {
  isProduction: boolean;
  onSaveDemo: (draft: OrganizationDraft, existingId: string) => Organization;
  organization: Organization;
}) {
  const router = useRouter();
  const [draft, setDraft] = useState<OrganizationDraft>(() => ({
    name: organization.name,
    slug: organization.slug,
    type: organization.type,
    fanpageUrl: organization.fanpageUrl ?? "",
    avatarUrl: organization.avatarUrl ?? "",
    isActive: organization.isActive ?? true,
  }));
  const [message, setMessage] = useState<string | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [isPending, startTransition] = useTransition();

  function submit() {
    const validation = validateOrganizationDraft(draft);

    if (validation.length > 0) {
      setErrors(validation);
      setMessage(null);
      return;
    }

    if (!isProduction) {
      onSaveDemo(draft, organization.id);
      setErrors([]);
      setMessage("Đã cập nhật đơn vị demo local.");
      return;
    }

    startTransition(async () => {
      const result = await updateOrganizationAction(organization.id, draft);

      if (!result.ok) {
        setErrors(result.errors ?? [result.message]);
        setMessage(null);
        return;
      }

      setErrors([]);
      setMessage(result.message);
      router.refresh();
    });
  }

  return (
    <article className="rounded-xl border border-outline-variant bg-surface-container-low/45 p-3">
      <div className="mb-2 flex flex-wrap items-center gap-2">
        <Badge variant={draft.isActive ? "success" : "outline"}>
          {draft.isActive ? "Đang hiện trên bộ lọc" : "Ẩn khỏi bộ lọc"}
        </Badge>
        <span className="text-xs font-semibold text-on-surface-variant">
          {getOrganizationTypeLabel(draft.type)}
        </span>
      </div>
      <OrganizationFields draft={draft} onChange={setDraft} />
      <Feedback errors={errors} message={message} />
      <RowActions
        isActive={draft.isActive}
        isPending={isPending}
        onSave={submit}
        onToggle={() => setDraft((current) => ({ ...current, isActive: !current.isActive }))}
      />
    </article>
  );
}

function validateCategoryDraft(draft: CategoryDraft) {
  const errors: string[] = [];

  if (!draft.name.trim()) {
    errors.push("Tên chủ đề là bắt buộc.");
  }

  if (!buildSlugFromName(draft.slug)) {
    errors.push("Slug chủ đề là bắt buộc.");
  }

  return errors;
}

function validateOrganizationDraft(draft: OrganizationDraft) {
  const errors: string[] = [];

  if (!draft.name.trim()) {
    errors.push("Tên đơn vị là bắt buộc.");
  }

  if (!buildSlugFromName(draft.slug)) {
    errors.push("Slug đơn vị là bắt buộc.");
  }

  if (!ORGANIZATION_TYPES.some((option) => option.value === draft.type)) {
    errors.push("Loại đơn vị không hợp lệ.");
  }

  return errors;
}

function CategoryFields({
  draft,
  onChange,
}: {
  draft: CategoryDraft;
  onChange: (draft: CategoryDraft) => void;
}) {
  return (
    <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_220px]">
      <label className="block space-y-1.5">
        <span className="text-xs font-bold text-on-surface">Tên chủ đề</span>
        <Input
          onChange={(event) => {
            const name = event.target.value;
            onChange({
              ...draft,
              name,
              slug: draft.slug ? draft.slug : buildSlugFromName(name),
            });
          }}
          placeholder="VD: Học thuật & Nghiên cứu"
          value={draft.name}
        />
      </label>
      <label className="block space-y-1.5">
        <span className="text-xs font-bold text-on-surface">Slug</span>
        <Input
          onChange={(event) => onChange({ ...draft, slug: normalizeSlugInput(event.target.value) })}
          placeholder="hoc-thuat-nghien-cuu"
          value={draft.slug}
        />
        <p className="text-[11px] leading-relaxed text-on-surface-variant/75">
          Mã duy nhất cho bộ lọc, chỉ dùng chữ thường, số và dấu gạch ngang.
        </p>
      </label>
    </div>
  );
}

function OrganizationFields({
  draft,
  onChange,
}: {
  draft: OrganizationDraft;
  onChange: (draft: OrganizationDraft) => void;
}) {
  return (
    <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_180px_160px]">
      <label className="block space-y-1.5">
        <span className="text-xs font-bold text-on-surface">Tên đơn vị</span>
        <Input
          onChange={(event) => {
            const name = event.target.value;
            onChange({
              ...draft,
              name,
              slug: draft.slug ? draft.slug : buildSlugFromName(name),
            });
          }}
          placeholder="VD: CLB Truyền thông"
          value={draft.name}
        />
      </label>
      <label className="block space-y-1.5">
        <span className="text-xs font-bold text-on-surface">Slug</span>
        <Input
          onChange={(event) => onChange({ ...draft, slug: normalizeSlugInput(event.target.value) })}
          placeholder="clb-truyen-thong"
          value={draft.slug}
        />
        <p className="text-[11px] leading-relaxed text-on-surface-variant/75">
          Ví dụ: vien-ky-thuat-cong-nghe. Slug không được trùng với đơn vị khác.
        </p>
      </label>
      <label className="block space-y-1.5">
        <span className="text-xs font-bold text-on-surface">Loại</span>
        <select
          className="h-10 w-full rounded-lg border border-input bg-surface-white px-3 text-sm text-on-surface outline-none focus:border-primary focus:ring-2 focus:ring-primary/25"
          onChange={(event) => onChange({ ...draft, type: event.target.value as OrganizationType })}
          value={draft.type}
        >
          {ORGANIZATION_TYPES.map((option) => (
            <option key={option.value} value={option.value}>
              {option.label}
            </option>
          ))}
        </select>
      </label>
      <label className="block space-y-1.5 md:col-span-3">
        <span className="text-xs font-bold text-on-surface">Trạng thái hiển thị</span>
        <select
          className="h-10 w-full rounded-lg border border-input bg-surface-white px-3 text-sm text-on-surface outline-none focus:border-primary focus:ring-2 focus:ring-primary/25"
          onChange={(event) => onChange({ ...draft, isActive: event.target.value === "true" })}
          value={draft.isActive ? "true" : "false"}
        >
          <option value="true">Đang hiện trên bộ lọc</option>
          <option value="false">Ẩn khỏi bộ lọc</option>
        </select>
        <p className="text-[11px] leading-relaxed text-on-surface-variant/75">
          Fanpage chính thức (link/avatar) được quản lý ở /admin/fanpages.
        </p>
      </label>
    </div>
  );
}

function RowActions({
  isActive,
  isPending,
  onSave,
  onToggle,
}: {
  isActive: boolean;
  isPending: boolean;
  onSave: () => void;
  onToggle: () => void;
}) {
  return (
    <div className="mt-3 flex flex-wrap justify-end gap-2">
      <Button onClick={onToggle} type="button" variant="outline">
        <Icon name={isActive ? "visibility_off" : "visibility"} className="text-base" />
        {isActive ? "Ẩn khỏi bộ lọc" : "Hiện lại"}
      </Button>
      <Button disabled={isPending} onClick={onSave} type="button">
        <Icon name="save" className="text-base" />
        {isPending ? "Đang lưu..." : "Lưu thay đổi"}
      </Button>
    </div>
  );
}

function Feedback({ errors, message }: { errors: string[]; message: string | null }) {
  if (errors.length > 0) {
    return (
      <div className="mt-3 rounded-lg border border-error/25 bg-error/10 px-3 py-2 text-xs font-semibold text-error">
        {errors.join(" ")}
      </div>
    );
  }

  if (message) {
    return (
      <div className="mt-3 rounded-lg border border-success/25 bg-success/10 px-3 py-2 text-xs font-semibold text-success">
        {message}
      </div>
    );
  }

  return null;
}

function EmptyList({ body, title }: { body: string; title: string }) {
  return (
    <div className="rounded-xl border border-dashed border-outline-variant bg-surface-container-low/70 p-8 text-center">
      <p className="font-semibold text-on-surface">{title}</p>
      <p className="mt-1 text-sm text-on-surface-variant">{body}</p>
    </div>
  );
}

function ModeNotice({ isProduction, message }: { isProduction: boolean; message: string }) {
  return (
    <div
      className={`rounded-xl border p-3 text-xs leading-relaxed ${
        isProduction
          ? "border-success/20 bg-success/10 text-on-surface-variant"
          : "border-warning/20 bg-warning/10 text-on-surface-variant"
      }`}
    >
      <span className={`font-bold ${isProduction ? "text-success" : "text-warning"}`}>
        {isProduction ? "Đang kết nối Supabase:" : "Demo/local fallback:"}
      </span>{" "}
      {message}
    </div>
  );
}


