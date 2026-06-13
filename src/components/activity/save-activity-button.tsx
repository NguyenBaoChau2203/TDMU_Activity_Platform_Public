"use client";

import { useEffect, useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import type { Route } from "next";
import { useAppData } from "@/components/providers/app-data-provider";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { Icon } from "@/components/ui/icon";
import { isProductionActivityId } from "@/lib/activity-id";
import { isLocalDemoSession } from "@/lib/auth";

type SaveActivityButtonProps = {
  activityId: string;
  className?: string;
  compact?: boolean;
  labelVisible?: boolean;
};

type Feedback = {
  tone: "error" | "success";
  text: string;
};

export function SaveActivityButton({
  activityId,
  className,
  compact = false,
  labelVisible = false,
}: SaveActivityButtonProps) {
  const pathname = usePathname();
  const router = useRouter();
  const { isActivitySaved, session, toggleSavedActivity } = useAppData();
  const [pending, setPending] = useState(false);
  const [feedback, setFeedback] = useState<Feedback | null>(null);
  const saved = isActivitySaved(activityId);
  const isDemoActivityForRealSession =
    Boolean(session && !isLocalDemoSession(session) && !isProductionActivityId(activityId));
  const demoActivityMessage = "Hoạt động dùng thử không thể lưu vào tài khoản thật.";
  const label = saved ? "Bỏ lưu hoạt động" : "Lưu hoạt động";
  const buttonLabel = isDemoActivityForRealSession ? "Hoạt động dùng thử" : label;
  const visibleLabel = isDemoActivityForRealSession
    ? "Hoạt động dùng thử"
    : pending
      ? "Đang cập nhật..."
      : saved
        ? "Đã lưu hoạt động"
        : "Lưu hoạt động";

  const handleClick = async (event: React.MouseEvent<HTMLButtonElement>) => {
    event.preventDefault();
    event.stopPropagation();

    if (!session) {
      router.push(`/login?next=${encodeURIComponent(pathname)}` as Route);
      return;
    }

    if (isDemoActivityForRealSession) {
      return;
    }

    setPending(true);
    setFeedback(null);
    const result = await toggleSavedActivity(activityId);
    setPending(false);

    if (!result.ok) {
      setFeedback({ tone: "error", text: result.message });
      return;
    }

    setFeedback({ tone: "success", text: result.message });
  };

  const iconStyle = saved ? { fontVariationSettings: "'FILL' 1" } : undefined;

  useEffect(() => {
    if (!feedback || feedback.tone === "error") return;

    const timer = window.setTimeout(() => setFeedback(null), 2200);

    return () => window.clearTimeout(timer);
  }, [feedback]);

  if (labelVisible) {
    return (
      <div className="space-y-2">
        <Button
          aria-pressed={saved}
          className={cn(
            "w-full text-sm font-semibold cursor-pointer rounded-lg h-11 transition-all active:scale-[0.98]",
            saved
              ? "border-primary/40 bg-primary/5 text-primary hover:bg-primary/10"
              : "bg-surface-container text-primary-strong hover:bg-surface-container-high",
            isDemoActivityForRealSession
              ? "cursor-not-allowed border-outline-variant bg-surface-container-low text-on-surface-variant hover:bg-surface-container-low"
              : "",
            className,
          )}
          disabled={pending || isDemoActivityForRealSession}
          onClick={handleClick}
          size="md"
          type="button"
          variant={saved ? "outline" : "secondary"}
        >
          <Icon
            name={pending ? "loader" : "bookmark"}
            className={cn("text-base mr-1.5", pending ? "animate-spin" : "")}
            style={pending ? undefined : iconStyle}
          />
          {visibleLabel}
        </Button>
        {isDemoActivityForRealSession ? (
          <p className="text-xs leading-relaxed text-on-surface-variant">
            {demoActivityMessage}
          </p>
        ) : null}
        {feedback ? (
          <p
            className={cn(
              "text-xs leading-relaxed",
              feedback.tone === "error" ? "text-coral" : "text-success",
            )}
            role={feedback.tone === "error" ? "alert" : "status"}
          >
            {feedback.text}
          </p>
        ) : null}
      </div>
    );
  }

  return (
    <button
      aria-label={buttonLabel}
      aria-pressed={saved}
      className={cn(
        "flex items-center justify-center rounded-full transition-all cursor-pointer active:scale-90",
        compact ? "size-9 bg-surface-white/85 backdrop-blur-sm shadow-sm hover:bg-white" : "h-9 px-2",
        saved
          ? "text-primary"
          : "text-on-surface-variant/70 hover:text-primary",
        isDemoActivityForRealSession
          ? "cursor-not-allowed text-on-surface-variant/45 hover:text-on-surface-variant/45"
          : "",
        className,
      )}
      disabled={pending || isDemoActivityForRealSession}
      onClick={handleClick}
      title={isDemoActivityForRealSession ? demoActivityMessage : feedback?.text ?? label}
      type="button"
    >
      <Icon
        name={pending ? "loader" : "bookmark"}
        className={cn("text-[20px]", pending ? "animate-spin" : "")}
        style={pending ? undefined : iconStyle}
      />
      {!compact ? <span className="sr-only">{buttonLabel}</span> : null}
    </button>
  );
}
