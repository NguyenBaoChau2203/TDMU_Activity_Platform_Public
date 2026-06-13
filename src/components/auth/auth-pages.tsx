"use client";

import Link from "next/link";
import Image from "next/image";
import type { Route } from "next";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { AppShell } from "@/components/layout/app-shell";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { useAppData } from "@/components/providers/app-data-provider";
import { DEV_ADMIN_ACCOUNT, STUDENT_EMAIL_DOMAIN } from "@/lib/auth";
import { isDemoModeAllowed } from "@/lib/demo-mode";
import {
  buildAuthCallbackUrl,
  getAuthErrorMessage,
} from "@/lib/supabase/auth-callback";
import {
  isSupabaseRuntimeConfigured,
  signInWithGoogleForStudents,
} from "@/lib/supabase/client";
import { Icon } from "@/components/ui/icon";

function GoogleIcon() {
  return (
    <svg className="size-4 mr-2 shrink-0" viewBox="0 0 24 24">
      <path
        fill="#4285F4"
        d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"
      />
      <path
        fill="#34A853"
        d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"
      />
      <path
        fill="#FBBC05"
        d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z"
      />
      <path
        fill="#EA4335"
        d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z"
      />
    </svg>
  );
}

export function LoginPage() {
  const { session } = useAppData();
  // The local admin demo login form is part of the localStorage prototype and
  // must never render in a real production runtime. Production admin access is
  // granted only through Supabase Auth + the profiles.role check.
  const demoAdminLoginEnabled = isDemoModeAllowed();

  return (
    <AppShell>
      <AuthCard
        title="Đăng nhập"
        description={
          demoAdminLoginEnabled
            ? `Sinh viên đăng nhập bằng Google account ${STUDENT_EMAIL_DOMAIN}. Admin prototype dùng tài khoản local demo riêng.`
            : `Sinh viên đăng nhập bằng Google account ${STUDENT_EMAIL_DOMAIN}. Quản trị viên được cấp quyền qua hệ thống.`
        }
      >
        {session ? (
          <Notice tone="success">
            Đang đăng nhập với vai trò {session.role}. Bạn có thể quay lại bảng tin hoặc vào trang quản trị nếu là admin.
          </Notice>
        ) : null}

        <StudentGoogleLogin nextPath="/" />

        {demoAdminLoginEnabled ? <StudentDemoLoginForm /> : null}

        {demoAdminLoginEnabled ? <AdminDemoLoginForm /> : null}
      </AuthCard>
    </AppShell>
  );
}

function StudentDemoLoginForm() {
  const router = useRouter();
  const { registerStudent } = useAppData();
  const [email, setEmail] = useState("2250001@student.tdmu.edu.vn");
  const [password, setPassword] = useState("student-demo");
  const [name, setName] = useState("Sinh viên demo");
  const [message, setMessage] = useState<string | null>(null);

  return (
    <>
      {message ? <Notice tone="error">{message}</Notice> : null}

      <div className="flex items-center gap-3 py-2">
        <div className="h-px flex-1 bg-outline-variant/60" />
        <span className="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant/70">
          Student demo local only
        </span>
        <div className="h-px flex-1 bg-outline-variant/60" />
      </div>

      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          const result = registerStudent(email, password, name);
          if (!result.ok) {
            setMessage(result.message);
            return;
          }
          setMessage(null);
          router.push("/" as Route);
        }}
      >
        <div className="flex items-center gap-2 text-sm font-bold text-on-surface">
          <Icon name="school" className="text-primary text-xl" />
          Sinh viên demo local
        </div>
        <Field label="Email sinh viên demo" htmlFor="student-demo-email">
          <Input
            id="student-demo-email"
            onChange={(event) => setEmail(event.target.value)}
            type="email"
            value={email}
            className="rounded-lg border-outline-variant focus:ring-primary text-on-surface bg-surface-white"
          />
        </Field>
        <Field label="Tên hiển thị" htmlFor="student-demo-name">
          <Input
            id="student-demo-name"
            onChange={(event) => setName(event.target.value)}
            value={name}
            className="rounded-lg border-outline-variant focus:ring-primary text-on-surface bg-surface-white"
          />
        </Field>
        <Field label="Mật khẩu demo" htmlFor="student-demo-password">
          <Input
            id="student-demo-password"
            onChange={(event) => setPassword(event.target.value)}
            type="password"
            value={password}
            className="rounded-lg border-outline-variant focus:ring-primary text-on-surface bg-surface-white"
          />
        </Field>
        <Button className="w-full font-semibold h-11 rounded-lg active:scale-[0.98] cursor-pointer" type="submit" variant="secondary">
          Vào bằng sinh viên demo
        </Button>
      </form>

      <p className="text-xs leading-relaxed text-on-surface-variant/80">
        Tài khoản này chỉ lưu trong localStorage để test luồng sinh viên: lưu,
        đăng ký, và minh chứng cá nhân. Không tạo tài khoản production.
      </p>
    </>
  );
}

