"use client";

import Link from "next/link";
import type { Route } from "next";
import { LockKeyhole } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useAppData } from "@/components/providers/app-data-provider";
import { isDemoModeAllowed } from "@/lib/demo-mode";
import type { AdminProductionStatus } from "@/lib/server/admin-activity-loader";

export function AdminGuard({
  children,
  productionStatus,
}: {
  children: React.ReactNode;
  productionStatus?: AdminProductionStatus;
}) {
  const { session } = useAppData();

  // Production source of truth is the Supabase-backed admin actor.
  // A client/localStorage session with role=admin may only unlock the admin
  // surface when the demo prototype is explicitly allowed (dev/test/preview),
  // never in a real production runtime.
  const demoAdminAllowed = isDemoModeAllowed() && session?.role === "admin";

  if (productionStatus?.mode === "production" || demoAdminAllowed) {
    return <>{children}</>;
  }

  return (
    <div className="mx-auto flex min-h-[calc(100vh-7rem)] max-w-md items-center">
      <section className="w-full rounded-2xl border border-outline-variant bg-surface-white p-6 text-center shadow-(--shadow-soft)">
        <div className="mx-auto mb-3 flex size-12 items-center justify-center rounded-2xl bg-warning-surface text-warning">
          <LockKeyhole className="size-6" />
        </div>
        <h1 className="text-lg font-bold text-on-surface">
          {productionStatus?.reason === "read_failed"
            ? "Lỗi truy cập dữ liệu"
            : "Cần đăng nhập admin/organizer"}
        </h1>
        <p className="mt-2 text-sm leading-relaxed text-on-surface-variant">
          {productionStatus?.message ??
            "Trang quản trị chỉ dành cho tài khoản được cấp quyền quản trị."}
        </p>
        <p className="mt-2 text-xs leading-relaxed text-on-surface-variant/80">
          Đăng nhập sinh viên không đồng nghĩa có quyền quản trị.
        </p>
        <Button asChild className="mt-4">
          <Link href={"/login" as Route}>Đăng nhập admin/demo</Link>
        </Button>
      </section>
    </div>
  );
}
