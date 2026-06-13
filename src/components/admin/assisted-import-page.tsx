"use client";

import type { Route } from "next";
import { useRouter } from "next/navigation";
import { AlertCircle, ClipboardPaste, Database, Save, Wand2 } from "lucide-react";
import { useMemo, useState, useTransition } from "react";
import { createImportedAdminActivityAction } from "@/app/admin/actions";
import { AdminGuard } from "@/components/admin/admin-guard";
import { AppShell } from "@/components/layout/app-shell";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAppData } from "@/components/providers/app-data-provider";
import { tags } from "@/data/activities";
import { type ActivityFormInput } from "@/lib/activity-store";
import {
  screenFanpagePostBatch,
  type FanpagePostCandidate,
} from "@/lib/fanpage-post-screening";
import {
  validateImportedActivitySaveInput,
  type ImportedActivitySaveStatus,
} from "@/lib/import-activity-guard";
import type { AdminActivityFormProductionData } from "@/lib/server/admin-activity-loader";
import type { ActivityMode, AssistedImportSuggestion } from "@/lib/types";


const modeOptions: { value: ActivityMode; label: string }[] = [
  { value: "offline", label: "Trực tiếp" },
  { value: "online", label: "Online" },
  { value: "hybrid", label: "Kết hợp" },
];

export function AssistedImportPage({
  productionData,
}: {
  productionData: AdminActivityFormProductionData;
}) {
  return (
    <AppShell>
      <AdminGuard productionStatus={productionData.status}>
        <AssistedImportForm productionData={productionData} />
      </AdminGuard>
    </AppShell>
  );
}

