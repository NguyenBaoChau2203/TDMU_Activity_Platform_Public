# Supabase Local Migration Smoke Test Plan

## Status

Latest status, 2026-06-06:

- Reusable local smoke automation now lives at `scripts/supabase-smoke.ps1`.
- Run it with `pnpm supabase:smoke` from the repo root.
- The script checks Docker CLI, Docker engine, Supabase CLI through `pnpm dlx supabase`,
  starts the local Supabase stack when needed, runs `supabase db reset`, and executes
  `supabase/smoke/activity_rls_smoke.sql` inside the local database container.
- `pnpm supabase:smoke` passed locally after the wrapper was adjusted to treat native
  command stderr/progress output separately from process exit codes.
- It is local-only and intentionally not part of default GitHub Actions CI because it
  requires Docker and the Supabase local stack.
- It does not use Supabase cloud, `.env` files, service-role keys, or production secrets.
- `docker --version` passed.
- `docker info` passed outside the sandbox; Docker Desktop engine is running.
- `pnpm dlx supabase --version` passed outside the sandbox and returned `2.105.0`.
- `pnpm dlx supabase init` created local `supabase/config.toml` and `supabase/.gitignore`.
- `pnpm dlx supabase start` passed and started local containers.
- `pnpm dlx supabase db reset` passed after the migration grant patch; the only warning was missing optional `supabase/seed.sql`.
- SQL smoke checks passed for public projection visibility, audit-column exposure, student email function, and profile student-domain guard.
- Local Supabase containers were stopped with `pnpm dlx supabase stop` after smoke.
- No Supabase cloud project, `.env`, Docker install, committed local runtime data, or recorded local generated keys were created.

Earlier status below is superseded and kept only as historical context.

Chưa chạy được Supabase local smoke test trong phiên 2026-06-06.

Kết quả prerequisite mới nhất:

- `docker --version` failed: Docker CLI không có trong PATH của shell này.
- `docker info` failed: Docker CLI không có trong PATH của shell này.
- `pnpm dlx supabase --version` chạy được sau sandbox escalation approval và trả về `2.105.0`.

Vì Docker CLI không khả dụng từ shell hiện tại, không chạy `supabase start`, `supabase db reset`, hoặc SQL smoke checks.

Không tạo Supabase cloud project, không tạo `.env`, không cài Docker Desktop, không tạo secret.

## Scope

Smoke test nay chi kiem tra migration Phase 2 foundation:

- `supabase/migrations/202606060001_phase2_foundation.sql`
- `supabase/migrations/202606060002_public_activity_projection.sql`
- `supabase/migrations/202606060003_admin_activity_crud_boundary.sql`

Khong kiem tra crawler, Facebook API, QR check-in, evidence, payment, mobile app, AI recommendation, hoac complex RBAC.

## Prerequisites

- Supabase CLI kha dung tren may local.
- Docker runtime da duoc cai san va dang chay.
- Repo o trang thai sach hoac cac thay doi dang duoc review ro rang.
- Khong co `.env` that trong repo.

Kiem tra:

```txt
pnpm dlx supabase --version
docker --version
git status --short --untracked-files=all
```

## Reusable Local Smoke Script

Preferred local command:

```txt
pnpm supabase:smoke
```

What it does:

- Checks Docker CLI availability.
- Checks that the Docker engine is running.
- Checks Supabase CLI availability through `pnpm dlx supabase --version`.
- Starts the local Supabase stack only when the local database container is not already running.
- Runs `pnpm dlx supabase db reset`.
- Runs `supabase/smoke/activity_rls_smoke.sql` with `psql` inside the local Supabase database container.
- Redacts Supabase CLI output lines that may contain local generated secrets.
- Fails fast with a clear `FAIL` message and exits non-zero.
- Prints `PASS Supabase local smoke checks passed.` when all assertions pass.

The SQL smoke currently asserts:

- Anonymous access to `public.public_activities` sees the published smoke activity.
- Draft and pending smoke activities do not appear in `public.public_activities`.
- `public.public_activities` does not expose `created_by` or `approved_by`.
- `anon` and `authenticated` have no grants on activity audit columns.
- `anon` and `authenticated` do not have broad table-level `SELECT`, `INSERT`, or `UPDATE` grants on `public.activities`.
- Public projection grants are read-only.
- RLS is enabled on `public.activities`.
- The public activity SELECT policy is scoped to `published` rows for `anon` and `authenticated`.
- `public.is_student_email` only accepts `@student.tdmu.edu.vn`.
- Authenticated admin can create and publish an activity through RLS.
- Authenticated organizer can create an activity only for its assigned organization.
- Authenticated organizer cannot create an activity for another organization.
- Authenticated student cannot create or update activities.
- Trigger-managed audit fields are set for admin create/publish and remain absent from the public projection.

