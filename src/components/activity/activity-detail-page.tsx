"use client";

import Link from "next/link";
import Image from "next/image";
import { SaveActivityButton } from "@/components/activity/save-activity-button";
import { RegistrationControls } from "@/components/activity/registration-controls";
import { EvidencePanel } from "@/components/activity/evidence-panel";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { useAppData } from "@/components/providers/app-data-provider";
import {
  getCategoryById,
  getFacultyById,
  getOrganizationById,
  getTagsByIds,
} from "@/data/activities";
import { formatDateTime } from "@/lib/date-format";
import { categoryChipClass, getCategoryStyle } from "@/lib/category-style";
import { isLocalDemoSession } from "@/lib/auth";
import type { Activity } from "@/lib/types";
import { Icon } from "@/components/ui/icon";

export function ActivityDetailPage({
  initialActivity,
  slug,
}: {
  initialActivity?: Activity;
  slug: string;
}) {
  const { activities, session } = useAppData();
  const canUseLocalActivityFallback = !session || isLocalDemoSession(session);
  const activity =
    initialActivity ??
    (canUseLocalActivityFallback
      ? activities.find((item) => item.slug === slug && item.status === "published")
      : undefined);

  if (!activity) {
    return (
      <AppShell>
        <div className="mx-auto flex min-h-[calc(100vh-7rem)] max-w-md items-center">
          <section className="w-full rounded-xl border border-outline-variant bg-surface-white p-5 text-center shadow-sm">
            <h1 className="text-lg font-bold text-on-surface">Không tìm thấy hoạt động</h1>
            <p className="mt-2 text-sm text-on-surface-variant">
              Hoạt động có thể đang là bản nháp, đã hết hạn hoặc chưa được xuất bản.
            </p>
            <Button asChild className="mt-4 h-10 px-4 active:scale-[0.98] cursor-pointer">
              <Link href="/">Quay lại bảng tin</Link>
            </Button>
          </section>
        </div>
      </AppShell>
    );
  }

  return <ActivityDetailContent activity={activity} />;
}

