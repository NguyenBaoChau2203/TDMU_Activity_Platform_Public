"use client";

import Link from "next/link";
import type { Route } from "next";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import {
  deleteDraftAdminActivityAction,
  publishAdminActivityAction,
  unpublishAdminActivityAction,
} from "@/app/admin/actions";
import { AdminGuard } from "@/components/admin/admin-guard";
import { AppShell } from "@/components/layout/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { useAppData } from "@/components/providers/app-data-provider";
import { getCategoryById, getOrganizationById } from "@/data/activities";
import { getRegistrationStatus } from "@/lib/activity-filters";
import { sortActivitiesBySourceDate } from "@/lib/activity-sorting";
import { formatDateTime } from "@/lib/date-format";
import type { AdminDashboardProductionData } from "@/lib/server/admin-activity-loader";
import type { Activity, ActivityStatus, Organization } from "@/lib/types";
import { Icon } from "@/components/ui/icon";

const statusLabels: Record<ActivityStatus, string> = {
  draft: "Bản nháp",
  pending: "Chờ duyệt",
  published: "Đã xuất bản",
  expired: "Đã kết thúc",
};

const statusCardStyles: Record<ActivityStatus, { icon: string; tint: string; iconColor: string }> = {
  draft: { icon: "edit_note", tint: "bg-surface-container", iconColor: "text-on-surface-variant" },
  pending: { icon: "schedule", tint: "bg-warning-surface", iconColor: "text-warning" },
  published: { icon: "check_circle", tint: "bg-success-surface", iconColor: "text-success" },
  expired: { icon: "event_busy", tint: "bg-coral-surface", iconColor: "text-coral" },
};