The script uses local Docker/Postgres access for smoke assertions. It must not be used
as proof of production cloud configuration.

## Safe Local Setup

Chi thuc hien cac buoc nay khi Supabase CLI va Docker da kha dung:

```txt
pnpm dlx supabase init
pnpm dlx supabase start
pnpm dlx supabase db reset
```

Neu `supabase init` tao file config, review noi dung truoc khi commit. Khong commit secret, `.env`, hoac output runtime local.

## Smoke Data

Chay trong SQL editor/local psql cua Supabase sau khi migration apply thanh cong.

```sql
insert into public.faculties (slug, name)
values ('khoa-cong-nghe-thong-tin', 'Khoa Cong nghe thong tin')
returning id;

insert into public.organizations (slug, name, type)
values ('doan-truong', 'Doan truong', 'youth_union')
returning id;

insert into public.activity_categories (slug, name)
values ('cong-dong', 'Cong dong')
returning id;
```

Dung cac UUID vua tra ve de tao activity published va draft:

```sql
insert into public.activities (
  slug,
  title,
  summary,
  description,
  organization_id,
  category_id,
  start_time,
  location,
  mode,
  source_type,
  status
)
values
  (
    'published-smoke',
    'Published smoke activity',
    'Visible public projection row',
    'Published row for local migration smoke test.',
    '<organization_id>',
    '<category_id>',
    '2026-06-30 08:00:00+07',
    'Hoi truong',
    'offline',
    'manual',
    'published'
  ),
  (
    'draft-smoke',
    'Draft smoke activity',
    'Must stay private',
    'Draft row for local migration smoke test.',
    '<organization_id>',
    '<category_id>',
    '2026-07-01 08:00:00+07',
    'Phong A',
    'offline',
    'manual',
    'draft'
  );
```

## Required Checks

### 1. Public projection returns only published activities

```sql
select slug, status
from public.public_activities
order by slug;
```

Expected:

- Includes `published-smoke`.
- Does not include `draft-smoke`.

### 2. Public projection does not expose audit UUIDs

```sql
select column_name
from information_schema.columns
where table_schema = 'public'
  and table_name = 'public_activities'
  and column_name in ('created_by', 'approved_by')
order by column_name;
```

Expected: zero rows.

### 3. Anonymous does not read full activities audit columns

Trong local Supabase, kiem tra grant:

```sql
select grantee, privilege_type
from information_schema.role_table_grants
where table_schema = 'public'
  and table_name = 'activities'
  and grantee in ('anon', 'authenticated')
order by grantee, privilege_type;
```

Expected:

- `anon` and `authenticated` do not have full-table unrestricted `select`.
- Any public select access is column-scoped to projection fields and still filtered by RLS.

Also verify audit columns are not column-granted:

```sql
select grantee, column_name, privilege_type
from information_schema.column_privileges
where table_schema = 'public'
  and table_name = 'activities'
  and grantee in ('anon', 'authenticated')
  and column_name in ('created_by', 'approved_by')
order by grantee, column_name;
```

Expected: zero rows.

### 4. Student email guard function works

```sql
select
  public.is_student_email('2250001@student.tdmu.edu.vn') as student_email_ok,
  public.is_student_email('admin@tdmu.edu.vn') as staff_email_rejected,
  public.is_student_email('visitor@gmail.com') as external_email_rejected;
```

Expected:

- `student_email_ok = true`
- `staff_email_rejected = false`
- `external_email_rejected = false`

### 5. Profile student domain guard works

```sql
insert into public.profiles (id, email, display_name, role)
values (extensions.gen_random_uuid(), 'visitor@gmail.com', 'External Visitor', 'student');
```

Expected: insert fails because `profiles_student_email_check` requires student profiles to use `@student.tdmu.edu.vn`.

Positive check:

```sql
insert into public.profiles (id, email, display_name, role)
values (extensions.gen_random_uuid(), '2250002@student.tdmu.edu.vn', 'Student Smoke', 'student')
returning id, email, role;
```

Expected: insert succeeds.

## Validation After Smoke

Run app validation after any committed test/config/doc change:

```txt
pnpm typecheck
pnpm lint
pnpm test
pnpm build
pnpm test:e2e
```

When the smoke test is actually run, record the following in your local notes or changelog:

- Supabase CLI version.
- Docker availability.
- Commands run.
- SQL checks pass/fail.
- Any migration warnings.
- Confirmation that no `.env`, secret, service-role key, or `.supabase` local data was committed.
