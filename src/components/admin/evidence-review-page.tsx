"use client";

import { useMemo, useState, useTransition } from "react";
import {
  getReviewerEvidenceSignedUrlAction,
  updateEvidenceReviewAction,
} from "@/app/admin/evidence/actions";
import { AdminGuard } from "@/components/admin/admin-guard";
import { AppShell } from "@/components/layout/app-shell";
import { useAppData } from "@/components/providers/app-data-provider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { Select } from "@/components/ui/select";
import {
  evidenceReviewLabels,
  normalizeReviewNote,
} from "@/lib/evidence-review";
import { formatDateTime } from "@/lib/date-format";
import { formatEvidenceSize } from "@/lib/participation-evidence";
import type { EvidenceReviewProductionData } from "@/lib/server/evidence-review-loader";
import type { EvidenceReviewStatus, ReviewerEvidence } from "@/lib/types";

const statusOptions: Array<EvidenceReviewStatus | "all"> = [
  "all",
  "pending",
  "accepted",
  "rejected",
];

const statusFilterLabels: Record<EvidenceReviewStatus | "all", string> = {
  all: "Tất cả",
  pending: "Chờ review",
  accepted: "Đã chấp nhận",
  rejected: "Đã từ chối",
};

const statusBadgeVariants: Record<EvidenceReviewStatus, "warning" | "success" | "coral"> = {
  pending: "warning",
  accepted: "success",
  rejected: "coral",
};

type ReviewDraft = {
  status: EvidenceReviewStatus;
  reviewNoteInternal: string;
};

