"use client";

import { useState, useEffect, useRef } from "react";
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
import { isRegistrationOpen } from "@/lib/registration-status";
import type { Activity, ParticipationEvidence, RegistrationStatus } from "@/lib/types";

const ACCEPT_ATTR = EVIDENCE_ALLOWED_MIME_TYPES.join(",");

type SavedActivityActionsProps = {
  activity: Activity;
  registrationStatus: RegistrationStatus | null;
};

export function SavedActivityActions({ activity, registrationStatus }: SavedActivityActionsProps) {
  const {
    session,
    markActivityAttended,
    listEvidence,
    addEvidence,
    deleteEvidence,
    getEvidenceSignedUrl,
    registerForActivity,
    replaceEvidence,
  } = useAppData();
  const activityId = activity.id;
  const [evidenceItems, setEvidenceItems] = useState<ParticipationEvidence[]>([]);
  const [loadingEvidence, setLoadingEvidence] = useState(false);
  const [busy, setBusy] = useState(false);
  const [pendingId, setPendingId] = useState<string | null>(null);
  const [replacingId, setReplacingId] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const isStudent = session?.role === "student";

  // Load evidence if attended
  useEffect(() => {
    if (!isStudent || registrationStatus !== "attended") {
      return;
    }

    let active = true;
    
    Promise.resolve().then(() => {
      if (active) {
        setLoadingEvidence(true);
        setError(null);
      }
    });
    
    void listEvidence(activityId).then((result) => {
      if (!active) return;
      setLoadingEvidence(false);
      if (result.ok) {
        setEvidenceItems(result.evidence);
      } else {
        setError(result.message);
      }
    });

    return () => {
      active = false;
    };
  }, [activityId, isStudent, registrationStatus, listEvidence]);

  if (!isStudent) return null;

  const open = isRegistrationOpen(activity);

  const handleRegister = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();

    setBusy(true);
    setError(null);
    const result = await registerForActivity(activityId, activity);
    setBusy(false);

    if (!result.ok) {
      setError(result.message);
    }
  };

  const handleMarkAttended = async (e: React.MouseEvent) => {
    e.preventDefault();
    e.stopPropagation();
    
    setBusy(true);
    setError(null);
    const result = await markActivityAttended(activityId);
    setBusy(false);
    
    if (!result.ok) {
      setError(result.message);
    }
  };

  const handleReplaceClick = (e: React.MouseEvent, evidenceId: string) => {
    e.preventDefault();
    e.stopPropagation();

    setReplacingId(evidenceId);
    fileInputRef.current?.click();
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = "";

    if (!file) {
      setReplacingId(null);
      return;
    }

    if (!isAllowedEvidenceMimeType(file.type)) {
      setError("Chỉ chấp nhận ảnh JPEG, PNG, WebP hoặc PDF. Không hỗ trợ video.");
      setReplacingId(null);
      return;
    }

    setBusy(true);
    setError(null);

    const currentReplacingId = replacingId;

    if (currentReplacingId) {
      if (!confirm("Bạn có chắc chắn muốn thay thế minh chứng này bằng tệp mới?")) {
        setBusy(false);
        setReplacingId(null);
        return;
      }

      const replaceResult = await replaceEvidence(activityId, currentReplacingId, file);
      setBusy(false);
      setReplacingId(null);

      if (!replaceResult.ok) {
        setError(replaceResult.message);
        return;
      }

      setEvidenceItems((current) => [
        replaceResult.evidence,
        ...current.filter(
          (item) => item.id !== currentReplacingId && item.id !== replaceResult.evidence.id,
        ),
      ]);
    } else {
      // Normal upload flow (no replacing)
      const result = await addEvidence(activityId, file);
      setBusy(false);
      if (!result.ok) {
        setError(result.message);
        return;
      }
      setEvidenceItems((current) => [result.evidence, ...current]);
    }
  };

  const handleViewEvidence = async (e: React.MouseEvent, evidenceId: string) => {
    e.preventDefault();
    e.stopPropagation();
    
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

  const handleDeleteEvidence = async (e: React.MouseEvent, evidenceId: string) => {
    e.preventDefault();
    e.stopPropagation();
    
    if (!confirm("Bạn có chắc chắn muốn xóa minh chứng này?")) return;

    setPendingId(evidenceId);
    setError(null);
    const result = await deleteEvidence(evidenceId);
    setPendingId(null);

    if (!result.ok) {
      setError(result.message);
      return;
    }

    setEvidenceItems((current) => current.filter((item) => item.id !== evidenceId));
  };

  const atLimit = evidenceItems.length >= EVIDENCE_MAX_FILES_PER_ACTIVITY;

  return (
    <div 
      className="mt-3 border-t border-outline-variant/60 pt-3 flex flex-col gap-2.5"
      onClick={(e) => {
        // Prevent clicking inside the actions panel from navigating to details page
        e.preventDefault();
        e.stopPropagation();
      }}
    >
      <input
        ref={fileInputRef}
        accept={ACCEPT_ATTR}
        className="hidden"
        onChange={handleFileUpload}
        type="file"
      />

      {(!registrationStatus || registrationStatus === "cancelled") && (
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 bg-surface-container-low rounded-xl p-3 border border-outline-variant/60">
          <div className="flex items-center gap-2">
            <span className="flex size-7 items-center justify-center rounded-lg bg-surface-variant text-on-surface-variant shrink-0">
              <Icon name="info" className="text-base" />
            </span>
            <p className="text-xs text-on-surface font-medium">Bạn chưa đăng ký hoạt động này.</p>
          </div>
          {open ? (
            <Button
              className="text-xs font-semibold h-9 rounded-lg shrink-0 cursor-pointer"
              disabled={busy}
              onClick={handleRegister}
              size="sm"
            >
              <Icon name="how_to_reg" className="text-sm mr-1" />
              {busy ? "Đang xử lý..." : registrationStatus === "cancelled" ? "Đăng ký lại" : "Đăng ký tham gia"}
            </Button>
          ) : (
            <Button
              className="text-xs font-semibold h-9 rounded-lg shrink-0"
              disabled
              size="sm"
              variant="outline"
            >
              Đã đóng đăng ký
            </Button>
          )}
        </div>
      )}

      {registrationStatus === "registered" && (
        <Button
          className="w-full text-xs font-semibold h-9 rounded-lg cursor-pointer"
          disabled={busy}
          onClick={handleMarkAttended}
          size="sm"
          variant="secondary"
        >
          <Icon name="task_alt" className="text-sm mr-1" />
          {busy ? "Đang cập nhật..." : "Đánh dấu đã tham gia"}
        </Button>
      )}

      {registrationStatus === "attended" && (
        <div className="flex flex-col gap-2 bg-success/5 rounded-xl p-3 border border-success/15">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2">
              <span className="flex size-7 items-center justify-center rounded-lg bg-success/10 text-success shrink-0">
                <Icon name="task_alt" className="text-base" />
              </span>
              <div>
                <p className="text-xs font-bold text-success">Đã tự đánh dấu tham gia</p>
                <p className="text-[11px] text-on-surface-variant/80">
                  {evidenceItems.length > 0
                    ? `Đã tải lên ${evidenceItems.length} tệp minh chứng`
                    : "Chưa có minh chứng cho hoạt động này"}
                </p>
              </div>
            </div>
            
            {!atLimit && (
              <Button
                className="text-xs font-semibold h-8 rounded-lg cursor-pointer bg-white text-success border border-success/30 hover:bg-success/5 active:scale-[0.98]"
                disabled={busy}
                onClick={() => fileInputRef.current?.click()}
                size="sm"
                variant="outline"
              >
                <Icon name="upload_file" className="text-sm mr-1" />
                Upload minh chứng
              </Button>
            )}
          </div>

          {loadingEvidence ? (
            <p className="text-[11px] text-on-surface-variant/60">Đang tải minh chứng...</p>
          ) : evidenceItems.length > 0 ? (
            <ul className="flex flex-col gap-1.5 mt-1">
              {evidenceItems.map((item) => {
                return (
                  <li
                    className="flex items-center justify-between rounded-lg border border-outline-variant bg-white p-2 text-xs"
                    key={item.id}
                  >
                    <div className="flex items-center gap-2 min-w-0 flex-1">
                      <Icon
                        name={item.mimeType === "application/pdf" ? "picture_as_pdf" : "image"}
                        className="text-primary text-base shrink-0"
                      />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-medium text-on-surface">{item.fileName}</p>
                        <p className="text-[10px] text-on-surface-variant/60">
                          {formatEvidenceSize(item.sizeBytes)} · {formatDateTime(item.createdAt)}
                        </p>
                      </div>
                    </div>
                    
                    <div className="flex items-center gap-2.5 shrink-0 ml-2">
                      <div className="flex items-center gap-0.5">
                        <button
                          aria-label="Xem minh chứng"
                          className="flex size-7 items-center justify-center rounded-lg text-on-surface-variant hover:bg-surface-container hover:text-primary cursor-pointer disabled:opacity-50"
                          disabled={pendingId === item.id || busy}
                          onClick={(e) => handleViewEvidence(e, item.id)}
                          title="Xem minh chứng"
                          type="button"
                        >
                          <Icon name="visibility" className="text-sm" />
                        </button>
                        <button
                          aria-label="Sửa/Thay minh chứng"
                          className="flex size-7 items-center justify-center rounded-lg text-on-surface-variant hover:bg-surface-container hover:text-primary cursor-pointer disabled:opacity-50"
                          disabled={pendingId === item.id || busy}
                          onClick={(e) => handleReplaceClick(e, item.id)}
                          title="Sửa/Thay tệp minh chứng"
                          type="button"
                        >
                          <Icon name="edit" className="text-sm" />
                        </button>
                        <button
                          aria-label="Xóa minh chứng"
                          className="flex size-7 items-center justify-center rounded-lg text-on-surface-variant hover:bg-coral-surface/60 hover:text-coral cursor-pointer disabled:opacity-50"
                          disabled={pendingId === item.id || busy}
                          onClick={(e) => handleDeleteEvidence(e, item.id)}
                          title="Xóa minh chứng"
                          type="button"
                        >
                          <Icon name="delete" className="text-sm" />
                        </button>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          ) : null}
        </div>
      )}

      {error && (
        <p className="text-[11px] font-semibold text-coral leading-normal mt-1">{error}</p>
      )}
    </div>
  );
}