function AdminDemoLoginForm() {
  const router = useRouter();
  const { login } = useAppData();
  const [email, setEmail] = useState<string>(DEV_ADMIN_ACCOUNT.email);
  const [password, setPassword] = useState<string>(DEV_ADMIN_ACCOUNT.password);
  const [message, setMessage] = useState<string | null>(null);

  return (
    <>
      {message ? <Notice tone="error">{message}</Notice> : null}

      <div className="flex items-center gap-3 py-2">
        <div className="h-px flex-1 bg-outline-variant/60" />
        <span className="text-[10px] font-bold uppercase tracking-wider text-on-surface-variant/70">
          Admin prototype local only
        </span>
        <div className="h-px flex-1 bg-outline-variant/60" />
      </div>

      <form
        className="space-y-4"
        onSubmit={(event) => {
          event.preventDefault();
          const result = login(email, password);
          if (!result.ok) {
            setMessage(result.message);
            return;
          }
          setMessage(null);
          router.push("/admin" as Route);
        }}
      >
        <div className="flex items-center gap-2 text-sm font-bold text-on-surface">
          <Icon name="shield" className="text-primary text-xl" />
          Admin demo local
        </div>
        <Field label="Email admin" htmlFor="login-email">
          <Input
            id="login-email"
            onChange={(event) => setEmail(event.target.value)}
            type="email"
            value={email}
            className="rounded-lg border-outline-variant focus:ring-primary text-on-surface bg-surface-white"
          />
        </Field>
        <Field label="Mật khẩu demo" htmlFor="login-password">
          <Input
            id="login-password"
            onChange={(event) => setPassword(event.target.value)}
            type="password"
            value={password}
            className="rounded-lg border-outline-variant focus:ring-primary text-on-surface bg-surface-white"
          />
        </Field>
        <Button className="w-full font-semibold h-11 rounded-lg active:scale-[0.98] cursor-pointer" type="submit">
          Đăng nhập admin demo
        </Button>
      </form>

      <p className="text-xs leading-relaxed text-on-surface-variant/80 border-t border-outline-variant/40 pt-4 mt-2">
        Admin dev: <span className="font-semibold text-on-surface">{DEV_ADMIN_ACCOUNT.email}</span>.
        Tài khoản này lưu cục bộ tại localStorage prototype, không tạo admin mới từ form.
      </p>
    </>
  );
}

export function RegisterPage() {
  return (
    <AppShell>
      <AuthCard
        title="Đăng nhập sinh viên bằng Google"
        description={`Chỉ tài khoản Google có đuôi email ${STUDENT_EMAIL_DOMAIN} được chấp nhận để tạo phiên đăng nhập sinh viên.`}
      >
        <StudentGoogleLogin nextPath="/" />

        <p className="text-xs leading-relaxed text-on-surface-variant/85">
          Hệ thống không tạo admin hoặc tài khoản tổ chức từ form công khai này. Nếu email không đúng domain quy định, phiên đăng nhập sẽ tự động bị xóa.
        </p>
        {isDemoModeAllowed() ? (
          <p className="text-sm text-on-surface-variant/90 border-t border-outline-variant/40 pt-4 mt-2">
            Cần vào trang quản trị prototype?{" "}
            <Link className="font-semibold text-primary hover:underline" href={"/login" as Route}>
              Mở trang đăng nhập admin demo local
            </Link>
          </p>
        ) : null}
      </AuthCard>
    </AppShell>
  );
}