export function EvidenceReviewPage({
  productionData,
}: {
  productionData: EvidenceReviewProductionData;
}) {
  const { reviewEvidence, updateDemoEvidenceReview } = useAppData();
  const [query, setQuery] = useState("");
  const [status, setStatus] = useState<EvidenceReviewStatus | "all">("all");
  const [message, setMessage] = useState<{ tone: "success" | "error"; text: string } | null>(null);
  const [overrides, setOverrides] = useState<Record<string, ReviewerEvidence>>({});
  const isProduction = productionData.status.mode === "production";
  const sourceEvidence = isProduction ? productionData.evidence : reviewEvidence;
  const evidence = useMemo(
    () =>
      sourceEvidence
        .map((item) => overrides[item.id] ?? item)
        .filter((item) => status === "all" || item.reviewStatus === status)
        .filter((item) => {
          const keyword = query.trim().toLowerCase();
          if (!keyword) return true;

          return [
            item.activityTitle,
            item.organizationName,
            item.studentEmail,
            item.studentDisplayName,
            item.fileName,
          ]
            .filter(Boolean)
            .some((value) => value?.toLowerCase().includes(keyword));
        }),
    [overrides, query, sourceEvidence, status],
  );

  async function handleViewEvidence(item: ReviewerEvidence) {
    setMessage(null);

    if (!isProduction) {
      setMessage({
        tone: "error",
        text: "Ban demo khong mo file minh chung that; production dung signed URL ngan han.",
      });
      return;
    }

    const result = await getReviewerEvidenceSignedUrlAction(item.id);

    if (!result.ok) {
      setMessage({ tone: "error", text: result.message });
      return;
    }

    window.open(result.url, "_blank", "noopener,noreferrer");
  }

  async function handleSaveEvidence(item: ReviewerEvidence, draft: ReviewDraft) {
    setMessage(null);

    let reviewNoteInternal: string | null;

    try {
      reviewNoteInternal = normalizeReviewNote(draft.reviewNoteInternal);
    } catch (error) {
      setMessage({
        tone: "error",
        text: error instanceof Error ? error.message : "Thong tin review khong hop le.",
      });
      return;
    }

    if (!isProduction) {
      const result = updateDemoEvidenceReview({
        evidenceId: item.id,
        status: draft.status,
      });

      if (!result.ok) {
        setMessage({ tone: "error", text: result.message });
        return;
      }

      setOverrides((current) => ({ ...current, [item.id]: result.evidence }));
      setMessage({
        tone: "success",
        text: "Da cap nhat review minh chung demo.",
      });
      return;
    }

    const result = await updateEvidenceReviewAction({
      evidenceId: item.id,
      status: draft.status,
      reviewNoteInternal,
    });

    if (!result.ok) {
      setMessage({ tone: "error", text: result.message });
      return;
    }

    setOverrides((current) => ({ ...current, [item.id]: result.evidence }));
    setMessage({
      tone: "success",
      text: "Da cap nhat review minh chung.",
    });
  }

  return (
    <AppShell>
      <AdminGuard productionStatus={productionData.status}>
        <div className="mx-auto flex w-full max-w-7xl flex-col gap-5 py-2">
          <header className="flex flex-col gap-4 border-b border-outline-variant/60 pb-5 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <p className="text-xs font-bold uppercase tracking-wide text-primary">
                Phase 7
              </p>
              <h1 className="mt-1 text-headline-lg-mobile font-extrabold tracking-tight text-on-surface">
                Review minh chứng tham gia
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-on-surface-variant">
                Review minh chứng chỉ hỗ trợ đối chiếu trạng thái tham gia, không
                phải điểm danh hay xác nhận điểm rèn luyện chính thức.
              </p>
            </div>
            <div className="rounded-xl border border-warning/20 bg-warning/10 px-4 py-3 text-xs leading-relaxed text-on-surface-variant">
              <span className="font-bold text-warning">Lưu ý: </span>
              không QR/check-in, không điểm danh chính thức, không export điểm.
            </div>
          </header>

          <ModeBanner status={productionData.status} />

          <section className="flex flex-col gap-3 rounded-2xl border border-outline-variant bg-surface-white p-4 shadow-(--shadow-soft) md:flex-row md:items-end">
            <label className="flex flex-1 flex-col gap-1.5 text-xs font-semibold text-on-surface-variant">
              Tìm kiếm
              <input
                className="h-10 rounded-lg border border-outline-variant bg-surface-white px-3 text-sm text-on-surface outline-none focus:border-primary"
                onChange={(event) => setQuery(event.target.value)}
                placeholder="Tên hoạt động, email, tên file"
                value={query}
              />
            </label>
            <label className="flex w-full flex-col gap-1.5 text-xs font-semibold text-on-surface-variant md:w-56">
              Trạng thái
              <Select
                aria-label="Lọc trạng thái review"
                onChange={(event) =>
                  setStatus(event.target.value as EvidenceReviewStatus | "all")
                }
                value={status}
              >
                {statusOptions.map((option) => (
                  <option key={option} value={option}>
                    {statusFilterLabels[option]}
                  </option>
                ))}
              </Select>
            </label>
          </section>

          {message ? (
            <div
              className={`rounded-xl border px-4 py-3 text-sm font-semibold ${
                message.tone === "success"
                  ? "border-success/20 bg-success/10 text-success"
                  : "border-coral/20 bg-coral-surface/50 text-coral"
              }`}
            >
              {message.text}
            </div>
          ) : null}

          {evidence.length === 0 ? (
            <section className="rounded-2xl border border-dashed border-outline-variant bg-surface-white p-8 text-center shadow-(--shadow-soft)">
              <Icon name="pending_actions" className="mx-auto text-3xl text-on-surface-variant/60" />
              <h2 className="mt-3 text-base font-bold text-on-surface">
                Chưa có minh chứng khớp bộ lọc
              </h2>
              <p className="mt-1 text-sm text-on-surface-variant">
                Khi sinh viên upload minh chứng, reviewer có quyền sẽ thấy ở đây.
              </p>
            </section>
          ) : (
            <div className="grid gap-3">
              {evidence.map((item) => (
                <EvidenceReviewCard
                  item={item}
                  key={item.id}
                  onSave={handleSaveEvidence}
                  onView={handleViewEvidence}
                />
              ))}
            </div>
          )}
        </div>
      </AdminGuard>
    </AppShell>
  );
}