export function AdminDashboard({
  productionData,
}: {
  productionData: AdminDashboardProductionData;
}) {
  const router = useRouter();
  const { activities, categories, deleteDraftActivity, organizations, updateActivityStatus } = useAppData();
  const [message, setMessage] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [pendingActivityId, setPendingActivityId] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const isProduction = productionData.status.mode === "production";
  const runtimeActivities = isProduction ? productionData.activities : activities;
  const runtimeCategories = isProduction ? productionData.taxonomy.categories : categories;
  const runtimeOrganizations = isProduction ? productionData.taxonomy.organizations : organizations;
  const sortedActivities = sortActivitiesBySourceDate(runtimeActivities);
  const counts = {
    draft: runtimeActivities.filter((activity) => activity.status === "draft").length,
    pending: runtimeActivities.filter((activity) => activity.status === "pending").length,
    published: runtimeActivities.filter((activity) => activity.status === "published").length,
    expired: runtimeActivities.filter((activity) => activity.status === "expired").length,
  };
  const deadlineAttentionActivities = sortedActivities
    .map((activity) => ({
      activity,
      registrationStatus: getRegistrationStatus(activity.registrationDeadline),
    }))
    .filter(
      ({ activity, registrationStatus }) =>
        activity.status === "published" &&
        Boolean(activity.registrationDeadline) &&
        (registrationStatus.id === "closed" || registrationStatus.id === "closingSoon"),
    )
    .sort((a, b) => {
      if (a.registrationStatus.id !== b.registrationStatus.id) {
        return a.registrationStatus.id === "closed" ? -1 : 1;
      }

      return (
        new Date(a.activity.registrationDeadline ?? a.activity.startTime).getTime() -
        new Date(b.activity.registrationDeadline ?? b.activity.startTime).getTime()
      );
    });

  function handleStatusChange(activityId: string, status: Extract<ActivityStatus, "draft" | "published">) {
    if (!isProduction) {
      updateActivityStatus(activityId, status);
      return;
    }

    setPendingActivityId(activityId);
    setMessage(null);
    startTransition(async () => {
      const result =
        status === "published"
          ? await publishAdminActivityAction(activityId)
          : await unpublishAdminActivityAction(activityId);

      setPendingActivityId(null);
      setMessage({
        tone: result.ok ? "success" : "error",
        text: result.message,
      });

      if (result.ok) {
        router.refresh();
      }
    });
  }

  function handleDeleteDraft(activity: Activity) {
    if (activity.status !== "draft") {
      setMessage({
        tone: "error",
        text: "Chỉ có thể xóa hoạt động đang ở trạng thái bản nháp.",
      });
      return;
    }

    const confirmed = window.confirm(
      `Xóa bản nháp "${activity.title}"? Thao tác này không thể hoàn tác.`,
    );

    if (!confirmed) {
      return;
    }

    if (!isProduction) {
      const result = deleteDraftActivity(activity.id);
      setMessage({
        tone: result.ok ? "success" : "error",
        text: result.message,
      });
      return;
    }

    setPendingActivityId(activity.id);
    setMessage(null);
    startTransition(async () => {
      const result = await deleteDraftAdminActivityAction(activity.id);

      setPendingActivityId(null);
      setMessage({
        tone: result.ok ? "success" : "error",
        text: result.message,
      });

      if (result.ok) {
        router.refresh();
      }
    });
  }

  return (
    <AppShell>
      <AdminGuard productionStatus={productionData.status}>
        <div className="w-full space-y-6 py-2">
          {/* Header */}
          <div className="flex flex-col gap-4 border-b border-outline-variant/60 pb-5 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-headline-lg-mobile font-extrabold tracking-tight text-on-surface">Quản trị hoạt động</h1>
              <p className="mt-1 text-xs text-on-surface-variant/80 max-w-2xl leading-relaxed">
                {isProduction
                  ? "Bảng quản lý hoạt động dành cho quản trị viên. Mọi thay đổi sẽ cập nhật trực tiếp lên hệ thống."
                  : "Bản dùng thử lưu cục bộ trên trình duyệt. Mọi thao tác chỉ thay đổi dữ liệu thử nghiệm."}
              </p>
            </div>
            <div className="grid grid-cols-2 gap-2 sm:flex sm:flex-row">
              <Button asChild variant="outline" size="sm" className="h-auto min-h-9 rounded-lg px-3 py-2 cursor-pointer active:scale-[0.98]">
                <Link href={"/admin/categories" as Route} className="flex min-w-0 items-center justify-center gap-1 text-center text-xs font-semibold leading-tight">
                  <Icon name="filter_alt" className="text-base" />
                  <span>Bộ lọc</span>
                </Link>
              </Button>
              <Button asChild variant="outline" size="sm" className="h-auto min-h-9 rounded-lg px-3 py-2 cursor-pointer active:scale-[0.98]">
                <Link href={"/admin/organizations" as Route} className="flex min-w-0 items-center justify-center gap-1 text-center text-xs font-semibold leading-tight">
                  <Icon name="corporate_fare" className="text-base" />
                  <span>Đơn vị tổ chức</span>
                </Link>
              </Button>
              <Button asChild variant="outline" size="sm" className="h-auto min-h-9 rounded-lg px-3 py-2 cursor-pointer active:scale-[0.98]">
                <Link href={"/admin/fanpages" as Route} className="flex min-w-0 items-center justify-center gap-1 text-center text-xs font-semibold leading-tight">
                  <Icon name="share" className="text-base" />
                  <span>Fanpage chính thức</span>
                </Link>
              </Button>
              <Button asChild variant="outline" size="sm" className="h-auto min-h-9 rounded-lg px-3 py-2 cursor-pointer active:scale-[0.98]">
                <Link href={"/admin/evidence" as Route} className="flex min-w-0 items-center justify-center gap-1 text-center text-xs font-semibold leading-tight">
                  <Icon name="pending_actions" className="text-base" />
                  <span>Review minh chứng</span>
                </Link>
              </Button>
              <Button asChild variant="outline" size="sm" className="h-auto min-h-9 rounded-lg px-3 py-2 cursor-pointer active:scale-[0.98]">
                <Link href={"/admin/imports/new" as Route} className="flex min-w-0 items-center justify-center gap-1 text-center text-xs font-semibold leading-tight">
                  <Icon name="content_paste" className="text-base" />
                  <span>Lọc bài fanpage</span>
                </Link>
              </Button>
              <Button asChild size="sm" className="h-auto min-h-9 rounded-lg px-3 py-2 cursor-pointer active:scale-[0.98]">
                <Link href={"/admin/activities/new" as Route} className="flex min-w-0 items-center justify-center gap-1 text-center text-xs font-semibold leading-tight">
                  <Icon name="add" className="text-base" />
                  <span>Tạo hoạt động</span>
                </Link>
              </Button>
            </div>
          </div>

          <ModeBanner status={productionData.status} />

          {message ? (
            <div
              className={`rounded-xl border px-4 py-3 text-xs font-semibold flex items-center gap-2 ${
                message.tone === "success"
                  ? "border-success/20 bg-success/10 text-success"
                  : "border-error/20 bg-error/10 text-error"
              }`}
            >
              <Icon name={message.tone === "success" ? "check_circle" : "error"} className="text-lg" />
              <span>{message.text}</span>
            </div>
          ) : null}

          {/* Stats metrics */}
          <div className="grid gap-4 grid-cols-2 sm:grid-cols-4">
            {Object.entries(counts).map(([status, count]) => {
              const cardStyle = statusCardStyles[status as ActivityStatus];
              return (
                <div className="rounded-2xl border border-outline-variant bg-surface-white p-4 shadow-(--shadow-soft) flex items-center gap-3" key={status}>
                  <span className={`flex size-11 shrink-0 items-center justify-center rounded-xl ${cardStyle.tint} ${cardStyle.iconColor}`}>
                    <Icon name={cardStyle.icon} className="text-xl" />
                  </span>
                  <div className="min-w-0">
                    <p className="text-3xl font-extrabold tabular-nums text-on-surface leading-none">{count}</p>
                    <p className="mt-1 text-[11px] font-semibold text-on-surface-variant/80 truncate">
                      {statusLabels[status as ActivityStatus]}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>

          <DeadlineAttentionPanel
            isPending={isPending}
            items={deadlineAttentionActivities}
            onUnpublish={(activityId) => handleStatusChange(activityId, "draft")}
            organizations={runtimeOrganizations}
            pendingActivityId={pendingActivityId}
          />

          {/* Activity Table */}
          <div className="overflow-hidden rounded-2xl border border-outline-variant bg-surface-white shadow-(--shadow-soft)">
            <div className="hidden grid-cols-[1fr_130px_130px_260px] gap-4 border-b border-outline-variant/60 bg-surface-container-low px-4 py-3 text-xs font-bold uppercase tracking-wider text-on-surface-variant/90 md:grid">
              <span>Hoạt động</span>
              <span>Trạng thái</span>
              <span>Thời gian</span>
              <span>Thao tác</span>
            </div>
            <div className="divide-y divide-outline-variant/60">
              {sortedActivities.map((activity) => {
                const organization = getOrganizationById(activity.organizationId, runtimeOrganizations);
                const category = getCategoryById(activity.categoryId, runtimeCategories);
                const isPublic = activity.status === "published";
                const rowPending = isPending && pendingActivityId === activity.id;

                return (
                  <div
                    className="grid gap-3 px-4 py-4 md:grid-cols-[1fr_130px_130px_260px] md:items-center hover:bg-surface-container-low/20 transition-colors"
                    key={activity.id}
                  >
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-1.5">
                        {category ? (
                          <span className="bg-surface-container px-2 py-0.5 rounded text-[10px] text-primary font-semibold">
                            {category.name}
                          </span>
                        ) : null}
                        <span className="text-xs text-on-surface-variant/80 font-semibold">{organization?.name ?? "TDMU"}</span>
                      </div>
                      <p className="mt-1.5 line-clamp-1 text-sm font-bold text-on-surface">
                        {activity.title}
                      </p>
                      {activity.sourcePublishedAt ? (
                        <p className="mt-0.5 truncate text-[11px] text-on-surface-variant/80">
                          Nguồn: {formatDateTime(activity.sourcePublishedAt)}
                        </p>
                      ) : (activity.sourceType && activity.sourceType !== "manual") || activity.sourceUrl ? (
                        <p className="mt-0.5 truncate text-[11px] text-on-surface-variant/80 italic">
                          Chưa bổ sung ngày đăng nguồn
                        </p>
                      ) : null}
                      {activity.sourceUrl ? (
                        <p className="mt-0.5 truncate text-[10px] text-on-surface-variant/70 font-mono">{activity.sourceUrl}</p>
                      ) : null}
                    </div>
                    <div>
                      <Badge
                        variant={isPublic ? "success" : "outline"}
                        className="rounded-full px-2.5 py-1 text-[11px] font-semibold"
                      >
                        {statusLabels[activity.status]}
                      </Badge>
                    </div>
                    <div className="text-xs text-on-surface-variant font-semibold">{formatDateTime(activity.startTime)}</div>
                    <div className="flex flex-wrap gap-2">
                      <Button asChild size="sm" variant="outline" className="rounded-lg h-8 px-2.5 cursor-pointer active:scale-[0.98]">
                        <Link href={`/admin/activities/${activity.id}/edit` as Route} className="flex items-center gap-1 font-semibold text-xs">
                          <Icon name="edit_note" className="text-base" />
                          <span>Sửa</span>
                        </Link>
                      </Button>
                      {activity.status === "draft" ? (
                        <Button
                          disabled={rowPending}
                          onClick={() => handleDeleteDraft(activity)}
                          size="sm"
                          variant="outline"
                          type="button"
                          aria-label={`Xóa bản nháp ${activity.title}`}
                          className="rounded-lg h-8 px-2.5 cursor-pointer active:scale-[0.98] text-coral hover:border-coral/40 hover:bg-coral-surface hover:text-coral"
                        >
                          <Icon name="delete" className="text-base mr-1" />
                          <span>Xóa</span>
                        </Button>
                      ) : null}
                      {isPublic ? (
                        <Button
                          disabled={rowPending}
                          onClick={() => handleStatusChange(activity.id, "draft")}
                          size="sm"
                          variant="outline"
                          type="button"
                          aria-label="Unpublish"
                          className="rounded-lg h-8 px-2.5 cursor-pointer active:scale-[0.98] text-on-surface-variant hover:text-coral hover:border-coral/40"
                        >
                          <Icon name="visibility_off" className="text-base mr-1" />
                          <span>Gỡ bỏ</span>
                        </Button>
                      ) : (
                        <Button
                          disabled={rowPending}
                          onClick={() => handleStatusChange(activity.id, "published")}
                          size="sm"
                          type="button"
                          aria-label="Publish"
                          className="rounded-lg h-8 px-2.5 cursor-pointer active:scale-[0.98]"
                        >
                          <Icon name="visibility" className="text-base mr-1" />
                          <span>Đăng bài</span>
                        </Button>
                      )}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </AdminGuard>
    </AppShell>
  );
}

type DeadlineAttentionItem = {
  activity: Activity;
  registrationStatus: ReturnType<typeof getRegistrationStatus>;
};

function DeadlineAttentionPanel({
  isPending,
  items,
  onUnpublish,
  organizations,
  pendingActivityId,
}: {
  isPending: boolean;
  items: DeadlineAttentionItem[];
  onUnpublish: (activityId: string) => void;
  organizations: Organization[];
  pendingActivityId: string | null;
}) {
  if (items.length === 0) {
    return null;
  }

  return (
    <section className="rounded-2xl border border-warning/25 bg-warning-surface/70 p-4 shadow-(--shadow-soft)">
      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="flex items-center gap-2 text-sm font-bold text-on-surface">
            <Icon name="notification_important" className="text-warning text-lg" />
            Cần xử lý hạn đăng ký
          </h2>
          <p className="mt-1 text-xs leading-relaxed text-on-surface-variant">
            Các hoạt động đã đóng hoặc sắp đóng đăng ký nên được kiểm tra nguồn, cập nhật hạn, hoặc gỡ khỏi bảng tin nếu không còn nhận đăng ký.
          </p>
        </div>
        <Badge className="w-fit rounded-full px-2.5 py-1 text-[11px] font-semibold" variant="warning">
          {items.length} hoạt động
        </Badge>
      </div>

      <div className="mt-3 grid gap-2">
        {items.slice(0, 4).map(({ activity, registrationStatus }) => {
          const organization = getOrganizationById(activity.organizationId, organizations);
          const isClosed = registrationStatus.id === "closed";
          const rowPending = isPending && pendingActivityId === activity.id;

          return (
            <div
              className="grid gap-3 rounded-xl border border-warning/20 bg-surface-white/80 p-3 md:grid-cols-[1fr_auto] md:items-center"
              key={activity.id}
            >
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-1.5">
                  <Badge
                    className="rounded-full px-2 py-0.5 text-[10px] font-semibold"
                    variant={isClosed ? "coral" : "warning"}
                  >
                    {isClosed ? "Đã đóng đăng ký" : "Sắp đóng đăng ký"}
                  </Badge>
                  <span className="text-[11px] font-semibold text-on-surface-variant/80">
                    {organization?.name ?? "TDMU"}
                  </span>
                </div>
                <p className="mt-1 line-clamp-1 text-sm font-bold text-on-surface">{activity.title}</p>
                <p className="mt-0.5 text-[11px] text-on-surface-variant/80">
                  Hạn đăng ký:{" "}
                  <span className="font-semibold">
                    {activity.registrationDeadline ? formatDateTime(activity.registrationDeadline) : "Chưa công bố"}
                  </span>
                </p>
              </div>

              <div className="flex flex-wrap gap-2">
                <Button asChild className="h-8 rounded-lg px-2.5 text-xs font-semibold" size="sm" variant="outline">
                  <Link href={`/admin/activities/${activity.id}/edit` as Route}>
                    <Icon name="edit_note" className="mr-1 text-base" />
                    Cập nhật
                  </Link>
                </Button>
                {isClosed ? (
                  <Button
                    className="h-8 rounded-lg px-2.5 text-xs font-semibold"
                    disabled={rowPending}
                    onClick={() => onUnpublish(activity.id)}
                    size="sm"
                    type="button"
                    variant="outline"
                  >
                    <Icon name="visibility_off" className="mr-1 text-base" />
                    Gỡ khỏi bảng tin
                  </Button>
                ) : null}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}

function ModeBanner({ status }: { status: AdminDashboardProductionData["status"] }) {
  if (status.mode === "production") {
    return (
      <div className="rounded-xl border border-success/20 bg-success/10 p-4 text-xs text-success-foreground flex gap-3 shadow-xs">
        <Icon name="database" className="text-success text-xl shrink-0 mt-0.5" />
        <div>
          <div className="font-bold text-success">Đang kết nối hệ thống</div>
          <p className="mt-1 text-on-surface-variant leading-relaxed">
            Đang hoạt động với tài khoản quản trị <span className="font-semibold text-on-surface">{status.actor.email}</span> (quyền {status.actor.role}). Mọi cập nhật trạng thái sẽ thay đổi dữ liệu thực tế.
          </p>
        </div>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-warning/20 bg-warning/10 p-4 text-xs text-warning-foreground flex gap-3 shadow-xs">
      <Icon name="info" className="text-warning text-xl shrink-0 mt-0.5" />
      <div>
        <div className="font-bold text-secondary text-xs uppercase tracking-wide">Bản dùng thử</div>
        <p className="mt-1 text-on-surface-variant leading-relaxed">
          {status.message} Dữ liệu đang được lưu tạm trên trình duyệt này để chạy thử giao diện.
        </p>
      </div>
    </div>
  );
}
