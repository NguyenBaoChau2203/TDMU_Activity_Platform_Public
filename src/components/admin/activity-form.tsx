"use client";

import { useState, useTransition } from "react";
import type { Route } from "next";
import { useRouter } from "next/navigation";
import { AlertCircle, Database, Save } from "lucide-react";
import {
  createAdminActivityAction,
  updateAdminActivityAction,
} from "@/app/admin/actions";
import { AdminGuard } from "@/components/admin/admin-guard";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Icon } from "@/components/ui/icon";
import { useAppData } from "@/components/providers/app-data-provider";
import {
  toDateTimeLocalValue,
  validateActivityInput,
  type ActivityFormInput,
} from "@/lib/activity-store";
import type { AdminActivityFormProductionData } from "@/lib/server/admin-activity-loader";
import type { Activity, ActivityCategory, ActivityMode, ActivityStatus, Organization } from "@/lib/types";

const statusOptions: { value: ActivityStatus; label: string }[] = [
  { value: "draft", label: "Nháp" },
  { value: "pending", label: "Chờ duyệt" },
  { value: "published", label: "Đã xuất bản" },
  { value: "expired", label: "Hết hạn" },
];

const modeOptions: { value: ActivityMode; label: string }[] = [
  { value: "offline", label: "Trực tiếp" },
  { value: "online", label: "Online" },
  { value: "hybrid", label: "Kết hợp" },
];

export function ActivityFormPage({
  activityId,
  productionData,
}: {
  activityId?: string;
  productionData: AdminActivityFormProductionData;
}) {
  const { getActivityById } = useAppData();
  const productionMode = productionData.status.mode === "production";
  const activity = productionMode
    ? productionData.activity ?? undefined
    : activityId
      ? getActivityById(activityId)
      : undefined;
  const missingProductionActivity = productionMode && Boolean(activityId) && !productionData.activity;

  return (
    <AppShell>
      <AdminGuard productionStatus={productionData.status}>
        {missingProductionActivity ? (
          <MissingProductionActivity />
        ) : (
          <ActivityForm activity={activity} productionData={productionData} />
        )}
      </AdminGuard>
    </AppShell>
  );
}

