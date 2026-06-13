import Link from "next/link";
import Image from "next/image";
import { SaveActivityButton } from "@/components/activity/save-activity-button";
import { SavedActivityActions } from "@/components/activity/saved-activity-actions";
import { getRegistrationStatus } from "@/lib/activity-filters";
import { categoryChipClass, categoryCoverClass, getCategoryStyle } from "@/lib/category-style";
import { formatDateTime } from "@/lib/date-format";
import { Icon } from "@/components/ui/icon";
import type { Activity, ActivityCategory, Organization, RegistrationStatus } from "@/lib/types";

type ActivityCardProps = {
  activity: Activity;
  organization?: Organization;
  category?: ActivityCategory;
  isSelected?: boolean;
  onSelect?: (id: string) => void;
  personalRegistrationStatus?: RegistrationStatus | null;
  showSavedActions?: boolean;
};

export function ActivityCard({
  activity,
  organization,
  category,
  isSelected = false,
  onSelect,
  personalRegistrationStatus = null,
  showSavedActions = false,
}: ActivityCardProps) {
  const status = getRegistrationStatus(activity.registrationDeadline);
  const isDeadlineUrgent = status.variant === "warning";
  const isClosed = status.id === "closed";

  const handleClick = (event: React.MouseEvent) => {
    if (onSelect && window.innerWidth >= 1536) {
      event.preventDefault();
      onSelect(activity.id);
    }
  };

  const categoryStyle = getCategoryStyle(category ?? activity.categoryId);

  return (
    <article
      className={`relative overflow-hidden rounded-2xl border transition-all duration-200 group ${
        isSelected
          ? "border-primary/60 bg-surface-container-low/60 shadow-(--shadow-lift)"
          : "border-outline-variant bg-surface-white hover:border-primary/40 hover:-translate-y-0.5 hover:shadow-(--shadow-lift) shadow-(--shadow-soft)"
      } ${isClosed ? "opacity-80" : ""}`}
    >
      <Link
        href={`/activities/${activity.slug}`}
        onClick={handleClick}
        className="block p-3 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-primary focus-visible:ring-offset-2"
        aria-label={`Xem chi tiết ${activity.title}`}
      >
        <div className="flex flex-col sm:flex-row gap-4">
          {/* Cover — category-tinted, consistent thumbnail (no baked-text crop) */}
          <div
            className={`relative w-full sm:w-48 h-36 sm:h-auto sm:min-h-34 rounded-xl shrink-0 overflow-hidden bg-linear-to-br ${categoryCoverClass(
              categoryStyle.accent,
            )} ${isClosed ? "grayscale" : ""}`}
          >
            {activity.posterUrl ? (
              <Image
                alt={`Poster ${activity.title}`}
                className="absolute inset-0 z-10 h-full w-full object-cover"
                height={288}
                onError={(event) => {
                  event.currentTarget.style.display = "none";
                }}
                sizes="(min-width: 640px) 12rem, 100vw"
                src={activity.posterUrl}
                unoptimized
                width={384}
              />
            ) : null}
            <div className="tradau-motif absolute inset-0 opacity-[0.18] bg-position-[right_-8px_bottom_-8px] bg-size-[88px_88px]" />
            <div className="flex h-full w-full items-center justify-center">
              <Icon name={categoryStyle.iconName} className="text-5xl opacity-80" />
            </div>
            {/* Closed overlay — clarifies the grayscale state */}
            {isClosed && (
              <div className="absolute inset-0 z-30 flex items-center justify-center bg-on-surface/35">
                <span className="inline-flex items-center gap-1 rounded-full bg-surface-white/95 px-3 py-1 text-[11px] font-bold text-on-surface shadow-sm">
                  <Icon name="event_busy" className="text-sm shrink-0" />
                  Đã đóng đăng ký
                </span>
              </div>
            )}
          </div>

          {/* Content Area */}
          <div className="grow flex flex-col justify-between min-w-0 py-1 pr-1">
            <div>
              {/* Status row */}
              <div className="flex justify-between items-start mb-2 gap-2 pr-10">
                <div className="flex flex-wrap gap-2 items-center">
                  <span
                    className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold ${
                      status.id === "closingSoon"
                        ? "bg-warning-surface text-warning"
                        : status.id === "closed"
                        ? "bg-coral-surface text-coral"
                        : "bg-success-surface text-success"
                    }`}
                  >
                    <span className={`size-1.5 rounded-full ${
                      status.id === "closingSoon" ? "bg-warning" : status.id === "closed" ? "bg-coral" : "bg-success"
                    }`} />
                    {status.label}
                  </span>

                  {category && (
                    <span
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[11px] font-semibold ${categoryChipClass(
                        categoryStyle.accent,
                      )}`}
                    >
                      <Icon name={categoryStyle.iconName} className="text-[14px] shrink-0" />
                      {category.name === "Hội thảo & Tọa đàm" ? "Hội thảo" : category.name}
                    </span>
                  )}

                  {personalRegistrationStatus === "registered" ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-primary/10 text-[11px] font-semibold text-primary">
                      <Icon name="how_to_reg" className="text-[14px] shrink-0" />
                      Đã đăng ký
                    </span>
                  ) : null}

                  {personalRegistrationStatus === "attended" ? (
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-success-surface text-[11px] font-semibold text-success">
                      <Icon name="task_alt" className="text-[14px] shrink-0" />
                      Đã tham gia
                    </span>
                  ) : null}
                </div>
              </div>

              {/* Title */}
              <h3 className="text-title-md font-bold text-on-surface mb-2 group-hover:text-primary transition-colors line-clamp-2 leading-snug">
                {activity.title}
              </h3>

              {/* Organization */}
              <div className="mt-2 text-body-sm text-on-surface-variant flex items-center gap-2">
                <Icon name="corporate_fare" className="text-base text-primary/70 shrink-0" />
                <span className="truncate">{organization?.name ?? "Đại học Thủ Dầu Một"}</span>
              </div>
            </div>

            {/* Metadata Block */}
            <div className="mt-3 flex flex-col gap-1.5">
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1">
                <span className="text-body-sm text-on-surface-variant flex items-center gap-2 min-w-0">
                  <Icon name="calendar_today" className="text-base text-on-surface-variant/70 shrink-0" />
                  <span className="truncate">{formatDateTime(activity.startTime)}</span>
                </span>
                <span className="text-body-sm text-on-surface-variant flex items-center gap-2 min-w-0">
                  <Icon name="location_on" className="text-base text-on-surface-variant/70 shrink-0" />
                  <span className="truncate">{activity.location ?? modeLabel(activity.mode)}</span>
                </span>
              </div>

              {activity.registrationDeadline && (
                <div className="min-w-0">
                  {isDeadlineUrgent ? (
                    <span className="text-body-sm text-coral font-semibold flex items-center gap-2">
                      <Icon name="warning" className="text-base text-coral shrink-0" />
                      <span className="truncate">Đóng đơn: {formatDateTime(activity.registrationDeadline)}</span>
                    </span>
                  ) : (
                    <span className="text-body-sm text-on-surface-variant flex items-center gap-2">
                      <Icon name="schedule" className="text-base text-on-surface-variant/70 shrink-0" />
                      <span className="truncate">Hạn đăng ký: {formatDateTime(activity.registrationDeadline)}</span>
                    </span>
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      </Link>

      <div className="absolute top-4 right-4 z-20">
        <SaveActivityButton activityId={activity.id} compact />
      </div>

      {showSavedActions && (
        <div className="px-3 pb-3 relative z-20">
          <SavedActivityActions
            activity={activity}
            registrationStatus={personalRegistrationStatus}
          />
        </div>
      )}
    </article>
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
