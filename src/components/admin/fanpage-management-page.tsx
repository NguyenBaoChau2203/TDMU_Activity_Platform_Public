"use client";

import { useMemo, useState, useTransition } from "react";
import type { Route } from "next";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  createOfficialFanpageAction,
  updateOfficialFanpageAction,
} from "@/app/admin/fanpages/actions";
import { AdminGuard } from "@/components/admin/admin-guard";
import { AppShell } from "@/components/layout/app-shell";
import { useAppData } from "@/components/providers/app-data-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Input } from "@/components/ui/input";
import type { AdminFanpageProductionData } from "@/lib/server/admin-fanpage-loader";
import {
  buildSlugFromName,
  getOrganizationTypeLabel,
  normalizeSlugInput,
  ORGANIZATION_TYPES,
} from "@/lib/taxonomy";
import type { OfficialFanpage, Organization, OrganizationType } from "@/lib/types";

type FanpageDraft = {
  name: string;
  slug: string;
  type: OrganizationType;
  organizationId: string;
  fanpageUrl: string;
  avatarUrl: string;
  isActive: boolean;
};

type FanpageTypeFilter = "all" | OrganizationType;
type FanpageStatusFilter = "all" | "active" | "hidden";
type FanpageLinkFilter = "all" | "linked" | "unlinked";

const FANPAGE_PAGE_SIZE = 8;

const emptyFanpageDraft: FanpageDraft = {
  name: "",
  slug: "",
  type: "faculty",
  organizationId: "",
  fanpageUrl: "",
  avatarUrl: "",
  isActive: true,
};

export function FanpageManagementPage({
  productionData,
}: {
  productionData: AdminFanpageProductionData;
}) {
  const {
    organizations: demoOrganizations,
    saveDemoOrganization,
  } = useAppData();
  const isProduction = productionData.status.mode === "production";
  const organizations = isProduction ? productionData.organizations : demoOrganizations;
  const fanpages = isProduction
    ? productionData.fanpages
    : demoOrganizations.filter((organization) => organization.fanpageUrl).map(fanpageFromDemoOrganization);

  return (
    <AppShell>
      <AdminGuard productionStatus={productionData.status}>
        <div className="mx-auto flex w-full max-w-6xl flex-col gap-6 py-2">
          <header className="flex flex-col gap-4 border-b border-outline-variant/60 pb-5 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <div className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-bold uppercase tracking-wide text-primary">
                <Icon name="share" className="text-sm" />
                Fanpage chính thức
              </div>
              <h1 className="mt-2 text-headline-lg-mobile font-extrabold tracking-tight text-on-surface">
                Quản lý fanpage
              </h1>
              <p className="mt-1 max-w-3xl text-sm leading-relaxed text-on-surface-variant">
                Danh sách fanpage được tách riêng khỏi bộ lọc hoạt động. Một đơn vị trong bộ lọc có thể liên kết nhiều fanpage như fanpage viện, Đoàn, Liên chi hội hoặc CLB trực thuộc.
              </p>
            </div>
            <div className="flex flex-wrap gap-2">
              <Button asChild className="h-9 rounded-lg px-4" size="sm" variant="outline">
                <Link href={"/admin/categories" as Route} className="flex items-center gap-1">
                  <Icon name="filter_alt" className="text-base" />
                  Bộ lọc
                </Link>
              </Button>
              <Button asChild className="h-9 rounded-lg px-4" size="sm" variant="outline">
                <Link href={"/admin" as Route} className="flex items-center gap-1">
                  <Icon name="arrow_back" className="text-base" />
                  Về quản trị
                </Link>
              </Button>
            </div>
          </header>

          <ModeNotice isProduction={isProduction} message={productionData.status.message} />

          <div className="flex flex-col gap-6">
            <FanpageCreatePanel
              isProduction={isProduction}
              onSaveDemo={saveDemoOrganization}
              organizations={organizations}
            />
            <FanpageListPanel
              fanpages={fanpages}
              isProduction={isProduction}
              onSaveDemo={saveDemoOrganization}
              organizations={organizations}
            />
          </div>
        </div>
      </AdminGuard>
    </AppShell>
  );
}