function ActivityDetailContent({ activity }: { activity: Activity }) {
  const { categories, faculties, getRegistrationForActivity, organizations, session } = useAppData();
  const organization = getOrganizationById(activity.organizationId, organizations);
  const faculty = getFacultyById(activity.facultyId, faculties);
  const category = getCategoryById(activity.categoryId, categories);
  const activityTags = getTagsByIds(activity.tagIds);
  const personalRegistrationStatus =
    session?.role === "student"
      ? getRegistrationForActivity(activity.id)?.status ?? null
      : null;

  return (
    <AppShell>
      <div className="mx-auto flex w-full max-w-[1200px] flex-col gap-6">
        <div>
          <Button asChild className="text-primary hover:bg-surface-container-low cursor-pointer rounded-lg h-9 px-3" variant="ghost">
            <Link href="/" className="flex items-center gap-1.5 font-semibold">
              <Icon name="arrow_back" className="text-base" />
              Quay lại bảng tin
            </Link>
          </Button>
        </div>

        <article className="grid gap-6 grid-cols-1 md:grid-cols-12 items-start">
          {/* Main Column (Left) */}
          <div className="md:col-span-8 flex flex-col gap-6">
            {/* Poster Image */}
            {activity.posterUrl ? (
              <div className="w-full aspect-video rounded-2xl overflow-hidden bg-surface-container border border-outline-variant relative shadow-(--shadow-soft)">
                <Image
                  alt={`Poster ${activity.title}`}
                  className="object-cover"
                  fill
                  loading="eager"
                  src={activity.posterUrl}
                  unoptimized
                />
              </div>
            ) : null}

            {/* Content Header Card */}
            <div className="bg-surface-white rounded-2xl p-5 sm:p-6 border border-outline-variant shadow-(--shadow-soft) flex flex-col gap-3">
              <div className="flex flex-wrap items-center gap-2">
                {category && (
                  <span
                    className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold ${categoryChipClass(
                      getCategoryStyle(category ?? activity.categoryId).accent,
                    )}`}
                  >
                    <Icon name={getCategoryStyle(category ?? activity.categoryId).iconName} className="text-sm" />
                    {category.name}
                  </span>
                )}
                {personalRegistrationStatus === "attended" ? (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-success-surface px-3 py-1 text-xs font-semibold text-success">
                    <Icon name="task_alt" className="text-sm" />
                    Đã tham gia
                  </span>
                ) : null}
              </div>
              <h1 className="text-headline-lg-mobile md:text-headline-lg font-extrabold leading-tight text-on-surface">
                {activity.title}
              </h1>
              {activityTags.length > 0 && (
                <div className="flex flex-wrap gap-1.5 mt-1">
                  {activityTags.map((tag) => (
                    <span
                      className="bg-surface-container-low border border-outline-variant text-on-surface-variant px-3 py-1 rounded-full text-xs"
                      key={tag.id}
                    >
                      #{tag.name}
                    </span>
                  ))}
                </div>
              )}
            </div>

            {/* Description Card */}
            <div className="bg-surface-white rounded-2xl p-5 sm:p-6 border border-outline-variant shadow-(--shadow-soft)">
              <h2 className="text-title-md font-bold text-on-surface mb-3 flex items-center gap-2">
                <Icon name="edit_note" className="text-primary text-xl" />
                Mô tả hoạt động
              </h2>
              <div className="text-body-md text-on-surface-variant leading-relaxed whitespace-pre-line">
                {activity.description}
              </div>
            </div>

            {/* Info Grid Card */}
            <div className="bg-surface-white rounded-2xl p-5 sm:p-6 border border-outline-variant shadow-(--shadow-soft)">
              <h2 className="text-title-md font-bold text-on-surface mb-4 flex items-center gap-2">
                <Icon name="info" className="text-primary text-xl" />
                Thông tin chi tiết
              </h2>
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <MetaItem icon={<Icon name="calendar_today" className="text-primary text-xl" />} label="Thời gian bắt đầu">
                  {formatDateTime(activity.startTime)}
                </MetaItem>
                {activity.endTime && (
                  <MetaItem icon={<Icon name="event_busy" className="text-primary text-xl" />} label="Thời gian kết thúc">
                    {formatDateTime(activity.endTime)}
                  </MetaItem>
                )}
                <MetaItem icon={<Icon name="location_on" className="text-primary text-xl" />} label="Địa điểm">
                  {activity.location ?? modeLabel(activity.mode)}
                </MetaItem>
                {activity.registrationDeadline && (
                  <MetaItem icon={<Icon name="schedule" className="text-primary text-xl" />} label="Hạn đăng ký">
                    {formatDateTime(activity.registrationDeadline)}
                  </MetaItem>
                )}
                {activity.sourcePublishedAt ? (
                  <MetaItem icon={<Icon name="schedule_send" className="text-primary text-xl" />} label="Ngày đăng nguồn">
                    {formatDateTime(activity.sourcePublishedAt)}
                  </MetaItem>
                ) : (activity.sourceType && activity.sourceType !== "manual") || activity.sourceUrl ? (
                  <MetaItem icon={<Icon name="schedule_send" className="text-primary text-xl" />} label="Ngày đăng nguồn">
                    <span className="italic text-on-surface-variant/60 font-normal">Chưa bổ sung ngày đăng nguồn</span>
                  </MetaItem>
                ) : null}
              </div>
            </div>
          </div>

          {/* Sidebar Column (Right) */}
          <aside className="md:col-span-4 flex flex-col gap-6 lg:sticky lg:top-24 lg:h-fit">
            {/* Org Card */}
            <div className="bg-surface-white rounded-2xl p-5 border border-outline-variant shadow-(--shadow-soft) flex flex-col gap-3">
              <div className="flex flex-col gap-1">
                <span className="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant/80">
                  Đơn vị tổ chức
                </span>
                <div className="flex items-center gap-2.5 mt-1">
                  <span className="flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary/10 text-primary">
                    <Icon name="corporate_fare" className="text-xl" />
                  </span>
                  <h2 className="text-body-md font-bold text-on-surface">{organization?.name ?? "Đại học Thủ Dầu Một"}</h2>
                </div>
                {faculty && <p className="mt-1 text-xs text-on-surface-variant/80 pl-11.5">{faculty.name}</p>}
              </div>

              <div className="h-px bg-outline-variant/60 my-1" />

              <div className="flex items-center justify-between text-xs">
                <span className="text-on-surface-variant/80 font-medium">Hình thức tham gia:</span>
                <span className="font-bold text-primary-strong bg-surface-container px-2.5 py-1 rounded-full">
                  {modeLabel(activity.mode)}
                </span>
              </div>
            </div>

            {/* Action Buttons Card */}
            <RegistrationControls activity={activity} />

            {activity.status === "published" ? <EvidencePanel activityId={activity.id} /> : null}

            <div className="bg-surface-white rounded-2xl p-5 border border-outline-variant shadow-(--shadow-soft) flex flex-col gap-3">
              {activity.registrationUrl ? (
                <Button asChild className="w-full text-white text-sm font-semibold h-11 rounded-lg active:scale-[0.98] transition-all cursor-pointer" size="md">
                  <a href={activity.registrationUrl} rel="noreferrer" target="_blank" className="flex items-center justify-center gap-1.5">
                    <span>Mở link đăng ký</span>
                    <Icon name="open_in_new" className="text-base" />
                  </a>
                </Button>
              ) : (
                <Button className="w-full text-sm h-11 rounded-lg" disabled size="md">
                  Không có link đăng ký
                </Button>
              )}

              <SaveActivityButton activityId={activity.id} labelVisible />

              {activity.sourceUrl && (
                <Button asChild className="w-full text-sm font-semibold h-11 rounded-lg cursor-pointer" size="md" variant="outline">
                  <a href={activity.sourceUrl} rel="noreferrer" target="_blank" className="flex items-center justify-center gap-1">
                    <span>Xem nguồn gốc</span>
                    <Icon name="open_in_new" className="text-base" />
                  </a>
                </Button>
              )}
            </div>
          </aside>
        </article>
      </div>
    </AppShell>
  );
}

function MetaItem({
  children,
  icon,
  label,
}: {
  children: React.ReactNode;
  icon: React.ReactNode;
  label: string;
}) {
  return (
    <div className="flex items-start gap-2.5">
      <span className="mt-0.5">{icon}</span>
      <div className="flex flex-col gap-1 min-w-0">
        <span className="text-xs text-on-surface-variant/70 font-semibold uppercase leading-none tracking-wide">{label}</span>
        <span className="font-semibold text-body-md text-on-surface leading-snug wrap-break-word">{children}</span>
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
