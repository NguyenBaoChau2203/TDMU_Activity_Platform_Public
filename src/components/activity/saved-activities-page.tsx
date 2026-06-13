"use client";

import { useMemo } from "react";
import Link from "next/link";
import type { Route } from "next";
import { ActivityCard } from "@/components/activity/activity-card";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { useAppData } from "@/components/providers/app-data-provider";
import { getCategoryById, getOrganizationById } from "@/data/activities";
import { isLocalDemoSession, type AuthUser } from "@/lib/auth";
import type { Activity } from "@/lib/types";
import { Icon } from "@/components/ui/icon";

type SavedActivitiesPageProps = {
  allPublicActivities?: Activity[];
  initialActivities: Activity[];
  initialMessage: string;
  initialUser: AuthUser | null;
};

export function SavedActivitiesPage({
  allPublicActivities = [],
  initialActivities,
  initialUser,
}: SavedActivitiesPageProps) {
  const { activities, categories, organizations, savedActivityIds, registrations, session } = useAppData();
  const activeSession = session ?? initialUser;
  const demoMode = activeSession ? isLocalDemoSession(activeSession) : false;
  const productionActivityById = new Map(initialActivities.map((activity) => [activity.id, activity]));

  // Build a combined lookup for demo mode: seed/local activities + Supabase public activities.
  // This lets demo-session users see Supabase-sourced activities they bookmarked on the feed.
  const demoActivityLookup = useMemo(() => {
    if (!demoMode) return new Map<string, Activity>();
    const map = new Map<string, Activity>();
    for (const a of allPublicActivities) map.set(a.id, a);
    for (const a of activities) map.set(a.id, a); // local/seed overrides if same id
    return map;
  }, [activities, allPublicActivities, demoMode]);

  const savedActivities = demoMode
    ? savedActivityIds
        .map((activityId) => demoActivityLookup.get(activityId))
        .filter((activity): activity is Activity => Boolean(activity))
    : savedActivityIds
        .map((activityId) => productionActivityById.get(activityId))
        .filter((activity): activity is Activity => Boolean(activity));

  const message = "Danh sách hoạt động bạn đã lưu để xem lại sau.";

  const personalRegistrationStatusByActivityId = useMemo(
    () => new Map(registrations.map((registration) => [registration.activityId, registration.status])),
    [registrations],
  );

  return (
    <AppShell>
      <div className="mx-auto flex w-full max-w-[1000px] flex-col gap-6 py-4">
        <header className="flex flex-col gap-4 border-b border-outline-variant/60 pb-5 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <div className="flex items-center gap-2.5">
              <span className="flex size-9 items-center justify-center rounded-xl bg-primary/10 text-primary shrink-0">
                <Icon name="bookmark" className="text-xl" style={{ fontVariationSettings: "'FILL' 1" }} />
              </span>
              <h1 className="text-headline-lg-mobile font-extrabold tracking-tight text-on-surface">Hoạt động đã lưu</h1>
            </div>
            {message ? (
              <p className="mt-2 text-xs leading-relaxed text-on-surface-variant/80">{message}</p>
            ) : null}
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
              <h2 className="text-body-md font-bold text-on-surface">Cần đăng nhập để lưu hoạt động</h2>
              <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-on-surface-variant/80">
                Bạn vẫn có thể khám phá bảng tin, nhưng việc lưu hoạt động là cá nhân nên cần tài khoản sinh viên.
              </p>
            </div>
            <Button asChild className="cursor-pointer h-10 px-5 rounded-lg font-semibold active:scale-[0.98]">
              <Link href={"/login?next=/saved" as Route}>Đăng nhập ngay</Link>
            </Button>
          </section>
        ) : savedActivities.length > 0 ? (
          <div className="grid grid-cols-1 gap-3.5">
            {savedActivities.map((activity) => (
              <ActivityCard
                activity={activity}
                category={getCategoryById(activity.categoryId, categories)}
                key={activity.id}
                organization={getOrganizationById(activity.organizationId, organizations)}
                personalRegistrationStatus={personalRegistrationStatusByActivityId.get(activity.id) ?? null}
                showSavedActions={true}
              />
            ))}
          </div>
        ) : (
          <section className="tradau-motif rounded-2xl border border-dashed border-primary/25 bg-surface-container-low/70 p-12 text-center flex flex-col items-center gap-4">
            <div className="flex size-16 items-center justify-center rounded-full bg-surface-white text-primary shadow-[0_4px_16px_rgba(0,85,165,0.08)]">
              <Icon name="bookmark" className="text-3xl" />
            </div>
            <div>
              <h2 className="text-body-md font-bold text-on-surface">Chưa có hoạt động đã lưu</h2>
              <p className="mx-auto mt-1 max-w-md text-xs leading-relaxed text-on-surface-variant/85">
                Nhấp vào biểu tượng bookmark trên thẻ hoạt động hoặc trang chi tiết để lưu và xem lại sau.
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

