"use client";

import * as React from "react";
import Link from "next/link";
import Image from "next/image";
import type { Route } from "next";
import { usePathname } from "next/navigation";
import { Button } from "@/components/ui/button";
import { useAppData } from "@/components/providers/app-data-provider";
import { cn } from "@/lib/utils";
import { Icon } from "@/components/ui/icon";
import { ThemeToggle } from "@/components/ui/theme-toggle";

class ThemeToggleBoundary extends React.Component<
  { children: React.ReactNode },
  { hasError: boolean }
> {
  state = { hasError: false };

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  render() {
    if (this.state.hasError) {
      return null;
    }

    return this.props.children;
  }
}

type AppShellProps = {
  children: React.ReactNode;
  boxed?: boolean;
};

export function AppShell({ children, boxed = true }: AppShellProps) {
  const pathname = usePathname();
  const { logout, session } = useAppData();
  const navItems = [
    { href: "/", label: "Khám phá", iconName: "home" },
    { href: "/fanpages", label: "Fanpage", iconName: "share" },
    ...(session ? [{ href: "/saved", label: "Đã lưu", iconName: "bookmark" }] : []),
    ...(session?.role === "student" ? [{ href: "/registrations", label: "Đã đăng ký", iconName: "how_to_reg" }] : []),
    ...(session?.role === "admin" || session?.role === "organizer"
      ? [{ href: "/admin", label: "Quản trị", iconName: "admin_panel_settings" }]
      : []),
    ...(session?.role === "admin" || session?.role === "organizer"
      ? [{ href: "/admin/evidence", label: "Review minh chứng", iconName: "pending_actions" }]
      : []),
  ] as const;

  return (
    <div className="flex min-h-screen flex-col bg-background">
      <header className="sticky top-0 z-20 border-b border-outline-variant bg-surface-white/90 backdrop-blur-md h-16 shadow-[0_1px_2px_rgba(0,85,165,0.05)]">
        <div className="flex h-full w-full items-center justify-between px-4 sm:px-6 lg:px-8">
          <Link className="flex shrink-0 items-center gap-2 hover:opacity-90 transition-opacity sm:gap-2.5" href="/">
            <Image
              alt="Trường Đại học Thủ Dầu Một"
              className="h-8 w-auto sm:h-9"
              height={91}
              priority
              src="/tdmu-logo.svg"
              width={244}
            />
            <span className="hidden h-6 w-px bg-outline-variant sm:block" />
            <span className="hidden text-sm font-bold tracking-tight text-primary-strong sm:inline">
              Hoạt động
            </span>
          </Link>

          <nav aria-label="Điều hướng chính" className="flex h-full min-w-0 flex-1 items-center justify-center overflow-x-auto overflow-y-hidden">
            <div className="flex h-full items-center gap-1">
              {navItems.map((item) => {
                const active =
                  item.href === "/"
                    ? pathname === "/"
                    : item.href === "/admin"
                      ? pathname === "/admin" ||
                        pathname.startsWith("/admin/activities") ||
                        pathname.startsWith("/admin/imports") ||
                        pathname.startsWith("/admin/organizations")
                      : pathname.startsWith(item.href);

                return (
                  <Link
                    className={cn(
                      "relative inline-flex h-16 shrink-0 items-center gap-1.5 px-3 text-sm font-semibold transition-colors border-b-2 cursor-pointer",
                      active
                        ? "text-primary-strong border-primary-strong bg-surface-container-low/60"
                        : "text-on-surface-variant border-transparent hover:text-primary hover:bg-surface-container-low/40",
                    )}
                    href={item.href as Route}
                    key={item.href}
                  >
                    <Icon name={item.iconName} className="text-lg shrink-0" />
                    <span className="whitespace-nowrap">{item.label}</span>
                  </Link>
                );
              })}
            </div>
          </nav>

          <div className="ml-auto flex shrink-0 items-center gap-2 md:gap-3 text-on-surface-variant">
            <ThemeToggleBoundary>
              <ThemeToggle />
            </ThemeToggleBoundary>
            {session ? (
              <>
                <div className="hidden items-center rounded-full bg-surface-container-low/70 px-3 py-1.5 sm:flex">
                  <span className="max-w-40 truncate text-sm font-semibold text-on-surface">
                    {session.name}
                  </span>
                </div>
                <Button
                  aria-label="Đăng xuất"
                  onClick={logout}
                  size="sm"
                  variant="ghost"
                  className="text-on-surface-variant hover:text-coral cursor-pointer h-9 px-3 rounded-lg hover:bg-coral-surface/60"
                >
                  <Icon name="logout" className="text-lg mr-1" />
                  <span className="hidden sm:inline">Đăng xuất</span>
                </Button>
              </>
            ) : (
              <Button asChild size="sm" className="cursor-pointer h-9 px-4 rounded-lg font-semibold">
                <Link href={"/login" as Route}>
                  <Icon name="login" className="text-lg mr-1" />
                  <span>Đăng nhập</span>
                </Link>
              </Button>
            )}
          </div>
        </div>
      </header>

      <main className="w-full flex-1">
        {boxed ? (
          <div className="w-full px-4 py-6 sm:px-6 lg:px-8">
            {children}
          </div>
        ) : (
          children
        )}
      </main>

      <footer className="w-full bg-primary-container text-white py-10 mt-auto">
        <div className="w-full px-4 sm:px-6 lg:px-8 flex flex-col gap-6 md:flex-row md:justify-between md:items-center">
          <div className="flex items-center gap-2.5">
            <Image
              alt="Trường Đại học Thủ Dầu Một"
              className="h-8 w-auto"
              height={91}
              src="/tdmu-logo-white.svg"
              width={244}
            />
            <span className="h-7 w-px bg-white/25" />
            <div className="flex flex-col leading-tight">
              <span className="font-extrabold text-white tracking-tight">TDMU Hoạt động</span>
              <span className="text-[11px] text-on-primary-container/80">Kết nối sinh viên với hoạt động trường</span>
            </div>
          </div>
          <div className="flex flex-wrap gap-x-5 gap-y-2 text-sm text-on-primary-container/85">
            <Link href="/" className="hover:text-white transition-colors">Khám phá</Link>
            <Link href="/saved" className="hover:text-white transition-colors">Hoạt động quan tâm</Link>
          </div>
          <p className="text-xs text-on-primary-container/70">
            © {new Date().getFullYear()} Đại học Thủ Dầu Một.
          </p>
        </div>
      </footer>
    </div>
  );
}