function FanpageCreatePanel({
  isProduction,
  onSaveDemo,
  organizations,
}: {
  isProduction: boolean;
  onSaveDemo: (draft: {
    name: string;
    slug: string;
    type: OrganizationType;
    fanpageUrl: string;
    avatarUrl: string;
    isActive: boolean;
  }) => Organization;
  organizations: Organization[];
}) {
  const router = useRouter();
  const [draft, setDraft] = useState<FanpageDraft>(emptyFanpageDraft);
  const [message, setMessage] = useState<string | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [isPending, startTransition] = useTransition();

  function submit() {
    const validation = validateFanpageDraft(draft);

    if (validation.length > 0) {
      setErrors(validation);
      setMessage(null);
      return;
    }

    if (!isProduction) {
      onSaveDemo(draft);
      setDraft(emptyFanpageDraft);
      setErrors([]);
      setMessage("Đã tạo fanpage demo local.");
      return;
    }

    startTransition(async () => {
      const result = await createOfficialFanpageAction(toFanpageInput(draft));

      if (!result.ok) {
        setErrors(result.errors ?? [result.message]);
        setMessage(null);
        return;
      }

      setDraft(emptyFanpageDraft);
      setErrors([]);
      setMessage(result.message);
      router.refresh();
    });
  }

  return (
    <section className="rounded-2xl border border-outline-variant bg-surface-white p-4 shadow-(--shadow-soft)">
      <h2 className="mb-3 flex items-center gap-2 text-base font-bold text-on-surface">
        <Icon name="add_circle" className="text-xl text-primary" />
        Thêm fanpage mới
      </h2>
      <FanpageFields draft={draft} onChange={setDraft} organizations={organizations} />
      <Feedback errors={errors} message={message} />
      <div className="mt-3 flex justify-end">
        <Button disabled={isPending} onClick={submit} type="button">
          <Icon name="save" className="text-base" />
          {isPending ? "Đang lưu..." : "Tạo fanpage"}
        </Button>
      </div>
    </section>
  );
}

