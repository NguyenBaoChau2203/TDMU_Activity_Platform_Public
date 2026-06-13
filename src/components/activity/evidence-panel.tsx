"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useAppData } from "@/components/providers/app-data-provider";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { formatDateTime } from "@/lib/date-format";
import {
  EVIDENCE_ALLOWED_MIME_TYPES,
  EVIDENCE_MAX_FILES_PER_ACTIVITY,
  formatEvidenceSize,
  isAllowedEvidenceMimeType,
} from "@/lib/participation-evidence";
import type { ParticipationEvidence } from "@/lib/types";

const ACCEPT_ATTR = EVIDENCE_ALLOWED_MIME_TYPES.join(",");

export function EvidencePanel({ activityId }: { activityId: string }) {
  const { session, listEvidence, addEvidence, deleteEvidence, getEvidenceSignedUrl } = useAppData();
  const inputRef = useRef<HTMLInputElement | null>(null);
  const [items, setItems] = useState<ParticipationEvidence[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [pendingId, setPendingId] = useState<string | null>(null);

  const isStudent = session?.role === "student";

  const loadEvidence = useCallback(async () => {
    const result = await listEvidence(activityId);

    if (!result.ok) {
      return { ok: false as const, message: result.message };
    }

    return { ok: true as const, evidence: result.evidence };
  }, [activityId, listEvidence]);

  useEffect(() => {
    if (!isStudent) {
      return;
    }

    let active = true;

    void loadEvidence().then((result) => {
      if (!active) {
        return;
      }

      setLoading(false);

      if (!result.ok) {
        setError(result.message);
        return;
      }

      setError(null);
      setItems(result.evidence);
    });

    return () => {
      active = false;
    };
  }, [isStudent, loadEvidence]);

  if (!isStudent) {
    return null;
  }

  const atLimit = items.length >= EVIDENCE_MAX_FILES_PER_ACTIVITY;

  const handleFile = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) {
      return;
    }

    if (!isAllowedEvidenceMimeType(file.type)) {
      setError("Chỉ chấp nhận ảnh JPEG, PNG, WebP hoặc PDF. Không hỗ trợ video.");
      return;
    }

    setBusy(true);
    setError(null);
    const result = await addEvidence(activityId, file);
    setBusy(false);

    if (!result.ok) {
      setError(result.message);
      return;
    }

    setItems((current) => [result.evidence, ...current]);
  };

  const handleView = async (evidenceId: string) => {
    setPendingId(evidenceId);
    setError(null);
    const result = await getEvidenceSignedUrl(evidenceId);
    setPendingId(null);

    if (!result.ok) {
      setError(result.message);
      return;
    }

    window.open(result.url, "_blank", "noopener,noreferrer");
  };

  const handleDelete = async (evidenceId: string) => {
    setPendingId(evidenceId);
    setError(null);
    const result = await deleteEvidence(evidenceId);
    setPendingId(null);

    if (!result.ok) {
      setError(result.message);
      return;
    }

    setItems((current) => current.filter((item) => item.id !== evidenceId));
  };

  return (
    <div className="bg-surface-white rounded-2xl p-5 border border-outline-variant shadow-(--shadow-soft) flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold text-on-surface flex items-center gap-2">
          <Icon name="folder_shared" className="text-primary text-lg" />
          Minh chứng cá nhân
        </h2>
        <span className="text-xs text-on-surface-variant/70">
          {items.length}/{EVIDENCE_MAX_FILES_PER_ACTIVITY}
        </span>
      </div>

      <p className="text-xs leading-relaxed text-on-surface-variant/80">
        Minh chứng cá nhân để bạn tự lưu và đối chiếu khi cần. Chấp nhận ảnh hoặc PDF, tối đa 5MB và 1 tệp cho mỗi hoạt động.
      </p>

      <input
        ref={inputRef}
        accept={ACCEPT_ATTR}
        className="hidden"
        onChange={handleFile}
        type="file"
      />

      <Button
        className="w-full text-sm font-semibold h-11 rounded-lg active:scale-[0.98] cursor-pointer"
        disabled={busy || atLimit}
        onClick={() => inputRef.current?.click()}
        size="md"
        type="button"
        variant="secondary"
      >
        <Icon name="upload_file" className="text-base mr-1.5" />
        {busy ? "Đang tải lên..." : atLimit ? "Đã có 1 tệp minh chứng" : "Tải minh chứng lên"}
      </Button>

      {loading ? (
        <p className="text-xs text-on-surface-variant/70">Đang tải minh chứng...</p>
      ) : items.length === 0 ? (
        <p className="text-xs text-on-surface-variant/70">Chưa có minh chứng cá nhân.</p>
      ) : (
        <ul className="flex flex-col gap-2">
          {items.map((item) => {
            return (
              <li
                className="flex items-center gap-2 rounded-lg border border-outline-variant bg-surface-container-low/60 p-2.5"
                key={item.id}
              >
                <Icon
                  name={item.mimeType === "application/pdf" ? "picture_as_pdf" : "image"}
                  className="text-primary text-lg shrink-0"
                />
                <div className="min-w-0 flex-1">
                  <p className="truncate text-xs font-semibold text-on-surface">{item.fileName}</p>
                  <p className="text-[11px] text-on-surface-variant/70">
                    {formatEvidenceSize(item.sizeBytes)} · {formatDateTime(item.createdAt)}
                  </p>
                </div>
                <button
                  aria-label="Xem minh chứng"
                  className="flex size-8 items-center justify-center rounded-lg text-on-surface-variant hover:bg-surface-container hover:text-primary cursor-pointer disabled:opacity-50"
                  disabled={pendingId === item.id}
                  onClick={() => handleView(item.id)}
                  type="button"
                >
                  <Icon name="visibility" className="text-base" />
                </button>
                <button
                  aria-label="Xóa minh chứng"
                  className="flex size-8 items-center justify-center rounded-lg text-on-surface-variant hover:bg-coral-surface/60 hover:text-coral cursor-pointer disabled:opacity-50"
                  disabled={pendingId === item.id}
                  onClick={() => handleDelete(item.id)}
                  type="button"
                >
                  <Icon name="delete" className="text-base" />
                </button>
              </li>
            );
          })}
        </ul>
      )}

      {error ? <p className="text-xs leading-relaxed text-coral">{error}</p> : null}
    </div>
  );
}