function StudentGoogleLogin({ nextPath }: { nextPath: string }) {
  const [oauthMessage, setOauthMessage] = useState<string | null>(null);
  const [pending, setPending] = useState(false);
  const configured = isSupabaseRuntimeConfigured();

  useEffect(() => {
    const timer = window.setTimeout(() => {
      const params = new URLSearchParams(window.location.search);
      const callbackMessage = getAuthErrorMessage(params.get("auth_error"));

      if (callbackMessage) {
        setOauthMessage(callbackMessage);
      }
    }, 0);

    return () => window.clearTimeout(timer);
  }, []);

  return (
    <section className="space-y-4 rounded-2xl border border-primary/15 bg-surface-container-low/60 p-4">
      <div className="flex items-start gap-3">
        <div className="mt-0.5 flex size-9 shrink-0 items-center justify-center rounded-xl bg-primary text-white">
          <Icon name="login" className="text-xl" />
        </div>
        <div>
          <h2 className="text-sm font-bold text-on-surface">Đăng nhập sinh viên</h2>
          <p className="mt-1 text-xs leading-relaxed text-on-surface-variant/80">
            Sử dụng email sinh viên TDMU có kết thúc bằng{" "}
            <span className="font-bold text-primary-strong">{STUDENT_EMAIL_DOMAIN}</span>.
          </p>
        </div>
      </div>

      {oauthMessage ? <Notice tone="error">{oauthMessage}</Notice> : null}

      <Button
        variant="outline"
        size="md"
        className="w-full bg-surface-white font-bold shadow-sm h-11 rounded-lg active:scale-[0.98] cursor-pointer flex items-center justify-center"
        disabled={!configured || pending}
        onClick={async () => {
          setPending(true);
          setOauthMessage(null);

          const result = await signInWithGoogleForStudents(
            buildAuthCallbackUrl(window.location.origin, nextPath),
          );

          if (!result.ok) {
            setOauthMessage(result.message);
            setPending(false);
          }
        }}
        type="button"
      >
        <GoogleIcon />
        <span>{pending ? "Đang chuyển sang Google..." : "Đăng nhập với Google"}</span>
      </Button>

      {!configured ? (
        <p className="text-xs leading-relaxed text-error font-medium">
          Đăng nhập đang tạm thời không khả dụng. Vui lòng thử lại sau.
        </p>
      ) : null}
    </section>
  );
}

function AuthCard({
  children,
  description,
  title,
}: {
  children: React.ReactNode;
  description: string;
  title: string;
}) {
  return (
    <div className="mx-auto flex min-h-[calc(100vh-12rem)] max-w-[460px] items-center py-8">
      <section className="tradau-motif w-full rounded-2xl border border-outline-variant bg-surface-white p-6 sm:p-7 shadow-(--shadow-lift) flex flex-col gap-5">
        <div className="flex flex-col items-center text-center gap-3">
          <span className="flex h-12 items-center justify-center rounded-2xl border border-outline-variant bg-surface-white px-4 shadow-[0_2px_10px_rgba(0,85,165,0.12)]">
            <Image
              alt="Trường Đại học Thủ Dầu Một"
              className="h-7 w-auto"
              height={91}
              priority
              src="/tdmu-logo.svg"
              width={244}
            />
          </span>
          <div>
            <h1 className="text-title-md font-extrabold tracking-tight text-on-surface">{title}</h1>
            <p className="mt-1.5 text-xs leading-relaxed text-on-surface-variant/85">{description}</p>
          </div>
        </div>
        <div className="space-y-4">{children}</div>
      </section>
    </div>
  );
}

function Field({
  children,
  htmlFor,
  label,
}: {
  children: React.ReactNode;
  htmlFor: string;
  label: string;
}) {
  return (
    <label className="block space-y-1.5" htmlFor={htmlFor}>
      <span className="text-xs font-bold text-on-surface">{label}</span>
      {children}
    </label>
  );
}

function Notice({ children, tone }: { children: React.ReactNode; tone: "error" | "success" }) {
  const iconName = tone === "error" ? "error" : "check_circle";
  const className =
    tone === "error"
      ? "border-error/20 bg-error/10 text-error"
      : "border-success/20 bg-success/10 text-success";

  return (
    <div className={`flex gap-2 rounded-lg border px-3 py-2 text-xs font-semibold items-start ${className}`}>
      <Icon name={iconName} className="text-lg shrink-0 mt-0.5" />
      <span className="leading-snug">{children}</span>
    </div>
  );
}
