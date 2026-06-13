"use client";

import { useState } from "react";
import { usePathname, useRouter } from "next/navigation";
import type { Route } from "next";
import { useAppData } from "@/components/providers/app-data-provider";
import { Button } from "@/components/ui/button";
import { Icon } from "@/components/ui/icon";
import { isRegistrationOpen, registrationStatusLabel } from "@/lib/registration-status";
import { formatDateTime } from "@/lib/date-format";
import type { Activity } from "@/lib/types";

export function RegistrationControls({ activity }: { activity: Activity }) {
  const pathname = usePathname();
  const router = useRouter();
  const { cancelRegistration, getRegistrationForActivity, markActivityAttended, registerForActivity, session } =
    useAppData();
  const [pending, setPending] = useState(false);
  const [message, setMessage] = useState<string | null>(null);

  if (activity.status !== "published") {
    return null;
  }

  // Registration is a student-only workflow. A signed-in non-student
  // (admin/organizer) should not see registration controls at all; anon is
  // still shown the block so the action can route them to login.
  if (session && session.role !== "student") {
    return null;
  }

  const registration = getRegistrationForActivity(activity.id);
  const open = isRegistrationOpen(activity);

  const requireLogin = () => {
    router.push(`/login?next=${encodeURIComponent(pathname)}` as Route);
  };

  const runAction = async (action: () => Promise<{ ok: boolean; message: string }>) => {
    if (!session) {
      requireLogin();
      return;
    }

    if (session.role !== "student") {
      setMessage("Chỉ tài khoản sinh viên TDMU mới có thể đăng ký hoạt động.");
      return;
    }

    setPending(true);
    setMessage(null);
    const result = await action();
    setPending(false);

    if (!result.ok) {
      setMessage(result.message);
    }
  };

  const status = registration?.status ?? null;

  return (
    <div className="bg-surface-white rounded-2xl p-5 border border-outline-variant shadow-(--shadow-soft) flex flex-col gap-3">
      <div className="flex items-center justify-between">
        <h2 className="text-sm font-bold text-on-surface flex items-center gap-2">
          <Icon name="how_to_reg" className="text-primary text-lg" />
          Đăng ký tham gia
        </h2>
        {status ? (
          <span
            className={`inline-flex items-center rounded-full px-2.5 py-1 text-xs font-bold ${
              status === "attended"
                ? "bg-success/10 text-success"
                : status === "cancelled"
                  ? "bg-surface-container text-on-surface-variant"
                  : "bg-primary/10 text-primary"
            }`}
          >
            {registrationStatusLabel(status)}
          </span>
        ) : null}
      </div>

      {activity.registrationDeadline ? (
        <p className="text-xs text-on-surface-variant/80">
          Hạn đăng ký: <span className="font-semibold">{formatDateTime(activity.registrationDeadline)}</span>
          {!open ? <span className="ml-1 text-coral font-semibold">(Đã đóng đăng ký)</span> : null}
        </p>
      ) : null}



      <div className="flex flex-col gap-2">
        {(!status || status === "cancelled") && open ? (
          <Button
            className="w-full text-sm font-semibold h-11 rounded-lg active:scale-[0.98] cursor-pointer"
            disabled={pending}
            onClick={() => runAction(() => registerForActivity(activity.id, activity))}
            size="md"
            type="button"
          >
            <Icon name="how_to_reg" className="text-base mr-1.5" />
            {pending ? "Đang xử lý..." : status === "cancelled" ? "Đăng ký lại" : "Đăng ký"}
          </Button>
        ) : null}

        {(!status || status === "cancelled") && !open ? (
          <Button className="w-full text-sm h-11 rounded-lg" disabled size="md">
            Đã đóng đăng ký
          </Button>
        ) : null}

        {status === "registered" ? (
          <>
            <Button
              className="w-full text-sm font-semibold h-11 rounded-lg active:scale-[0.98] cursor-pointer"
              disabled={pending}
              onClick={() => runAction(() => markActivityAttended(activity.id))}
              size="md"
              variant="secondary"
              type="button"
            >
              <Icon name="task_alt" className="text-base mr-1.5" />
              {pending ? "Đang xử lý..." : "Đánh dấu đã tham gia"}
            </Button>
            <Button
              className="w-full text-sm font-semibold h-11 rounded-lg active:scale-[0.98] cursor-pointer"
              disabled={pending}
              onClick={() => runAction(() => cancelRegistration(activity.id))}
              size="md"
              variant="outline"
              type="button"
            >
              <Icon name="cancel" className="text-base mr-1.5" />
              Hủy đăng ký
            </Button>
          </>
        ) : null}
      </div>

      {!session ? (
        <p className="text-xs leading-relaxed text-on-surface-variant/80">
          Cần đăng nhập bằng tài khoản sinh viên TDMU để đăng ký.
        </p>
      ) : null}

      {message ? <p className="text-xs leading-relaxed text-coral">{message}</p> : null}
    </div>
  );
}
