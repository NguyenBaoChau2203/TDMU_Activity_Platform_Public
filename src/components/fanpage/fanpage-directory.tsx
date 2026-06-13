"use client";

import { useMemo, useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { useAppData } from "@/components/providers/app-data-provider";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Input } from "@/components/ui/input";
import { getOrganizationTypeLabel, ORGANIZATION_TYPES } from "@/lib/taxonomy";
import type { OfficialFanpage, Organization, OrganizationType } from "@/lib/types";

type TypeFilter = "all" | OrganizationType;

const PAGE_SIZE = 9;

export function FanpageDirectory({
  demoFallbackEnabled = false,
  initialFanpages = [],
}: {
  demoFallbackEnabled?: boolean;
  initialFanpages?: OfficialFanpage[];
}) {
  const { organizations } = useAppData();
  const [query, setQuery] = useState("");
  const [type, setType] = useState<TypeFilter>("all");
  const [page, setPage] = useState(1);
  const sourceFanpages = useMemo(
    () =>
      initialFanpages.length > 0 || !demoFallbackEnabled
        ? initialFanpages
        : organizations
            .filter((organization) => organization.fanpageUrl)
            .map(fanpageFromOrganization),
    [demoFallbackEnabled, initialFanpages, organizations],
  );

  const fanpages = useMemo(
    () =>
      sourceFanpages
        .filter((fanpage) => fanpage.isActive !== false && fanpage.fanpageUrl)
        .filter((fanpage) => type === "all" || fanpage.type === type)
        .filter((fanpage) => normalizeSearch(fanpage.name).includes(normalizeSearch(query)))
        .sort((a, b) => a.name.localeCompare(b.name, "vi")),
    [sourceFanpages, query, type],
  );

  const totalPages = Math.max(1, Math.ceil(fanpages.length / PAGE_SIZE));
  const safePage = Math.min(Math.max(1, page), totalPages);
  const pageStart = fanpages.length === 0 ? 0 : (safePage - 1) * PAGE_SIZE + 1;
  const pageEnd = Math.min(safePage * PAGE_SIZE, fanpages.length);
  const paginatedFanpages = useMemo(
    () => fanpages.slice((safePage - 1) * PAGE_SIZE, safePage * PAGE_SIZE),
    [fanpages, safePage],
  );
  const pageNumbers = useMemo(
    () => Array.from({ length: totalPages }, (_, index) => index + 1),
    [totalPages],
  );

  const handleQueryChange = (value: string) => {
    setQuery(value);
    setPage(1);
  };

  const handleTypeChange = (value: TypeFilter) => {
    setType(value);
    setPage(1);
  };

  const handleClearFilters = () => {
    setQuery("");
    setType("all");
    setPage(1);
  };

  return (
    <AppShell>
      <div className="mx-auto flex w-full max-w-6xl flex-col gap-5">
        <header className="rounded-2xl border border-outline-variant bg-surface-white p-5 shadow-(--shadow-soft)">
          <div className="inline-flex items-center gap-1.5 rounded-full bg-primary/10 px-3 py-1 text-xs font-bold uppercase tracking-wide text-primary">
            <Icon name="share" className="text-sm" />
            Kênh thông tin chính thức
          </div>
          <h1 className="mt-3 text-headline-lg-mobile font-extrabold tracking-tight text-on-surface md:text-headline-lg">
            Danh sách fanpage TDMU
          </h1>
          <p className="mt-2 max-w-3xl text-sm leading-relaxed text-on-surface-variant">
            Tra cứu nhanh fanpage của khoa, viện, câu lạc bộ, Đoàn và Liên chi hội để theo dõi thông báo gốc.
          </p>
        </header>

        <section
          aria-label="Bộ lọc fanpage"
          className="grid gap-3 rounded-2xl border border-outline-variant bg-surface-white p-4 shadow-(--shadow-soft) md:grid-cols-[minmax(0,1fr)_260px]"
        >
          <label className="block space-y-1.5">
            <span className="text-xs font-bold text-on-surface">Tìm theo tên</span>
            <div className="relative">
              <Icon name="search" className="absolute left-3 top-1/2 -translate-y-1/2 text-lg text-outline" />
              <Input
                aria-label="Tìm fanpage"
                className="h-10 pl-9"
                onChange={(event) => handleQueryChange(event.target.value)}
                placeholder="VD: Công nghệ thông tin, Hội Sinh viên..."
                value={query}
              />
            </div>
          </label>
          <label className="block space-y-1.5">
            <span className="text-xs font-bold text-on-surface">Loại đơn vị</span>
            <div className="relative">
              <Icon name="filter_alt" className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-lg text-outline" />
              <select
                aria-label="Lọc loại fanpage"
                className="h-10 w-full cursor-pointer appearance-none rounded-lg border border-input bg-surface-white pl-9 pr-9 text-sm text-on-surface outline-none transition-colors hover:border-primary/40 focus:border-primary focus:ring-2 focus:ring-primary/25"
                onChange={(event) => handleTypeChange(event.target.value as TypeFilter)}
                value={type}
              >
                <option value="all">Tất cả loại đơn vị</option>
                {ORGANIZATION_TYPES.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
              <Icon name="keyboard_arrow_down" className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 text-lg text-on-surface-variant" />
            </div>
          </label>
        </section>

        <section aria-live="polite" className="min-h-[280px]">
          {fanpages.length > 0 ? (
            <div className="mb-3 flex items-center justify-between gap-3">
              <p className="text-sm text-on-surface-variant">
                Đang hiển thị{" "}
                <span className="font-bold text-primary">
                  {pageStart}-{pageEnd}
                </span>{" "}
                / {fanpages.length} fanpage
              </p>
              {(query || type !== "all") ? (
                <Button
                  className="h-9 rounded-lg px-3"
                  onClick={handleClearFilters}
                  size="sm"
                  type="button"
                  variant="outline"
                >
                  <Icon name="rotate_left" className="text-base" />
                  Xóa lọc
                </Button>
              ) : null}
            </div>
          ) : null}

          {fanpages.length > 0 ? (
            <>
              <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-3">
                {paginatedFanpages.map((organization) => (
                  <FanpageCard key={organization.id} organization={organization} />
                ))}
              </div>
              {totalPages > 1 ? (
                <nav
                  aria-label="Phân trang fanpage"
                  className="mt-5 flex flex-wrap items-center justify-center gap-2"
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
                    <span className="hidden sm:inline">Trang trước</span>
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
                    <span className="hidden sm:inline">Trang sau</span>
                    <Icon name="arrow_forward" className="text-base" />
                  </Button>
                </nav>
              ) : null}
            </>
          ) : (
            <div>
              <div className="rounded-2xl border border-dashed border-outline-variant bg-surface-white p-8 text-center shadow-(--shadow-soft)">
                <div className="mx-auto flex size-12 items-center justify-center rounded-xl bg-surface-container text-primary">
                  <Icon name="share" className="text-2xl" />
                </div>
                <h2 className="mt-3 text-base font-bold text-on-surface">Chưa có fanpage phù hợp</h2>
                <p className="mx-auto mt-1 max-w-md text-sm leading-relaxed text-on-surface-variant">
                  Admin có thể thêm link và avatar fanpage trong trang quản trị fanpage chính thức.
                </p>
              </div>
              {(query || type !== "all") ? (
                <div className="mt-3 flex justify-center">
                  <Button
                    className="h-9 rounded-lg px-3"
                    onClick={handleClearFilters}
                    size="sm"
                    type="button"
                    variant="outline"
                  >
                    <Icon name="rotate_left" className="text-base" />
                    Xóa lọc
                  </Button>
                </div>
              ) : null}
            </div>
          )}
        </section>
      </div>
    </AppShell>
  );
}

function FanpageCard({ organization }: { organization: OfficialFanpage }) {
  return (
    <article className="flex h-full min-h-[180px] flex-col rounded-2xl border border-outline-variant bg-surface-white p-4 shadow-(--shadow-soft) transition-colors hover:border-primary/35">
      <div className="flex items-start gap-3">
        <Avatar organization={organization} />
        <div className="min-w-0 flex-1">
          <h2 className="line-clamp-2 text-base font-bold leading-snug text-on-surface">{organization.name}</h2>
          <div className="mt-2 inline-flex items-center gap-1 rounded-full bg-surface-container px-2.5 py-1 text-[11px] font-semibold text-primary-strong">
            <Icon name={typeIcon(organization.type)} className="text-sm" />
            {getOrganizationTypeLabel(organization.type)}
          </div>
        </div>
      </div>
      <div className="mt-4 flex flex-1 flex-col justify-end">
        <Button asChild className="h-10 rounded-lg" size="sm">
          <a href={organization.fanpageUrl} rel="noreferrer" target="_blank">
            <Icon name="open_in_new" className="text-base" />
            Mở fanpage
          </a>
        </Button>
      </div>
    </article>
  );
}

function Avatar({ organization }: { organization: OfficialFanpage }) {
  return (
    <div className="relative flex size-14 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-outline-variant bg-surface-container text-sm font-extrabold text-primary-strong">
      <span>{initials(organization.name)}</span>
      {organization.avatarUrl ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          alt={`Avatar fanpage ${organization.name}`}
          className="absolute inset-0 h-full w-full object-cover"
          loading="lazy"
          onError={(event) => {
            event.currentTarget.style.display = "none";
          }}
          referrerPolicy="no-referrer"
          src={organization.avatarUrl}
        />
      ) : null}
    </div>
  );
}

function fanpageFromOrganization(organization: Organization): OfficialFanpage {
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

function typeIcon(type: OrganizationType) {
  switch (type) {
    case "faculty":
    case "institute":
      return "school";
    case "club":
      return "group";
    case "youth_union":
      return "celebration";
    case "association":
      return "how_to_reg";
    default:
      return "corporate_fare";
  }
}

function initials(name: string) {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? "")
    .join("");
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