function AssistedImportForm({
  productionData,
}: {
  productionData: AdminActivityFormProductionData;
}) {
  const router = useRouter();
  const { categories, organizations, saveActivity, saveSourceImport } = useAppData();
  const [isPending, startTransition] = useTransition();
  const isProduction = productionData.status.mode === "production";
  const runtimeCategories = isProduction ? productionData.taxonomy.categories : categories;
  const runtimeOrganizations = isProduction ? productionData.taxonomy.organizations : organizations;

  const [rawText, setRawText] = useState("");
  const [sourceUrl, setSourceUrl] = useState("");
  const [candidates, setCandidates] = useState<FanpagePostCandidate[]>([]);
  const [selectedCandidateId, setSelectedCandidateId] = useState<string | null>(null);
  const [suggestion, setSuggestion] = useState<AssistedImportSuggestion | null>(null);
  const [input, setInput] = useState<ActivityFormInput | null>(null);
  const [errors, setErrors] = useState<string[]>([]);
  const selectedCandidate = useMemo(
    () => candidates.find((candidate) => candidate.id === selectedCandidateId) ?? null,
    [candidates, selectedCandidateId],
  );

  const sourceType = useMemo(() => detectSourceType(suggestion?.sourceUrl || sourceUrl), [sourceUrl, suggestion]);

  function analyze() {
    const nextCandidates = screenFanpagePostBatch({ batchText: rawText, defaultSourceUrl: sourceUrl });
    const firstCandidate =
      nextCandidates.find((candidate) => candidate.relevance.recommendation === "review") ??
      nextCandidates[0] ??
      null;

    setCandidates(nextCandidates);
    selectCandidate(firstCandidate);
    setErrors([]);
  }

  function selectCandidate(candidate: FanpagePostCandidate | null) {
    setSelectedCandidateId(candidate?.id ?? null);
    setSuggestion(candidate?.suggestion ?? null);
    setInput(candidate ? activityInputFromSuggestion(candidate.suggestion, runtimeOrganizations, runtimeCategories) : null);
  }

  function update<K extends keyof ActivityFormInput>(key: K, value: ActivityFormInput[K]) {
    setInput((current) => (current ? { ...current, [key]: value } : current));
  }

  function save(status: ImportedActivitySaveStatus) {
    if (!input || !suggestion || !selectedCandidate) return;

    const nextInput: ActivityFormInput = { ...input, sourceType, status };
    const nextErrors = validateImportedActivitySaveInput(nextInput);

    if (nextErrors.length > 0) {
      setErrors(nextErrors);
      return;
    }

    if (isProduction) {
      startTransition(async () => {
        const result = await createImportedAdminActivityAction(nextInput, {
          sourceUrl: suggestion.sourceUrl,
          sourceType,
          rawText: selectedCandidate.rawText,
          parsedData: suggestion,
          status: "converted",
          reviewNotes: suggestion.reviewNotes.join("\n"),
          reviewedAt: new Date().toISOString(),
        });
        if (!result.ok) {
          setErrors(result.errors ?? [result.message]);
          return;
        }
        router.push("/admin" as Route);
        router.refresh();
      });
      return;
    }

    const activity = saveActivity(nextInput);
    saveSourceImport({
      activityId: activity.id,
      sourceUrl: suggestion.sourceUrl,
      sourceType,
      rawText: selectedCandidate.rawText,
      parsedData: suggestion,
      status: "converted",
      reviewNotes: suggestion.reviewNotes.join("\n"),
      reviewedAt: new Date().toISOString(),
    });

    router.push("/admin" as Route);
  }

  return (
    <div className="mx-auto max-w-6xl space-y-5">
      <div className="border-b border-outline-variant/60 pb-4">
        {isProduction ? (
          <div className="inline-flex items-center gap-1.5 rounded-full border border-success/20 bg-success-surface px-3 py-1 text-xs font-semibold text-success">
            <Database className="size-3.5" />
            Tạo hoạt động thật trong Supabase
          </div>
        ) : (
          <div className="inline-flex items-center gap-1.5 rounded-full border border-warning/20 bg-warning-surface px-3 py-1 text-xs font-semibold text-warning-foreground">
            <ClipboardPaste className="size-3.5" />
            Chế độ dùng thử/localStorage
          </div>
        )}
        <h1 className="mt-2 text-headline-lg-mobile font-extrabold tracking-tight text-on-surface">Import từ nội dung dán</h1>
        <p className="mt-1 max-w-3xl text-sm leading-relaxed text-on-surface-variant">
          Parser rule-based lọc một hoặc nhiều bài dán thủ công để admin review. Không crawler, không Facebook API, không auto-publish.
        </p>
      </div>

      <div className="grid gap-4 lg:grid-cols-[minmax(0,0.9fr)_minmax(0,1.1fr)]">
        <section className="space-y-4 rounded-2xl border border-outline-variant bg-surface-white p-5 shadow-(--shadow-soft)">
          <div>
            <h2 className="flex items-center gap-2 text-base font-bold text-on-surface">
              <span className="flex size-7 items-center justify-center rounded-lg bg-primary/10 text-primary">
                <ClipboardPaste className="size-4" />
              </span>
              Nội dung nguồn
            </h2>
            <p className="mt-1 text-sm text-on-surface-variant">
              {isProduction
                ? "Nội dung gốc chỉ dùng để trích xuất tự động, hệ thống không lưu trữ lại nhằm bảo mật thông tin."
                : "Nội dung gốc được phân tích và lưu trữ cục bộ trên trình duyệt trong chế độ dùng thử."}
            </p>
          </div>

          <Field label="Nội dung bài đăng" htmlFor="import-raw-text">
            <textarea
              className={textareaClass + " min-h-72"}
              id="import-raw-text"
              onChange={(event) => setRawText(event.target.value)}
              placeholder="Dán một hoặc nhiều bài fanpage/thông báo vào đây. Nếu có nhiều bài, ngăn cách bằng dòng --- hoặc ===."
              value={rawText}
            />
          </Field>

          <Field label="Source URL mặc định" htmlFor="import-source-url">
            <Input
              id="import-source-url"
              onChange={(event) => setSourceUrl(event.target.value)}
              placeholder="https://www.facebook.com/..."
              type="url"
              value={sourceUrl}
            />
          </Field>

          <Button data-testid="analyze-import" disabled={!rawText.trim()} onClick={analyze} type="button">
            <Wand2 className="size-4" />
            Phân tích nội dung
          </Button>
        </section>

        <section className="space-y-4 rounded-2xl border border-outline-variant bg-surface-white p-5 shadow-(--shadow-soft)">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
            <div>
              <h2 className="flex items-center gap-2 text-base font-bold text-on-surface">
                <span className="flex size-7 items-center justify-center rounded-lg bg-success-surface text-success">
                  <Wand2 className="size-4" />
                </span>
                Bản đề xuất để review
              </h2>
              <p className="mt-1 text-sm text-on-surface-variant">
                Admin chỉnh sửa trước khi lưu thành nháp hoặc chờ duyệt.
              </p>
            </div>
            {suggestion ? <ConfidenceBadge confidence={suggestion.confidence} /> : null}
          </div>

          {candidates.length > 0 ? (
            <CandidateList
              candidates={candidates}
              onSelect={selectCandidate}
              selectedCandidateId={selectedCandidateId}
            />
          ) : null}

          {!suggestion || !input ? (
            <div className="rounded-xl border border-dashed border-primary/25 bg-surface-container-low/70 p-6 text-sm text-on-surface-variant">
              Dán nội dung và bấm phân tích để tạo danh sách candidate editable.
            </div>
          ) : (
            <div className="space-y-4">
              <NoticeList title="Cảnh báo cần review" tone="warning" items={suggestion.warnings} />

              {errors.length > 0 ? (
                <NoticeList title="Cần kiểm tra trước khi lưu" tone="error" items={errors} />
              ) : null}

              <details className="rounded-xl border border-outline-variant bg-surface-container-low/60 p-3 text-sm">
                <summary className="cursor-pointer font-semibold text-on-surface">Xem raw text preview</summary>
                <pre className="mt-3 max-h-56 overflow-auto whitespace-pre-wrap text-xs leading-relaxed text-on-surface-variant">
                  {selectedCandidate?.rawText ?? rawText}
                </pre>
              </details>

              <div className="grid gap-4 md:grid-cols-2">
                <Field className="md:col-span-2" label="Tiêu đề" htmlFor="import-title">
                  <Input id="import-title" onChange={(event) => update("title", event.target.value)} value={input.title} />
                </Field>

                <Field label="Đơn vị tổ chức" htmlFor="import-organization">
                  <Select
                    id="import-organization"
                    onChange={(value) => update("organizationId", value)}
                    value={input.organizationId}
                  >
                    {runtimeOrganizations.map((organization) => (
                      <option key={organization.id} value={organization.id}>
                        {organization.name}
                      </option>
                    ))}
                  </Select>
                </Field>

                <Field label="Phân loại" htmlFor="import-category">
                  <Select id="import-category" onChange={(value) => update("categoryId", value)} value={input.categoryId}>
                    {runtimeCategories.map((category) => (
                      <option key={category.id} value={category.id}>
                        {category.name}
                      </option>
                    ))}
                  </Select>
                </Field>

                <Field label="Hình thức" htmlFor="import-mode">
                  <Select id="import-mode" onChange={(value) => update("mode", value as ActivityMode)} value={input.mode}>
                    {modeOptions.map((mode) => (
                      <option key={mode.value} value={mode.value}>
                        {mode.label}
                      </option>
                    ))}
                  </Select>
                </Field>

                <Field label="Bắt đầu" htmlFor="import-start">
                  <Input
                    id="import-start"
                    onChange={(event) => update("startTime", event.target.value)}
                    type="datetime-local"
                    value={input.startTime}
                  />
                </Field>

                <Field label="Kết thúc" htmlFor="import-end">
                  <Input
                    id="import-end"
                    onChange={(event) => update("endTime", event.target.value)}
                    type="datetime-local"
                    value={input.endTime ?? ""}
                  />
                </Field>

                <Field label="Hạn đăng ký" htmlFor="import-deadline">
                  <Input
                    id="import-deadline"
                    onChange={(event) => update("registrationDeadline", event.target.value)}
                    type="datetime-local"
                    value={input.registrationDeadline ?? ""}
                  />
                </Field>

                <Field label="Địa điểm" htmlFor="import-location">
                  <Input
                    id="import-location"
                    onChange={(event) => update("location", event.target.value)}
                    value={input.location ?? ""}
                  />
                </Field>

                <Field className="md:col-span-2" label="Tóm tắt" htmlFor="import-summary">
                  <Input
                    id="import-summary"
                    onChange={(event) => update("summary", event.target.value)}
                    value={input.summary ?? ""}
                  />
                </Field>

                <Field className="md:col-span-2" label="Mô tả" htmlFor="import-description">
                  <textarea
                    className={textareaClass + " min-h-32"}
                    id="import-description"
                    onChange={(event) => update("description", event.target.value)}
                    value={input.description}
                  />
                </Field>

                <Field label="Source URL đã review" htmlFor="import-reviewed-source-url">
                  <Input
                    id="import-reviewed-source-url"
                    onChange={(event) => update("sourceUrl", event.target.value)}
                    placeholder="https://..."
                    type="url"
                    value={input.sourceUrl ?? ""}
                  />
                </Field>

                <Field label="Ngày đăng nguồn (không bắt buộc)" htmlFor="import-source-published-at">
                  <Input
                    id="import-source-published-at"
                    onChange={(event) => update("sourcePublishedAt", event.target.value)}
                    type="datetime-local"
                    value={input.sourcePublishedAt ?? ""}
                  />
                  <p aria-hidden="true" className="text-xs leading-relaxed text-on-surface-variant/80">
                    Ngày bài đăng xuất hiện ở nguồn fanpage. Để trống nếu không rõ.
                  </p>
                </Field>

                <Field label="Link đăng ký" htmlFor="import-registration-url">
                  <Input
                    id="import-registration-url"
                    onChange={(event) => update("registrationUrl", event.target.value)}
                    placeholder="https://forms.gle/..."
                    type="url"
                    value={input.registrationUrl ?? ""}
                  />
                </Field>

                <div className="md:col-span-2">
                  <span className="text-sm font-semibold text-on-surface">Tags gợi ý</span>
                  <div className="mt-2 flex flex-wrap gap-2">
                    {tags.map((tag) => {
                      const selected = input.tagIds?.includes(tag.id) ?? false;
                      return (
                        <label
                          className={`inline-flex cursor-pointer items-center gap-2 rounded-full border px-3 py-1.5 text-sm transition-colors ${
                            selected
                              ? "border-primary/40 bg-primary/5 text-primary font-semibold"
                              : "border-outline-variant text-on-surface-variant hover:border-primary/30"
                          }`}
                          key={tag.id}
                        >
                          <input
                            checked={selected}
                            className="size-4 accent-primary"
                            onChange={(event) => {
                              const current = new Set(input.tagIds ?? []);
                              if (event.target.checked) current.add(tag.id);
                              else current.delete(tag.id);
                              update("tagIds", [...current]);
                            }}
                            type="checkbox"
                          />
                          {tag.name}
                        </label>
                      );
                    })}
                  </div>
                </div>
              </div>

              <div className="flex flex-col-reverse gap-2 border-t border-outline-variant/60 pt-4 sm:flex-row sm:justify-end">
                <Button onClick={() => router.push("/admin" as Route)} type="button" variant="outline">
                  Hủy
                </Button>
                <Button data-testid="save-import-draft" disabled={isPending} onClick={() => save("draft")} type="button" variant="outline">
                  <Save className="size-4" />
                  {isPending ? "Đang lưu..." : "Lưu nháp"}
                </Button>
                <Button data-testid="save-import-pending" disabled={isPending} onClick={() => save("pending")} type="button">
                  <Save className="size-4" />
                  {isPending ? "Đang lưu..." : "Lưu chờ duyệt"}
                </Button>
              </div>
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function CandidateList({
  candidates,
  onSelect,
  selectedCandidateId,
}: {
  candidates: FanpagePostCandidate[];
  onSelect: (candidate: FanpagePostCandidate) => void;
  selectedCandidateId: string | null;
}) {
  return (
    <div className="rounded-xl border border-outline-variant bg-surface-container-low/50 p-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-bold text-on-surface">{candidates.length} ứng viên</span>
        <span className="text-xs font-medium text-on-surface-variant">Lọc rule-based, admin vẫn phải review</span>
      </div>
      <div className="mt-3 grid gap-2">
        {candidates.map((candidate) => {
          const selected = candidate.id === selectedCandidateId;
          return (
            <button
              className={`rounded-lg border p-3 text-left text-sm transition-colors ${
                selected
                  ? "border-primary/50 bg-primary/5"
                  : "border-outline-variant bg-surface-white hover:border-primary/35"
              }`}
              data-testid={`screening-${candidate.id}`}
              key={candidate.id}
              onClick={() => onSelect(candidate)}
              type="button"
            >
              <div className="flex flex-wrap items-center gap-2">
                <Badge variant={candidate.relevance.label === "likely_activity" ? "success" : candidate.relevance.label === "needs_review" ? "warning" : "outline"}>
                  {relevanceLabel(candidate.relevance.label)}
                </Badge>
                <span className="text-xs font-semibold text-on-surface-variant">
                  {candidate.relevance.score}/100
                </span>
                {candidate.warnings.length > 0 ? (
                  <span className="text-xs text-warning-foreground">
                    {candidate.warnings.length} cảnh báo
                  </span>
                ) : null}
              </div>
              <p className="mt-2 line-clamp-2 font-semibold text-on-surface">
                {candidate.suggestion.title ?? "Chưa rõ tiêu đề"}
              </p>
              {candidate.sourceUrl ? (
                <p className="mt-1 truncate text-xs text-on-surface-variant">{candidate.sourceUrl}</p>
              ) : null}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function activityInputFromSuggestion(
  suggestion: AssistedImportSuggestion,
  organizations: ReturnType<typeof useAppData>["organizations"],
  categories: ReturnType<typeof useAppData>["categories"],
): ActivityFormInput {
  const suggestedOrganizationId = suggestion.organizationId;
  const organizationId =
    suggestedOrganizationId && organizations.some((organization) => organization.id === suggestedOrganizationId)
      ? suggestedOrganizationId
      : organizations[0]?.id ?? "";
  const categoryId = categories.some((category) => category.id === suggestion.categoryId)
    ? suggestion.categoryId
    : categories[0]?.id ?? "";

  return {
    title: suggestion.title ?? "",
    summary: suggestion.summary ?? "",
    description: suggestion.description ?? "",
    organizationId,
    categoryId,
    facultyId: suggestion.facultyId ?? "",
    tagIds: suggestion.tagIds,
    startTime: suggestion.startTime ?? "",
    endTime: suggestion.endTime ?? "",
    registrationDeadline: suggestion.registrationDeadline ?? "",
    location: suggestion.location ?? "",
    mode: suggestion.mode,
    registrationUrl: suggestion.registrationUrl ?? "",
    sourceUrl: suggestion.sourceUrl ?? "",
    sourceType: detectSourceType(suggestion.sourceUrl),
    sourcePublishedAt: "",
    status: "draft",
  };
}

function detectSourceType(sourceUrl?: string) {
  const value = sourceUrl?.toLowerCase() ?? "";
  if (value.includes("facebook.com")) return "facebook";
  if (value.includes("forms.gle") || value.includes("docs.google.com/forms")) return "google_form";
  if (value.startsWith("http")) return "website";
  return "manual";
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
    <label className={`block space-y-1.5 ${className ?? ""}`} htmlFor={htmlFor}>
      <span className="text-sm font-semibold text-on-surface">{label}</span>
      {children}
    </label>
  );
}

const textareaClass =
  "w-full rounded-lg border border-input bg-surface-white px-3 py-2 text-sm text-on-surface shadow-[0_1px_2px_rgba(0,85,165,0.04)] outline-none transition-colors placeholder:text-on-surface-variant/55 hover:border-primary/40 focus:border-primary focus:ring-2 focus:ring-primary/25";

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

function ConfidenceBadge({ confidence }: { confidence: AssistedImportSuggestion["confidence"] }) {
  const label = confidence === "high" ? "Tin cậy cao" : confidence === "medium" ? "Cần review" : "Cần nhập thêm";
  const variant = confidence === "high" ? "success" : confidence === "medium" ? "warning" : "outline";
  return <Badge variant={variant}>{label}</Badge>;
}

function relevanceLabel(label: FanpagePostCandidate["relevance"]["label"]) {
  switch (label) {
    case "likely_activity":
      return "Có vẻ là hoạt động";
    case "needs_review":
      return "Cần kiểm tra";
    case "unlikely_activity":
      return "Không giống hoạt động";
  }
}

function NoticeList({
  items,
  title,
  tone,
}: {
  items: string[];
  title: string;
  tone: "error" | "info" | "warning";
}) {
  if (items.length === 0) return null;

  const className =
    tone === "error"
      ? "border-coral/30 bg-coral-surface text-coral"
      : tone === "warning"
        ? "border-warning/30 bg-warning-surface text-warning-foreground"
        : "border-primary/20 bg-surface-container-low text-primary-strong";

  return (
    <div className={`rounded-xl border p-3 text-sm ${className}`}>
      <div className="mb-1 flex items-center gap-2 font-semibold">
        <AlertCircle className="size-4" />
        {title}
      </div>
      <ul className="list-inside list-disc space-y-1">
        {items.map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>
    </div>
  );
}