function FanpageListPanel({
  fanpages,
  isProduction,
  onSaveDemo,
  organizations,
}: {
  fanpages: OfficialFanpage[];
  isProduction: boolean;
  onSaveDemo: (draft: {
    name: string;
    slug: string;
    type: OrganizationType;
    fanpageUrl: string;
    avatarUrl: string;
    isActive: boolean;
  }, existingId: string) => Organization;
  organizations: Organization[];
}) {
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<FanpageTypeFilter>("all");
  const [statusFilter, setStatusFilter] = useState<FanpageStatusFilter>("all");
  const [linkFilter, setLinkFilter] = useState<FanpageLinkFilter>("all");
  const [page, setPage] = useState(1);
  const [selectedFanpageId, setSelectedFanpageId] = useState<string | null>(fanpages[0]?.id ?? null);
  const [draftsById, setDraftsById] = useState<Record<string, FanpageDraft>>({});

  const organizationById = useMemo(
    () => new Map(organizations.map((organization) => [organization.id, organization.name])),
    [organizations],
  );
  const filteredFanpages = useMemo(
    () =>
      fanpages
        .filter((fanpage) => normalizeSearch(fanpage.name).includes(normalizeSearch(query)))
        .filter((fanpage) => typeFilter === "all" || fanpage.type === typeFilter)
        .filter((fanpage) => {
          if (statusFilter === "active") return fanpage.isActive !== false;
          if (statusFilter === "hidden") return fanpage.isActive === false;
          return true;
        })
        .filter((fanpage) => {
          if (linkFilter === "linked") return Boolean(fanpage.organizationId);
          if (linkFilter === "unlinked") return !fanpage.organizationId;
          return true;
        })
        .sort((a, b) => a.name.localeCompare(b.name, "vi")),
    [fanpages, linkFilter, query, statusFilter, typeFilter],
  );

  const activeCount = fanpages.filter((fanpage) => fanpage.isActive !== false).length;
  const hiddenCount = fanpages.length - activeCount;
  const totalPages = Math.max(1, Math.ceil(filteredFanpages.length / FANPAGE_PAGE_SIZE));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const pageStart = filteredFanpages.length === 0 ? 0 : (safePage - 1) * FANPAGE_PAGE_SIZE + 1;
  const pageEnd = Math.min(safePage * FANPAGE_PAGE_SIZE, filteredFanpages.length);
  const pageNumbers = useMemo(
    () => Array.from({ length: totalPages }, (_, index) => index + 1),
    [totalPages],
  );
  const paginatedFanpages = useMemo(
    () =>
      filteredFanpages.slice(
        (safePage - 1) * FANPAGE_PAGE_SIZE,
        safePage * FANPAGE_PAGE_SIZE,
      ),
    [filteredFanpages, safePage],
  );
  const hasActiveFilters =
    query || typeFilter !== "all" || statusFilter !== "all" || linkFilter !== "all";

  function resetPageForFilterChange() {
    setPage(1);
  }

  function clearFilters() {
    setQuery("");
    setTypeFilter("all");
    setStatusFilter("all");
    setLinkFilter("all");
    setPage(1);
  }

  function getDraft(fanpage: OfficialFanpage) {
    return draftsById[fanpage.id] ?? draftFromFanpage(fanpage);
  }

  function updateDraft(fanpageId: string, draft: FanpageDraft) {
    setDraftsById((current) => ({
      ...current,
      [fanpageId]: draft,
    }));
  }

  return (
    <section className="space-y-4">
      <div className="rounded-2xl border border-outline-variant bg-surface-white p-4 shadow-(--shadow-soft)">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
          <div>
            <h2 className="text-base font-bold text-on-surface">Danh sách fanpage</h2>
            <p className="mt-1 text-sm leading-relaxed text-on-surface-variant">
              Quản lý nhanh nhiều fanpage bằng tìm kiếm, bộ lọc và mở chỉnh sửa khi cần.
            </p>
          </div>
          <div className="flex flex-wrap gap-2 lg:justify-end">
            <Badge variant="outline">{fanpages.length} fanpage</Badge>
            <Badge variant="success">{activeCount} đang hiện</Badge>
            <Badge variant="outline">{hiddenCount} đang ẩn</Badge>
          </div>
        </div>

        <div className="mt-4 grid gap-3 lg:grid-cols-[minmax(0,1.3fr)_repeat(3,minmax(150px,1fr))]">
          <label className="block space-y-1.5">
            <span className="text-xs font-bold text-on-surface">Tìm theo tên fanpage</span>
            <div className="relative">
              <Icon name="search" className="absolute left-3 top-1/2 -translate-y-1/2 text-lg text-outline" />
              <Input
                aria-label="Tìm fanpage theo tên"
                className="h-10 pl-9"
                onChange={(event) => {
                  setQuery(event.target.value);
                  resetPageForFilterChange();
                }}
                placeholder="VD: Tuổi trẻ, CLB, Liên chi hội..."
                value={query}
              />
            </div>
          </label>
          <FilterSelect
            icon="filter_alt"
            label="Loại đơn vị"
            onChange={(value) => {
              setTypeFilter(value as FanpageTypeFilter);
              resetPageForFilterChange();
            }}
            value={typeFilter}
          >
            <option value="all">Tất cả loại</option>
            {ORGANIZATION_TYPES.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </FilterSelect>
          <FilterSelect
            icon="visibility"
            label="Trạng thái"
            onChange={(value) => {
              setStatusFilter(value as FanpageStatusFilter);
              resetPageForFilterChange();
            }}
            value={statusFilter}
          >
            <option value="all">Tất cả trạng thái</option>
            <option value="active">Đang hiện</option>
            <option value="hidden">Đang ẩn</option>
          </FilterSelect>
          <FilterSelect
            icon="folder_shared"
            label="Liên kết đơn vị"
            onChange={(value) => {
              setLinkFilter(value as FanpageLinkFilter);
              resetPageForFilterChange();
            }}
            value={linkFilter}
          >
            <option value="all">Tất cả liên kết</option>
            <option value="linked">Đã liên kết</option>
            <option value="unlinked">Chưa liên kết</option>
          </FilterSelect>
        </div>

        <div className="mt-4 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <p className="text-sm text-on-surface-variant">
            {filteredFanpages.length > 0 ? (
              <>
                Đang hiển thị{" "}
                <span className="font-bold text-primary">
                  {pageStart}-{pageEnd}
                </span>{" "}
                / {filteredFanpages.length} fanpage phù hợp
              </>
            ) : (
              "Không có fanpage phù hợp với bộ lọc hiện tại."
            )}
          </p>
          {hasActiveFilters ? (
            <Button
              className="h-9 w-full rounded-lg px-3 sm:w-auto"
              onClick={clearFilters}
              size="sm"
              type="button"
              variant="outline"
            >
              <Icon name="rotate_left" className="text-base" />
              Xóa lọc
            </Button>
          ) : null}
        </div>
      </div>

      {fanpages.length === 0 ? (
        <EmptyList
          body="Tạo fanpage chính thức đầu tiên để sinh viên tra cứu nhanh nguồn thông tin gốc."
          title="Chưa có fanpage"
        />
      ) : filteredFanpages.length > 0 ? (
        <>
          <div className="grid gap-3" aria-live="polite">
            {paginatedFanpages.map((fanpage) => {
              const draft = getDraft(fanpage);
              const linkedOrganization = draft.organizationId
                ? organizationById.get(draft.organizationId) ?? "Đơn vị không có trong bộ lọc"
                : "Chưa liên kết";
              const isSelected = selectedFanpageId === fanpage.id;

              return (
                <FanpageCompactRow
                  draft={draft}
                  fanpage={fanpage}
                  isProduction={isProduction}
                  isSelected={isSelected}
                  key={fanpage.id}
                  linkedOrganization={linkedOrganization}
                  onDraftChange={(nextDraft) => updateDraft(fanpage.id, nextDraft)}
                  onSaveDemo={onSaveDemo}
                  onSelect={() => setSelectedFanpageId(isSelected ? null : fanpage.id)}
                  organizations={organizations}
                />
              );
            })}
          </div>
          {totalPages > 1 ? (
            <FanpagePagination
              pageNumbers={pageNumbers}
              safePage={safePage}
              setPage={setPage}
              totalPages={totalPages}
            />
          ) : null}
        </>
      ) : (
        <EmptyList
          body="Thử đổi từ khóa tìm kiếm, trạng thái hoặc bộ lọc liên kết đơn vị."
          title="Không có fanpage phù hợp"
        />
      )}
    </section>
  );
}

function FanpageCompactRow({
  draft,
  fanpage,
  isProduction,
  isSelected,
  linkedOrganization,
  onDraftChange,
  onSaveDemo,
  onSelect,
  organizations,
}: {
  draft: FanpageDraft;
  fanpage: OfficialFanpage;
  isProduction: boolean;
  isSelected: boolean;
  linkedOrganization: string;
  onDraftChange: (draft: FanpageDraft) => void;
  onSaveDemo: (draft: {
    name: string;
    slug: string;
    type: OrganizationType;
    fanpageUrl: string;
    avatarUrl: string;
    isActive: boolean;
  }, existingId: string) => Organization;
  onSelect: () => void;
  organizations: Organization[];
}) {
  return (
    <article className="rounded-xl border border-outline-variant bg-surface-white p-3 shadow-(--shadow-soft)">
      <div className="grid gap-3 lg:grid-cols-[minmax(0,1.2fr)_170px_190px_auto] lg:items-center">
        <div className="min-w-0">
          <h3 className="truncate text-sm font-bold text-on-surface">{draft.name || fanpage.name}</h3>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Badge variant="outline">{getOrganizationTypeLabel(draft.type)}</Badge>
            <Badge variant={draft.isActive ? "success" : "outline"}>
              {draft.isActive ? "Đang hiện" : "Đang ẩn"}
            </Badge>
          </div>
        </div>
        <div className="text-xs leading-relaxed text-on-surface-variant">
          <span className="block font-bold text-on-surface">Liên kết</span>
          <span className="line-clamp-2">{linkedOrganization}</span>
        </div>
        <a
          className="inline-flex min-w-0 items-center gap-1 text-xs font-semibold text-primary hover:text-primary-strong"
          href={draft.fanpageUrl || fanpage.fanpageUrl}
          rel="noreferrer"
          target="_blank"
        >
          <Icon name="open_in_new" className="shrink-0 text-sm" />
          <span className="truncate">Mở fanpage</span>
        </a>
        <Button
          className="h-9 w-full rounded-lg px-3 lg:w-auto"
          onClick={onSelect}
          size="sm"
          type="button"
          variant={isSelected ? "primary" : "outline"}
        >
          <Icon name={isSelected ? "keyboard_arrow_up" : "edit_note"} className="text-base" />
          {isSelected ? "Thu gọn" : "Sửa"}
        </Button>
      </div>
      {isSelected ? (
        <div className="mt-3 border-t border-outline-variant pt-3">
          <FanpageEditRow
            draft={draft}
            fanpage={fanpage}
            isProduction={isProduction}
            onDraftChange={onDraftChange}
            onSaveDemo={onSaveDemo}
            organizations={organizations}
          />
        </div>
      ) : null}
    </article>
  );
}

function FanpageEditRow({
  draft,
  fanpage,
  isProduction,
  onDraftChange,
  onSaveDemo,
  organizations,
}: {
  draft: FanpageDraft;
  fanpage: OfficialFanpage;
  isProduction: boolean;
  onDraftChange: (draft: FanpageDraft) => void;
  onSaveDemo: (draft: {
    name: string;
    slug: string;
    type: OrganizationType;
    fanpageUrl: string;
    avatarUrl: string;
    isActive: boolean;
  }, existingId: string) => Organization;
  organizations: Organization[];
}) {
  const router = useRouter();
  const [message, setMessage] = useState<string | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const [isPending, startTransition] = useTransition();

  function submit() {
    const validation = validateFanpageDraft(draft);

    if (validation.length > 0) {
      setErrors(validation);
      setMessage(null);
      return;
    }

    if (!isProduction) {
      onSaveDemo(draft, fanpage.id);
      setErrors([]);
      setMessage("Đã cập nhật fanpage demo local.");
      return;
    }

    startTransition(async () => {
      const result = await updateOfficialFanpageAction(fanpage.id, toFanpageInput(draft));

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
    <div>
      <FanpageFields draft={draft} onChange={onDraftChange} organizations={organizations} />
      <Feedback errors={errors} message={message} />
      <RowActions
        isActive={draft.isActive}
        isPending={isPending}
        onSave={submit}
        onToggle={() => onDraftChange({ ...draft, isActive: !draft.isActive })}
      />
    </div>
  );
}

function FilterSelect({
  children,
  icon,
  label,
  onChange,
  value,
}: {
  children: React.ReactNode;
  icon: string;
  label: string;
  onChange: (value: string) => void;
  value: string;
}) {
  return (
    <label className="block space-y-1.5">
      <span className="text-xs font-bold text-on-surface">{label}</span>
      <div className="relative">
        <Icon name={icon} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-lg text-outline" />
        <select
          aria-label={label}
          className="h-10 w-full cursor-pointer appearance-none rounded-lg border border-input bg-surface-white pl-9 pr-9 text-sm text-on-surface outline-none transition-colors hover:border-primary/40 focus:border-primary focus:ring-2 focus:ring-primary/25"
          onChange={(event) => onChange(event.target.value)}
          value={value}
        >
          {children}
        </select>
        <Icon name="keyboard_arrow_down" className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-lg text-on-surface-variant" />
      </div>
    </label>
  );
}

function FanpagePagination({
  pageNumbers,
  safePage,
  setPage,
  totalPages,
}: {
  pageNumbers: number[];
  safePage: number;
  setPage: React.Dispatch<React.SetStateAction<number>>;
  totalPages: number;
}) {
  return (
    <nav
      aria-label="Phân trang danh sách fanpage quản trị"
      className="flex flex-wrap items-center justify-center gap-2"
    >
      <Button
        aria-label="Trang trước"
        className="h-9 min-w-9 rounded-lg px-2.5"
        disabled={safePage === 1}
        onClick={() => setPage((current) => Math.max(1, current - 1))}
        size="sm"
        type="button"
        variant="outline"
      >
        <Icon name="arrow_back" className="text-base" />
        <span className="hidden sm:inline">Trước</span>
      </Button>
      <ol className="flex flex-wrap items-center gap-2">
        {pageNumbers.map((pageNumber) => {
          const isActive = pageNumber === safePage;
          return (
            <li key={pageNumber}>
              <Button
                aria-current={isActive ? "page" : undefined}
                aria-label={`Trang ${pageNumber}`}
                className="h-9 min-w-9 rounded-lg px-2.5"
                onClick={() => setPage(pageNumber)}
                size="sm"
                type="button"
                variant={isActive ? "primary" : "outline"}
              >
                {pageNumber}
              </Button>
            </li>
          );
        })}
      </ol>
      <Button
        aria-label="Trang sau"
        className="h-9 min-w-9 rounded-lg px-2.5"
        disabled={safePage === totalPages}
        onClick={() => setPage((current) => Math.min(totalPages, current + 1))}
        size="sm"
        type="button"
        variant="outline"
      >
        <span className="hidden sm:inline">Sau</span>
        <Icon name="arrow_forward" className="text-base" />
      </Button>
    </nav>
  );
}

function FanpageFields({
  draft,
  onChange,
  organizations,
}: {
  draft: FanpageDraft;
  onChange: (draft: FanpageDraft) => void;
  organizations: Organization[];
}) {
  return (
    <div className="grid gap-3 md:grid-cols-[minmax(0,1fr)_180px_160px]">
      <label className="block space-y-1.5">
        <span className="text-xs font-bold text-on-surface">Tên fanpage</span>
        <Input
          onChange={(event) => {
            const name = event.target.value;
            onChange({
              ...draft,
              name,
              slug: draft.slug ? draft.slug : buildSlugFromName(name),
            });
          }}
          placeholder="VD: Tuổi trẻ Viện Kỹ thuật Công nghệ"
          value={draft.name}
        />
      </label>
      <label className="block space-y-1.5">
        <span className="text-xs font-bold text-on-surface">Slug</span>
        <Input
          onChange={(event) => onChange({ ...draft, slug: normalizeSlugInput(event.target.value) })}
          placeholder="tuoi-tre-vien-ky-thuat-cong-nghe"
          value={draft.slug}
        />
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
      <label className="block space-y-1.5 md:col-span-2">
        <span className="text-xs font-bold text-on-surface">Liên kết đơn vị trong bộ lọc</span>
        <select
          className="h-10 w-full rounded-lg border border-input bg-surface-white px-3 text-sm text-on-surface outline-none focus:border-primary focus:ring-2 focus:ring-primary/25"
          onChange={(event) => onChange({ ...draft, organizationId: event.target.value })}
          value={draft.organizationId}
        >
          <option value="">Không liên kết</option>
          {organizations.map((organization) => (
            <option key={organization.id} value={organization.id}>
              {organization.name}
            </option>
          ))}
        </select>
        <p className="text-[11px] leading-relaxed text-on-surface-variant/75">
          Tùy chọn này chỉ giúp gom ngữ cảnh; fanpage không tự trở thành bộ lọc hoạt động.
        </p>
      </label>
      <label className="block space-y-1.5 md:col-span-2">
        <span className="text-xs font-bold text-on-surface">Link fanpage</span>
        <Input
          onChange={(event) => onChange({ ...draft, fanpageUrl: event.target.value })}
          placeholder="https://www.facebook.com/..."
          type="url"
          value={draft.fanpageUrl}
        />
      </label>
      <label className="block space-y-1.5">
        <span className="text-xs font-bold text-on-surface">Avatar fanpage</span>
        <Input
          onChange={(event) => onChange({ ...draft, avatarUrl: event.target.value })}
          placeholder="https://... hoặc /tdmu-logo.svg"
          value={draft.avatarUrl}
        />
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
        {isActive ? "Ẩn khỏi danh bạ" : "Hiện lại"}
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

function validateFanpageDraft(draft: FanpageDraft) {
  const errors: string[] = [];

  if (!draft.name.trim()) errors.push("Tên fanpage là bắt buộc.");
  if (!buildSlugFromName(draft.slug)) errors.push("Slug fanpage là bắt buộc.");
  if (!draft.fanpageUrl.trim()) errors.push("Link fanpage là bắt buộc.");
  if (draft.fanpageUrl && !isHttpUrl(draft.fanpageUrl)) {
    errors.push("Link fanpage phải là URL http/https hợp lệ.");
  }
  if (draft.avatarUrl && !isAvatarReference(draft.avatarUrl)) {
    errors.push("Avatar fanpage phải là URL http/https hoặc đường dẫn bắt đầu bằng /.");
  }

  return errors;
}

function toFanpageInput(draft: FanpageDraft) {
  return {
    name: draft.name,
    slug: draft.slug,
    type: draft.type,
    organizationId: draft.organizationId || undefined,
    fanpageUrl: draft.fanpageUrl,
    avatarUrl: draft.avatarUrl,
    isActive: draft.isActive,
  };
}

function draftFromFanpage(fanpage: OfficialFanpage): FanpageDraft {
  return {
    name: fanpage.name,
    slug: fanpage.slug,
    type: fanpage.type,
    organizationId: fanpage.organizationId ?? "",
    fanpageUrl: fanpage.fanpageUrl,
    avatarUrl: fanpage.avatarUrl ?? "",
    isActive: fanpage.isActive ?? true,
  };
}

function fanpageFromDemoOrganization(organization: Organization): OfficialFanpage {
  return {
    id: organization.id,
    slug: organization.slug,
    name: organization.name,
    type: organization.type,
    organizationId: organization.id,
    fanpageUrl: organization.fanpageUrl ?? "",
    avatarUrl: organization.avatarUrl,
    isActive: organization.isActive,
  };
}

function normalizeSearch(value: string) {
  return value
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase()
    .trim();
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
