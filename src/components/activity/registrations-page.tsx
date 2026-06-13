"use client";

import Link from "next/link";
import type { Route } from "next";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { useAppData } from "@/components/providers/app-data-provider";
import { getOrganizationById } from "@/data/activities";
import { isLocalDemoSession, type AuthUser } from "@/lib/auth";
import { registrationStatusLabel } from "@/lib/registration-status";
import { formatDateTime } from "@/lib/date-format";
import type { Activity, Registration } from "@/lib/types";
import type { RegistrationWithActivity } from "@/lib/server/registration-loader";
import { Icon } from "@/components/ui/icon";

type RegistrationsPageProps = {
  initialItems: RegistrationWithActivity[];
  initialMessage: string;
  initialUser: AuthUser | null;
};

export function RegistrationsPage({ initialItems, initialUser }: RegistrationsPageProps) {
  const { activities, organizations, registrations, session } = useAppData();
  const activeSession = session ?? initialUser;
  const demoMode = activeSession ? isLocalDemoSession(activeSession) : false;

  const items: RegistrationWithActivity[] = demoMode
    ? buildDemoItems(registrations, activities)
    : initialItems;

  return (
    <AppShell>
      <div className="mx-auto flex w-full max-w-[1000px] flex-col gap-6 py-4">
        <header className="flex flex-col gap-4 border-b border-outline-variant/60 pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary shrink-0">
                <Icon name="how_to_reg" className="text-xl" style={{ fontVariationSettings: "'FILL' 1" }} />
              </span>
              <h1 className="text-headline-lg-mobile font-extrabold tracking-tight text-on-surface">
                Hoạt động đã đăng ký
              </h1>
            </div>
            <p className="mt-2 text-xs leading-relaxed text-on-surface-variant/80">
              Danh sách hoạt động bạn đã đăng ký và trạng thái cá nhân của từng hoạt động.
            </p>
          </div>
          <Button asChild size="sm" variant="outline" className="cursor-pointer h-9 px-4 rounded-lg font-semibold active:scale-[0.98]">
            <Link href={"/" as Route} className="flex items-center gap-1">
              <Icon name="explore" className="text-lg" />
              <span>Khám phá thêm</span>
            </Link>
          </Button>
        </header>

        {!activeSession ? (
          <section className="tradau-motif rounded-2xl border border-outline-variant bg-surface-white p-10 text-center shadow-(--shadow-soft) flex flex-col items-center gap-4">
            <div className="flex size-14 items-center justify-center rounded-full bg-primary/10 text-primary">
              <Icon name="info" className="text-2xl" />
            </div>
            <div>
              <h2 className="text-body-md font-bold text-on-surface">Cần đăng nhập để xem đăng ký</h2>
              <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-on-surface-variant/80">
                Việc đăng ký hoạt động là cá nhân nên cần tài khoản sinh viên TDMU.
              </p>
            </div>
            <Button asChild className="cursor-pointer h-10 px-5 rounded-lg font-semibold active:scale-[0.98]">
              <Link href={"/login?next=/registrations" as Route}>Đăng nhập ngay</Link>
            </Button>
          </section>
        ) : items.length > 0 ? (
          <div className="grid grid-cols-1 gap-3.5">
            {items.map(({ activity, registration }) => (
              <RegistrationItem
                activity={activity}
                key={registration.id}
                organizations={organizations}
                registration={registration}
              />
            ))}
          </div>
        ) : (
          <section className="tradau-motif rounded-2xl border border-dashed border-primary/25 bg-surface-container-low/70 p-12 text-center flex flex-col items-center gap-4">
            <div className="flex size-16 items-center justify-center rounded-full bg-surface-white text-primary shadow-[0_4px_16px_rgba(0,85,165,0.08)]">
              <Icon name="how_to_reg" className="text-3xl" />
            </div>
            <div>
              <h2 className="text-body-md font-bold text-on-surface">Bạn chưa đăng ký hoạt động nào</h2>
              <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-on-surface-variant/85">
                Mở một hoạt động trong bảng tin và nhấn Đăng ký để theo dõi tại đây.
              </p>
            </div>
            <Button asChild className="cursor-pointer h-10 px-5 rounded-lg font-semibold active:scale-[0.98]">
              <Link href={"/" as Route}>Về trang khám phá</Link>
            </Button>
          </section>
        )}
      </div>
    </AppShell>
  );
}

function RegistrationItem({
  activity,
  organizations,
  registration,
}: {
  activity: Activity | null;
  organizations: ReturnType<typeof useAppData>["organizations"];
  registration: Registration;
}) {
  const organization = activity ? getOrganizationById(activity.organizationId, organizations) : undefined;
  const status = registration.status;
  const statusClass =
    status === "attended"
      ? "bg-success/10 text-success"
      : status === "cancelled"
        ? "bg-surface-container text-on-surface-variant"
        : "bg-primary/10 text-primary";

  return (
    <article className="flex flex-col gap-3 rounded-2xl border border-outline-variant bg-surface-white p-4 shadow-(--shadow-soft) sm:flex-row sm:items-center sm:justify-between">
      <div className="min-w-0">
        <div className="flex items-center gap-2">
          <span className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-bold ${statusClass}`}>
            {registrationStatusLabel(status)}
          </span>
        </div>
        <h2 className="mt-2 text-body-md font-bold text-on-surface">
          {activity ? activity.title : "Hoạt động không còn hiển thị"}
        </h2>
        {organization ? (
          <p className="mt-0.5 text-xs text-on-surface-variant/80">{organization.name}</p>
        ) : null}
        {activity ? (
          <p className="mt-1 text-xs text-on-surface-variant/70">
            <Icon name="calendar_today" className="text-sm mr-1 align-text-bottom" />
            {formatDateTime(activity.startTime)}
          </p>
        ) : null}
      </div>
      {activity ? (
        <Button asChild size="sm" variant="outline" className="shrink-0 cursor-pointer h-9 px-4 rounded-lg font-semibold">
          <Link href={`/activities/${activity.slug}` as Route} className="flex items-center gap-1">
            <span>Xem chi tiết</span>
            <Icon name="arrow_forward" className="text-base" />
          </Link>
        </Button>
      ) : null}
    </article>
  );
}

function buildDemoItems(registrations: Registration[], activities: Activity[]): RegistrationWithActivity[] {
  const activityById = new Map(activities.map((activity) => [activity.id, activity]));

  return registrations.map((registration) => ({
    registration,
    activity: activityById.get(registration.activityId) ?? null,
  }));
}