function EvidenceReviewCard({
  item,
  onSave,
  onView,
}: {
  item: ReviewerEvidence;
  onSave: (item: ReviewerEvidence, draft: ReviewDraft) => Promise<void>;
  onView: (item: ReviewerEvidence) => Promise<void>;
}) {
  const [draft, setDraft] = useState<ReviewDraft>(() => ({
    status: item.reviewStatus,
    reviewNoteInternal: item.reviewNoteInternal ?? "",
  }));
  const [isPending, startTransition] = useTransition();

  return (
    <article className="grid gap-4 rounded-2xl border border-outline-variant bg-surface-white p-4 shadow-(--shadow-soft) lg:grid-cols-[1fr_360px]">
      <div className="min-w-0">
        <div className="flex flex-wrap items-center gap-2">
          <Badge variant={statusBadgeVariants[item.reviewStatus]}>
            {evidenceReviewLabels[item.reviewStatus]}
          </Badge>
        </div>
        <h2 className="mt-3 line-clamp-2 text-base font-bold text-on-surface">
          {item.activityTitle}
        </h2>
        <p className="mt-1 text-xs font-semibold text-on-surface-variant">
          {item.organizationName}
        </p>
        <div className="mt-3 grid gap-2 text-xs text-on-surface-variant sm:grid-cols-2">
          <span className="min-w-0 truncate">
            Sinh viên: <strong className="text-on-surface">{item.studentEmail}</strong>
          </span>
          <span className="min-w-0 truncate">
            File: <strong className="text-on-surface">{item.fileName}</strong>
          </span>
          <span>{formatEvidenceSize(item.sizeBytes)}</span>
          <span>{formatDateTime(item.createdAt)}</span>
        </div>
        <div className="mt-4 flex flex-wrap gap-2">
          <Button
            onClick={() => startTransition(() => void onView(item))}
            size="sm"
            type="button"
            variant="outline"
          >
            <Icon name="visibility" className="text-base" />
            Xem file
          </Button>
          {item.activitySlug ? (
            <Button asChild size="sm" type="button" variant="ghost">
              <a href={`/activities/${item.activitySlug}`} target="_blank" rel="noreferrer">
                <Icon name="open_in_new" className="text-base" />
                Mở hoạt động
              </a>
            </Button>
          ) : null}
        </div>
      </div>

      <form
        className="flex flex-col gap-3 rounded-xl bg-surface-container-low/60 p-3"
        onSubmit={(event) => {
          event.preventDefault();
          startTransition(() => void onSave(item, draft));
        }}
      >
        <label className="flex flex-col gap-1.5 text-xs font-semibold text-on-surface-variant">
          Trạng thái review
          <Select
            onChange={(event) =>
              setDraft((current) => ({
                ...current,
                status: event.target.value as EvidenceReviewStatus,
              }))
            }
            value={draft.status}
          >
            <option value="pending">Chờ review</option>
            <option value="accepted">Đã chấp nhận để đối chiếu</option>
            <option value="rejected">Từ chối khi đối chiếu</option>
          </Select>
        </label>
        <label className="flex flex-col gap-1.5 text-xs font-semibold text-on-surface-variant">
          Ghi chú nội bộ
          <textarea
            className="min-h-24 resize-y rounded-lg border border-outline-variant bg-surface-white px-3 py-2 text-sm text-on-surface outline-none focus:border-primary"
            maxLength={1000}
            onChange={(event) =>
              setDraft((current) => ({
                ...current,
                reviewNoteInternal: event.target.value,
              }))
            }
            placeholder="Chỉ reviewer thấy ghi chú này"
            value={draft.reviewNoteInternal}
          />
        </label>
        <p className="text-[11px] leading-relaxed text-on-surface-variant/80">
          Ghi chú nội bộ không hiển thị cho sinh viên. Review này không phải
          điểm danh hay xác nhận điểm rèn luyện chính thức.
        </p>
        <Button disabled={isPending} size="sm" type="submit">
          <Icon name="check_circle" className="text-base" />
          {isPending ? "Đang lưu..." : "Lưu review"}
        </Button>
      </form>
    </article>
  );
}

function ModeBanner({ status }: { status: EvidenceReviewProductionData["status"] }) {
  if (status.mode === "production") {
    return (
      <div className="rounded-xl border border-success/20 bg-success/10 p-4 text-xs text-on-surface-variant">
        <span className="font-bold text-success">Production: </span>
        {status.actor.email} ({status.actor.role}) đang review qua Supabase RLS.
      </div>
    );
  }

  return (
    <div className="rounded-xl border border-warning/20 bg-warning/10 p-4 text-xs text-on-surface-variant">
      <span className="font-bold text-warning">Demo/local fallback: </span>
      {status.message} Dữ liệu demo chỉ dùng ở dev/test/preview, không phải nguồn
      production.
    </div>
  );
}