function ActivityForm({
  activity,
  productionData,
}: {
  activity?: Activity;
  productionData: AdminActivityFormProductionData;
}) {
  const router = useRouter();
  const { categories, organizations, saveActivity } = useAppData();
  const [errors, setErrors] = useState<string[]>([]);
  const [message, setMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();
  const isProduction = productionData.status.mode === "production";
  const runtimeCategories = isProduction ? productionData.taxonomy.categories : categories;
  const runtimeOrganizations = isProduction ? productionData.taxonomy.organizations : organizations;
  const [input, setInput] = useState<ActivityFormInput>(() => ({
    title: activity?.title ?? "",
    summary: activity?.summary ?? "",
    description: activity?.description ?? "",
    organizationId: activity?.organizationId ?? runtimeOrganizations[0]?.id ?? "",
    categoryId: activity?.categoryId ?? runtimeCategories[0]?.id ?? "",
    facultyId: activity?.facultyId ?? "",
    tagIds: activity?.tagIds ?? [],
    startTime: toDateTimeLocalValue(activity?.startTime),
    endTime: toDateTimeLocalValue(activity?.endTime),
    registrationDeadline: toDateTimeLocalValue(activity?.registrationDeadline),
    location: activity?.location ?? "",
    mode: activity?.mode ?? "offline",
    registrationUrl: activity?.registrationUrl ?? "",
    sourceUrl: activity?.sourceUrl ?? "",
    sourcePublishedAt: toDateTimeLocalValue(activity?.sourcePublishedAt),
    posterUrl: activity?.posterUrl ?? "",
    status: activity?.status ?? "draft",
  }));
  const effectiveInput = withDefaultTaxonomy(input, runtimeOrganizations, runtimeCategories);

  const title = activity ? "Sửa hoạt động" : "Tạo hoạt động";
  const helperText = isProduction
    ? "Chỉ quản trị viên mới có quyền tạo và chỉnh sửa hoạt động."
    : input.status === "published"
      ? "Hoạt động sẽ xuất hiện ở trang khám phá sau khi lưu."
      : "Chỉ hoạt động đã đăng mới hiển thị ở trang khám phá.";

  function update<K extends keyof ActivityFormInput>(key: K, value: ActivityFormInput[K]) {
    setInput((current) => ({ ...current, [key]: value }));
  }

  function submitProduction(nextInput: ActivityFormInput) {
    startTransition(async () => {
      const result = activity
        ? await updateAdminActivityAction(activity.id, nextInput)
        : await createAdminActivityAction(nextInput);

      if (!result.ok) {
        setErrors(result.errors ?? [result.message]);
        setMessage(null);
        return;
      }

      setErrors([]);
      setMessage(result.message);
      router.push("/admin" as Route);
      router.refresh();
    });
  }

  return (
    <div className="mx-auto max-w-4xl space-y-5">
      <div className="border-b border-outline-variant/60 pb-4">
        <h1 className="text-headline-lg-mobile font-extrabold tracking-tight text-on-surface">{title}</h1>
        <p className="mt-1 text-sm text-on-surface-variant">{helperText}</p>
      </div>

      <ModeNotice productionData={productionData} />

      {message ? (
        <div className="rounded-xl border border-success/20 bg-success-surface p-3 text-sm font-medium text-success flex items-center gap-2">
          <Database className="size-4" />
          {message}
        </div>
      ) : null}

      {errors.length > 0 ? (
        <div className="rounded-xl border border-coral/30 bg-coral-surface p-3 text-sm text-coral">
          <div className="mb-1 flex items-center gap-2 font-semibold">
            <AlertCircle className="size-4" />
            Cần kiểm tra lại
          </div>
          <ul className="list-inside list-disc space-y-1">
            {errors.map((error) => (
              <li key={error}>{error}</li>
            ))}
          </ul>
        </div>
      ) : null}

      <form
        className="grid gap-5"
        onSubmit={(event) => {
          event.preventDefault();
          const nextInput = withDefaultTaxonomy(input, runtimeOrganizations, runtimeCategories);
          const nextErrors = validateActivityInput(nextInput);
          if (nextErrors.length > 0) {
            setErrors(nextErrors);
            return;
          }

          if (isProduction) {
            submitProduction(nextInput);
            return;
          }

          saveActivity(nextInput, activity?.id);
          router.push("/admin" as Route);
        }}
      >
        <FormSection icon="edit_note" title="Thông tin cơ bản">
          <div className="grid gap-4 md:grid-cols-2">
            <Field className="md:col-span-2" label="Tiêu đề" htmlFor="activity-title">
              <Input
                id="activity-title"
                onChange={(event) => update("title", event.target.value)}
                value={input.title}
              />
            </Field>

            <Field label="Đơn vị tổ chức" htmlFor="activity-organization">
              <Select
                id="activity-organization"
                onChange={(value) => update("organizationId", value)}
                value={effectiveInput.organizationId}
              >
                {runtimeOrganizations.map((organization) => (
                  <option key={organization.id} value={organization.id}>
                    {organization.name}
                  </option>
                ))}
              </Select>
            </Field>

            <Field label="Phân loại" htmlFor="activity-category">
              <Select
                id="activity-category"
                onChange={(value) => update("categoryId", value)}
                value={effectiveInput.categoryId}
              >
                {runtimeCategories.map((category) => (
                  <option key={category.id} value={category.id}>
                    {category.name}
                  </option>
                ))}
              </Select>
            </Field>

            <Field label="Trạng thái" htmlFor="activity-status">
              <Select
                id="activity-status"
                onChange={(value) => update("status", value as ActivityStatus)}
                value={input.status}
              >
                {statusOptions.map((status) => (
                  <option key={status.value} value={status.value}>
                    {status.label}
                  </option>
                ))}
              </Select>
            </Field>

            <Field className="md:col-span-2" label="Tóm tắt" htmlFor="activity-summary">
              <Input
                id="activity-summary"
                onChange={(event) => update("summary", event.target.value)}
                value={input.summary ?? ""}
              />
            </Field>

            <Field className="md:col-span-2" label="Mô tả" htmlFor="activity-description">
              <textarea
                className={textareaClass}
                id="activity-description"
                onChange={(event) => update("description", event.target.value)}
                value={input.description}
              />
            </Field>
          </div>
        </FormSection>

        <FormSection icon="calendar_today" title="Thời gian & Địa điểm">
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Bắt đầu" htmlFor="activity-start">
              <Input
                id="activity-start"
                onChange={(event) => update("startTime", event.target.value)}
                type="datetime-local"
                value={input.startTime}
              />
            </Field>

            <Field label="Kết thúc" htmlFor="activity-end">
              <Input
                id="activity-end"
                onChange={(event) => update("endTime", event.target.value)}
                type="datetime-local"
                value={input.endTime ?? ""}
              />
            </Field>

            <Field label="Hạn đăng ký (không bắt buộc)" htmlFor="activity-deadline">
              <Input
                id="activity-deadline"
                onChange={(event) => update("registrationDeadline", event.target.value)}
                type="datetime-local"
                value={input.registrationDeadline ?? ""}
              />
              <p aria-hidden="true" className="text-xs leading-relaxed text-on-surface-variant/80">
                Có thể để trống nếu hoạt động chỉ cần thời gian bắt đầu và kết thúc.
              </p>
            </Field>

            <Field label="Hình thức" htmlFor="activity-mode">
              <Select id="activity-mode" onChange={(value) => update("mode", value as ActivityMode)} value={input.mode}>
                {modeOptions.map((mode) => (
                  <option key={mode.value} value={mode.value}>
                    {mode.label}
                  </option>
                ))}
              </Select>
            </Field>

            <Field className="md:col-span-2" label="Địa điểm" htmlFor="activity-location">
              <Input
                id="activity-location"
                onChange={(event) => update("location", event.target.value)}
                value={input.location ?? ""}
              />
            </Field>
          </div>
        </FormSection>

        <FormSection icon="open_in_new" title="Liên kết & Poster">
          <div className="grid gap-4 md:grid-cols-2">
            <Field label="Source URL" htmlFor="activity-source-url">
              <Input
                id="activity-source-url"
                onChange={(event) => update("sourceUrl", event.target.value)}
                placeholder="https://..."
                type="url"
                value={input.sourceUrl ?? ""}
              />
            </Field>

            <Field label="Ngày đăng nguồn (không bắt buộc)" htmlFor="activity-source-published-at">
              <Input
                id="activity-source-published-at"
                onChange={(event) => update("sourcePublishedAt", event.target.value)}
                type="datetime-local"
                value={input.sourcePublishedAt ?? ""}
              />
              <p aria-hidden="true" className="text-xs leading-relaxed text-on-surface-variant/80">
                Ngày bài đăng xuất hiện ở nguồn (vd: fanpage). Để trống nếu không rõ.
              </p>
            </Field>

            <Field label="Link đăng ký" htmlFor="activity-registration-url">
              <Input
                id="activity-registration-url"
                onChange={(event) => update("registrationUrl", event.target.value)}
                placeholder="https://forms.gle/..."
                type="url"
                value={input.registrationUrl ?? ""}
              />
            </Field>

            <Field className="md:col-span-2" label="Poster URL" htmlFor="activity-poster-url">
              <Input
                id="activity-poster-url"
                onChange={(event) => update("posterUrl", event.target.value)}
                placeholder="/posters/example.svg hoặc https://..."
                value={input.posterUrl ?? ""}
              />
              <p aria-hidden="true" className="text-xs leading-relaxed text-on-surface-variant/80">
                Nên dùng URL ảnh ổn định hoặc ảnh đã upload. Link ảnh Facebook dạng scontent có thể hết hạn hoặc chặn hotlink.
              </p>
            </Field>
          </div>
        </FormSection>

        <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
          <Button onClick={() => router.push("/admin" as Route)} type="button" variant="outline">
            Hủy
          </Button>
          <Button disabled={isPending} type="submit">
            <Save className="size-4" />
            {isPending ? "Đang lưu..." : "Lưu hoạt động"}
          </Button>
        </div>
      </form>
    </div>
  );
}

function withDefaultTaxonomy(
  input: ActivityFormInput,
  organizations: Organization[],
  categories: ActivityCategory[],
): ActivityFormInput {
  return {
    ...input,
    organizationId: input.organizationId || organizations[0]?.id || "",
    categoryId: input.categoryId || categories[0]?.id || "",
  };
}

const textareaClass =
  "min-h-32 w-full rounded-lg border border-input bg-surface-white px-3 py-2 text-sm text-on-surface shadow-[0_1px_2px_rgba(0,85,165,0.04)] outline-none transition-colors placeholder:text-on-surface-variant/55 hover:border-primary/40 focus:border-primary focus:ring-2 focus:ring-primary/25";

function FormSection({
  children,
  icon,
  title,
}: {
  children: React.ReactNode;
  icon: string;
  title: string;
}) {
  return (
    <section className="rounded-2xl border border-outline-variant bg-surface-white p-5 shadow-(--shadow-soft)">
      <h2 className="mb-4 flex items-center gap-2 text-base font-bold text-on-surface">
        <span className="flex size-7 items-center justify-center rounded-lg bg-primary/10 text-primary">
          <Icon name={icon} className="text-base" />
        </span>
        {title}
      </h2>
      {children}
    </section>
  );
}

function ModeNotice({ productionData }: { productionData: AdminActivityFormProductionData }) {
  if (productionData.status.mode === "production") {
    return (
      <div className="rounded-xl border border-success/20 bg-success-surface p-3 text-sm text-success-foreground">
        <div className="flex items-center gap-2 font-semibold text-success">
          <Database className="size-4" />
          Đang kết nối hệ thống
        </div>
        <p className="mt-1 text-xs leading-relaxed text-on-surface-variant">
          Tài khoản {productionData.status.actor.role} đã được xác thực quyền truy cập.
        </p>
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-warning/20 bg-warning-surface p-3 text-sm text-warning-foreground">
      <div className="flex items-center gap-2 font-semibold text-warning">
        <Database className="size-4" />
        Bản dùng thử
      </div>
      <p className="mt-1 text-xs leading-relaxed text-on-surface-variant">
        {productionData.status.message} Dữ liệu đang được lưu tạm trên trình duyệt này.
      </p>
    </div>
  );
}

function MissingProductionActivity() {
  return (
    <div className="mx-auto max-w-md rounded-2xl border border-outline-variant bg-surface-white p-6 text-center shadow-(--shadow-soft)">
      <h1 className="text-lg font-bold text-on-surface">Không tìm thấy hoạt động</h1>
      <p className="mt-2 text-sm text-on-surface-variant">
        Hoạt động có thể đã bị xóa, không thuộc quyền của bạn, hoặc không tồn tại.
      </p>
      <Button asChild className="mt-4" variant="outline">
        <a href="/admin">Quay lại dashboard</a>
      </Button>
    </div>
  );
}

function Field({
  children,
  className,
  htmlFor,
  label,
}: {
  children: React.ReactNode;
  className?: string;
  htmlFor: string;
  label: string;
}) {
  return (
    <div className={`block space-y-1.5 ${className ?? ""}`}>
      <label className="block text-sm font-semibold text-on-surface" htmlFor={htmlFor}>
        {label}
      </label>
      {children}
    </div>
  );
}

function Select({
  children,
  id,
  onChange,
  value,
}: {
  children: React.ReactNode;
  id: string;
  onChange: (value: string) => void;
  value: string;
}) {
  return (
    <select
      className="h-10 w-full rounded-lg border border-input bg-surface-white px-3 text-sm text-on-surface shadow-[0_1px_2px_rgba(0,85,165,0.04)] outline-none transition-colors hover:border-primary/40 focus:border-primary focus:ring-2 focus:ring-primary/25"
      id={id}
      onChange={(event) => onChange(event.target.value)}
      value={value}
    >
      {children}
    </select>
  );
}
