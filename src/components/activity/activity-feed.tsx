"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import Image from "next/image";
import { ActivityCard } from "@/components/activity/activity-card";
import { ActivityFiltersPanel } from "@/components/activity/activity-filters";
import { useAppData } from "@/components/providers/app-data-provider";
import { Button } from "@/components/ui/button";
import { EmptyState } from "@/components/ui/empty-state";
import { Icon } from "@/components/ui/icon";
import {
  getCategoryById,
  getOrganizationById,
  getTagsByIds,
} from "@/data/activities";
import { DEFAULT_FILTERS, filterActivities, getRegistrationStatus } from "@/lib/activity-filters";
import { categoryCoverClass, getCategoryStyle } from "@/lib/category-style";
import { isDemoModeAllowed } from "@/lib/demo-mode";
import { isLocalDemoSession } from "@/lib/auth";
import { formatDateTime } from "@/lib/date-format";
import { resolvePublicFeedActivities } from "@/lib/public-feed-source";
import type { Activity, ActivityFilters, RegistrationStatus } from "@/lib/types";

export function ActivityFeed({
  initialSupabaseActivities = [],
  supabaseConfigured = false,
  supabaseOk = false,
}: {
  initialSupabaseActivities?: Activity[];
  supabaseConfigured?: boolean;
  supabaseOk?: boolean;
}) {
  const { activities, categories, organizations, registrations, session } = useAppData();
  const [filters, setFilters] = useState<ActivityFilters>(DEFAULT_FILTERS);
  const [selectedActivityId, setSelectedActivityId] = useState<string | null>(null);
  const [mobileFilterOpen, setMobileFilterOpen] = useState(false);
  // In a real production runtime (demo disabled) we never blend seed/local demo
  // activities into the public feed. The feed shows only Supabase-backed data;
  // if Supabase is unavailable, the empty/error state is shown instead.
  // We also do not allow demo fallback if the user is currently logged in with a real session.
  const isRealSession = session != null && !isLocalDemoSession(session);
  const demoFallbackAllowed = isDemoModeAllowed() && !isRealSession;
  const runtimeActivities = useMemo(
    () =>
      resolvePublicFeedActivities({
        demoActivities: activities,
        demoFallbackAllowed,
        supabaseActivities: initialSupabaseActivities,
      }),
    [activities, demoFallbackAllowed, initialSupabaseActivities],
  );

  const supabaseUnavailable = !demoFallbackAllowed && (!supabaseConfigured || !supabaseOk);

  const personalRegistrationStatusByActivityId = useMemo(
    () => new Map(registrations.map((registration) => [registration.activityId, registration.status])),
    [registrations],
  );
  const filterReferenceDate = useMemo(() => new Date(), []);

  const filteredActivities = useMemo(
    () =>
      filterActivities(
        runtimeActivities,
        filters,
        filterReferenceDate,
        personalRegistrationStatusByActivityId,
      ),
    [runtimeActivities, filters, filterReferenceDate, personalRegistrationStatusByActivityId],
  );

  const activeActivity = useMemo(() => {
    if (filteredActivities.length === 0) return null;
    const found = filteredActivities.find((activity) => activity.id === selectedActivityId);
    return found || filteredActivities[0] || null;
  }, [filteredActivities, selectedActivityId]);

  return (
    <div className="w-full flex flex-col">
      {/* Hero Banner */}
      <section className="w-full bg-linear-to-br from-primary to-primary-container text-white px-4 sm:px-6 lg:px-8 relative overflow-hidden shrink-0 mb-6">
        <div className="tradau-motif absolute inset-0 opacity-[0.10] bg-size-[180px_180px] bg-position-[right_-20px_top_-20px]" />
        <div className="w-full mx-auto relative z-10 flex items-center justify-between gap-6 py-8 lg:py-10">
          <div className="max-w-2xl">
            <span className="inline-flex items-center gap-1.5 rounded-full bg-white/15 px-3 py-1 text-xs font-semibold text-white/95">
              <Icon name="celebration" className="text-sm" />
              Cộng đồng sinh viên TDMU
            </span>
            <h1 className="mt-3 text-headline-lg-mobile md:text-headline-lg font-extrabold tracking-tight">
              Khám phá hoạt động sinh viên TDMU
            </h1>
            <p className="mt-2 text-body-md text-on-primary-container">
              Theo dõi sự kiện, hội thảo và hoạt động tình nguyện đang mở đăng ký trong trường.
            </p>
          </div>
          <div className="hidden lg:flex">
            <div className="flex size-24 items-center justify-center rounded-3xl border border-white/20 bg-white/10 p-4">
              <Image
                alt="Trường Đại học Thủ Dầu Một"
                className="h-auto w-full"
                height={91}
                src="/tdmu-logo-white.svg"
                width={244}
              />
            </div>
          </div>
        </div>
      </section>

      {/* Full-bleed Content Area */}
      <div className="w-full px-4 pb-12 sm:px-6 lg:px-8">
        <div className="grid w-full items-start gap-6 lg:grid-cols-[260px_minmax(0,1fr)] xl:grid-cols-[280px_minmax(0,1fr)_360px]">
          {/* Left Filter Sidebar */}
          <aside className="hidden lg:sticky lg:top-24 lg:block lg:max-h-[calc(100vh-8rem)] lg:overflow-y-auto">
            <ActivityFiltersPanel
              categories={categories}
              filters={filters}
              organizations={organizations}
              onChange={setFilters}
              onClear={() => setFilters(DEFAULT_FILTERS)}
            />
          </aside>

          {/* Mobile Filter Modal */}
          {mobileFilterOpen && (
            <div className="fixed inset-0 z-40 lg:hidden">
              <div className="absolute inset-0 bg-black/40 backdrop-blur-xs" onClick={() => setMobileFilterOpen(false)} />
              <div className="absolute bottom-0 left-0 right-0 max-h-[82vh] overflow-y-auto rounded-t-xl border border-outline-variant bg-surface-white shadow-xl transition-all">
              <div className="sticky top-0 z-10 flex items-center justify-between border-b border-outline-variant bg-surface-white px-4 py-3">
                <span className="text-body-md font-bold text-on-surface">Bộ lọc</span>
                <div className="flex items-center gap-1">
                  <button
                    className="inline-flex cursor-pointer items-center gap-1 rounded-lg px-2 py-1 text-xs font-semibold text-primary transition-colors hover:bg-surface-container-low"
                    onClick={() => setFilters(DEFAULT_FILTERS)}
                    type="button"
                  >
                    <Icon name="rotate_left" className="text-base" />
                    Xóa lọc
                  </button>
                  <button
                    aria-label="Đóng bộ lọc"
                    className="flex size-8 items-center justify-center rounded-full text-on-surface-variant hover:bg-surface-container-low transition-colors cursor-pointer"
                    onClick={() => setMobileFilterOpen(false)}
                    type="button"
                  >
                    <Icon name="close" className="text-xl" />
                  </button>
                </div>
              </div>
              <div className="p-4">
                <ActivityFiltersPanel
                  categories={categories}
                  embedded
                  filters={filters}
                  organizations={organizations}
                  onChange={setFilters}
                  onClear={() => setFilters(DEFAULT_FILTERS)}
                />
              </div>
              </div>
            </div>
          )}

          {/* Center Card List */}
          <div className="flex min-w-0 flex-col gap-4">
            <div className="flex items-center justify-between border-b border-outline-variant/60 pb-3">
              <p className="text-body-sm text-on-surface-variant">
                Đang hiển thị <span className="font-bold text-primary">{filteredActivities.length}</span> hoạt động
              </p>
              <button
                className="flex items-center gap-1.5 rounded-lg border border-outline-variant bg-surface-white px-3 py-1.5 text-xs font-semibold text-on-surface-variant hover:text-primary hover:border-primary/40 hover:bg-surface-container-low transition-colors lg:hidden cursor-pointer active:scale-[0.98]"
                onClick={() => setMobileFilterOpen(true)}
                type="button"
              >
                <Icon name="filter_list" className="text-lg" />
                <span>Bộ lọc</span>
              </button>
            </div>

            {filteredActivities.length > 0 ? (
              <div className="flex flex-col gap-3.5">
                {filteredActivities.map((activity) => (
                  <ActivityCard
                    activity={activity}
                    category={getCategoryById(activity.categoryId, categories)}
                    isSelected={activeActivity?.id === activity.id}
                    key={activity.id}
                    onSelect={setSelectedActivityId}
                    organization={getOrganizationById(activity.organizationId, organizations)}
                    personalRegistrationStatus={personalRegistrationStatusByActivityId.get(activity.id) ?? null}
                  />
                ))}
              </div>
            ) : supabaseUnavailable ? (
              <div className="rounded-2xl border border-warning/30 bg-warning-surface p-8 text-center">
                <p className="text-base font-bold text-on-surface">Tạm thời chưa tải được hoạt động</p>
                <p className="mx-auto mt-2 max-w-md text-sm leading-relaxed text-on-surface-variant">
                  Hệ thống đang gặp sự cố kết nối dữ liệu. Vui lòng thử lại sau ít phút.
                </p>
              </div>
            ) : (
              <EmptyState onClear={() => setFilters(DEFAULT_FILTERS)} />
            )}
          </div>

          {/* Right Sidebar Detail Preview */}
          <aside className="hidden overflow-hidden rounded-2xl border border-outline-variant bg-surface-white shadow-(--shadow-soft) xl:sticky xl:top-24 xl:flex xl:h-[calc(100vh-8rem)] xl:min-h-[520px] xl:flex-col">
            {activeActivity ? (
              <ActivityDetailPreview
                activity={activeActivity}
                personalRegistrationStatus={personalRegistrationStatusByActivityId.get(activeActivity.id) ?? null}
              />
            ) : (
              <div className="flex min-h-[320px] flex-col items-center justify-center p-8 text-center bg-surface-white rounded-xl h-full">
                <p className="text-sm font-semibold text-on-surface-variant">Chọn hoạt động để xem trước</p>
                <p className="mt-1 text-xs text-on-surface-variant/60">Nhấn vào card bên trái</p>
              </div>
            )}
          </aside>
        </div>
      </div>
    </div>
  );
}

function ActivityDetailPreview({
  activity,
  personalRegistrationStatus,
}: {
  activity: Activity;
  personalRegistrationStatus?: RegistrationStatus | null;
}) {
  const { categories, organizations } = useAppData();
  const organization = getOrganizationById(activity.organizationId, organizations);
  const category = getCategoryById(activity.categoryId, categories);
  const activityTags = getTagsByIds(activity.tagIds);
  const status = getRegistrationStatus(activity.registrationDeadline);
  const isDeadlineUrgent = status.variant === "warning";
  const categoryStyle = getCategoryStyle(category ?? activity.categoryId);
  const previewText = activity.summary ?? activity.description;

  return (
    <div className="flex h-full min-h-0 flex-col">
      <div
        className={`relative h-40 shrink-0 overflow-hidden bg-linear-to-br ${categoryCoverClass(
          categoryStyle.accent,
        )}`}
      >
        {activity.posterUrl ? (
          <Image
            alt={`Poster ${activity.title}`}
            className="absolute inset-0 z-10 h-full w-full object-cover"
            height={320}
            onError={(event) => {
              event.currentTarget.style.display = "none";
            }}
            sizes="360px"
            src={activity.posterUrl}
            unoptimized
            width={720}
          />
        ) : null}
        <div className="tradau-motif absolute inset-0 opacity-[0.16] bg-position-[right_-8px_bottom_-8px] bg-size-[96px_96px]" />
        <div className="flex h-full w-full items-center justify-center">
          <Icon name={categoryStyle.iconName} className="text-6xl opacity-80" />
        </div>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto p-4">
        <div className="mb-3 flex flex-wrap items-center gap-1.5">
          {category && (
            <span className="bg-surface-container px-2.5 py-1 rounded-full text-[11px] text-primary-strong font-semibold">
              {category.name}
            </span>
          )}
          <span
            className={`inline-flex items-center gap-1 px-2.5 py-1 text-[11px] font-semibold rounded-full ${
              status.id === "closingSoon"
                ? "bg-warning-surface text-warning"
                : status.id === "closed"
                ? "bg-coral-surface text-coral"
                : "bg-success-surface text-success"
            }`}
          >
            {status.label}
          </span>
          {personalRegistrationStatus === "attended" ? (
            <span className="inline-flex items-center gap-1 rounded-full bg-success-surface px-2.5 py-1 text-[11px] font-semibold text-success">
              <Icon name="task_alt" className="text-[14px] shrink-0" />
              Đã tham gia
            </span>
          ) : null}
        </div>

        <h2 className="text-body-md font-bold leading-snug text-on-surface mb-1">{activity.title}</h2>
        <p className="text-xs font-semibold text-primary mb-4">{organization?.name ?? "Đại học Thủ Dầu Một"}</p>

        <div className="space-y-4">
          <div className="space-y-3">
            <MetaRow
              icon={<Icon name="calendar_month" className="text-lg text-primary shrink-0" />}
              label="Thời gian diễn ra"
              value={`${formatDateTime(activity.startTime)}${activity.endTime ? ` - ${formatDateTime(activity.endTime)}` : ""}`}
            />
            <MetaRow
              icon={<Icon name="location_on" className="text-lg text-primary shrink-0" />}
              label="Địa điểm / Hình thức"
              value={`${activity.location ?? modeLabel(activity.mode)} (${modeLabel(activity.mode)})`}
            />
            {activity.registrationDeadline && (
              <MetaRow
                icon={<Icon name="schedule" className={`text-lg shrink-0 ${isDeadlineUrgent ? "text-secondary font-semibold" : "text-primary"}`} />}
                label="Hạn đăng ký"
                value={formatDateTime(activity.registrationDeadline)}
                valueClassName={isDeadlineUrgent ? "font-semibold text-secondary" : ""}
              />
            )}
          </div>

          <div className="h-px bg-outline-variant/60" />

          <div>
            <span className="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant/80">
              Mô tả hoạt động
            </span>
            <p className="mt-1.5 line-clamp-6 whitespace-pre-line text-xs leading-relaxed text-on-surface-variant/90">
              {previewText}
            </p>
          </div>

          {activityTags.length > 0 && (
            <div className="flex flex-wrap gap-1 mt-2">
              {activityTags.map((tag) => (
                <span
                  className="bg-surface-container-low px-2 py-0.5 rounded text-[10px] text-on-surface-variant"
                  key={tag.id}
                >
                  #{tag.name}
                </span>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="flex shrink-0 flex-col gap-2 border-t border-outline-variant/60 bg-surface-white p-3">
        {activity.registrationUrl ? (
          <Button asChild className="w-full text-white! text-xs font-semibold bg-primary hover:bg-primary-container rounded-lg h-9 active:scale-[0.98] transition-all cursor-pointer" size="sm">
            <a href={activity.registrationUrl} rel="noreferrer" target="_blank" className="flex items-center justify-center gap-1.5">
              <span>Đăng ký tham gia</span>
              <Icon name="open_in_new" className="text-base" />
            </a>
          </Button>
        ) : (
          <Button className="w-full text-xs rounded-lg h-9" disabled size="sm">
            Không có link đăng ký
          </Button>
        )}
        <div className="grid grid-cols-2 gap-2">
          {activity.sourceUrl ? (
            <Button asChild className="text-xs rounded-lg h-9 cursor-pointer hover:bg-surface-container-low" size="sm" variant="outline">
              <a href={activity.sourceUrl} rel="noreferrer" target="_blank" className="flex items-center justify-center gap-1">
                <span>Xem nguồn</span>
                <Icon name="open_in_new" className="text-base" />
              </a>
            </Button>
          ) : (
            <Button className="text-xs rounded-lg h-9" disabled size="sm" variant="outline">
              Không có nguồn
            </Button>
          )}
          <Button
            asChild
            className="text-xs rounded-lg h-9 border-primary/30 text-primary hover:bg-surface-container-low cursor-pointer"
            size="sm"
            variant="outline"
          >
            <Link href={`/activities/${activity.slug}`} className="flex items-center justify-center gap-1">
              <span>Xem chi tiết</span>
              <Icon name="arrow_forward" className="text-base" />
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}

function MetaRow({
  icon,
  label,
  value,
  valueClassName,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  valueClassName?: string;
}) {
  return (
    <div className="flex items-start gap-2.5">
      <span className="mt-0.5">{icon}</span>
      <div className="min-w-0">
        <span className="mb-0.5 block text-[10px] font-bold uppercase leading-none tracking-wide text-on-surface-variant/70">
          {label}
        </span>
        <span className={`block text-xs leading-snug text-on-surface ${valueClassName ?? ""}`}>
          {value}
        </span>
      </div>
    </div>
  );
}

function modeLabel(mode: Activity["mode"]) {
  const labels: Record<Activity["mode"], string> = {
    online: "Online",
    offline: "Trực tiếp",
    hybrid: "Kết hợp",
  };
  return labels[mode];
}
