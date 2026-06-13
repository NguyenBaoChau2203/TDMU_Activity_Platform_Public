import { afterEach, describe, expect, it, vi } from "vitest";
import { readFileSync } from "node:fs";
import path from "node:path";
import {
  assertStudentSignupAllowed,
  guardStudentSignupEmail,
} from "@/lib/student-signup-guard";
import {
  getPublicActivitySelectColumns,
  assertPublicActivityProjectionSafe,
  activityFromPublicActivityRow,
} from "@/lib/supabase/public-activities";
import { getSupabasePublicConfig, hasSupabasePublicConfig } from "@/lib/supabase/config";
import {
  AUTH_CALLBACK_ERRORS,
  buildAuthCallbackUrl,
  buildLoginRedirectUrl,
  getAuthCallbackDecision,
  sanitizeAuthRedirectPath,
} from "@/lib/supabase/auth-callback";

describe("student signup guard", () => {
  it("allows only TDMU student emails to create student profiles", () => {
    expect(guardStudentSignupEmail("  2250001@STUDENT.TDMU.EDU.VN ").allowed).toBe(true);

    const rejected = guardStudentSignupEmail("visitor@gmail.com");

    expect(rejected.allowed).toBe(false);
    expect(rejected.normalizedEmail).toBe("visitor@gmail.com");
  });

  it("throws before a non-student email can create a student profile", () => {
    expect(assertStudentSignupAllowed("2250001@student.tdmu.edu.vn")).toEqual({
      allowed: true,
      normalizedEmail: "2250001@student.tdmu.edu.vn",
      profileRole: "student",
    });
    expect(() => assertStudentSignupAllowed("admin@tdmu.edu.vn")).toThrow(
      "Chi email sinh vien dang @student.tdmu.edu.vn duoc tao profile student.",
    );
  });
});

describe("supabase runtime config", () => {
  afterEach(() => {
    vi.unstubAllEnvs();
  });

  it("stays disabled until public Supabase env vars are configured", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "");

    expect(getSupabasePublicConfig()).toBeNull();
    expect(hasSupabasePublicConfig()).toBe(false);
  });

  it("uses only the public URL and anon key", () => {
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_URL", "https://example.supabase.co");
    vi.stubEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY", "anon-key");
    vi.stubEnv("SUPABASE_SERVICE_ROLE_KEY", "must-not-be-read");

    expect(getSupabasePublicConfig()).toEqual({
      url: "https://example.supabase.co",
      anonKey: "anon-key",
    });
  });
});

describe("Google OAuth callback guard", () => {
  it("allows authenticated Google users only when the email is a TDMU student address", () => {
    expect(getAuthCallbackDecision("2250001@student.tdmu.edu.vn", "/")).toEqual({
      allowed: true,
      email: "2250001@student.tdmu.edu.vn",
      next: "/",
      role: "student",
    });

    expect(getAuthCallbackDecision("visitor@gmail.com", "/admin")).toMatchObject({
      allowed: false,
      error: AUTH_CALLBACK_ERRORS.invalidStudentEmail,
      next: "/admin",
    });
  });

  it("sanitizes callback redirects to same-origin paths", () => {
    expect(sanitizeAuthRedirectPath("/activities/ngay-hoi")).toBe("/activities/ngay-hoi");
    expect(sanitizeAuthRedirectPath("https://evil.example/phish")).toBe("/");
    expect(sanitizeAuthRedirectPath("//evil.example/phish")).toBe("/");
    expect(sanitizeAuthRedirectPath("/\nadmin")).toBe("/");

    expect(buildAuthCallbackUrl("https://tdmu.example", "/activities/demo")).toBe(
      "https://tdmu.example/auth/callback?next=%2Factivities%2Fdemo",
    );
    expect(
      buildLoginRedirectUrl("https://tdmu.example", AUTH_CALLBACK_ERRORS.invalidStudentEmail, "//evil.example").toString(),
    ).toBe("https://tdmu.example/login?auth_error=invalid_student_email&next=%2F");
  });

  it("keeps the callback route wired to the domain-level guard", () => {
    const callbackRoute = readFileSync(
      path.join(process.cwd(), "src/app/auth/callback/route.ts"),
      "utf8",
    );

    expect(callbackRoute).toContain("exchangeCodeForSession");
    expect(callbackRoute).toContain("getAuthCallbackDecision(user.email");
    expect(callbackRoute).toContain("clearSupabaseAuthCookies");
  });
});

describe("public activity projection", () => {
  it("does not expose activity audit UUID columns", () => {
    expect(getPublicActivitySelectColumns()).not.toContain("created_by");
    expect(getPublicActivitySelectColumns()).not.toContain("approved_by");
    expect(getPublicActivitySelectColumns()).not.toContain("raw_text");
    expect(getPublicActivitySelectColumns()).not.toContain("source_import_id");
    expect(() => assertPublicActivityProjectionSafe()).not.toThrow();
    expect(() => assertPublicActivityProjectionSafe(["id", "created_by"])).toThrow(
      "Public activity projection exposes audit columns: created_by",
    );
    expect(() => assertPublicActivityProjectionSafe(["id", "raw_text"])).toThrow(
      "Public activity projection exposes private import columns: raw_text",
    );
    expect(() => assertPublicActivityProjectionSafe(["id", "source_import_id"])).toThrow(
      "Public activity projection exposes private import columns: source_import_id",
    );
  });

  it("maps a published projection row to the local activity contract", () => {
    expect(
      activityFromPublicActivityRow({
        id: "activity-1",
        slug: "ngay-hoi",
        title: "Ngay hoi sinh vien",
        summary: null,
        description: "Mo ta",
        organization_id: "org-1",
        category_id: "cat-1",
        faculty_id: null,
        start_time: "2026-06-30T01:00:00.000Z",
        end_time: null,
        registration_deadline: null,
        location: null,
        mode: "offline",
        registration_url: null,
        source_url: "https://tdmu.edu.vn",
        source_type: "manual",
        source_published_at: null,
        poster_url: null,
        status: "published",
      }),
    ).toEqual({
      id: "activity-1",
      slug: "ngay-hoi",
      title: "Ngay hoi sinh vien",
      summary: undefined,
      description: "Mo ta",
      organizationId: "org-1",
      categoryId: "cat-1",
      facultyId: undefined,
      tagIds: [],
      startTime: "2026-06-30T01:00:00.000Z",
      endTime: undefined,
      registrationDeadline: undefined,
      location: undefined,
      mode: "offline",
      registrationUrl: undefined,
      sourceUrl: "https://tdmu.edu.vn",
      sourceType: "manual",
      sourcePublishedAt: undefined,
      posterUrl: undefined,
      status: "published",
    });
  });

  it("keeps the SQL view RLS-aware without granting audit columns", () => {
    const migrationSql = readFileSync(
      path.join(process.cwd(), "supabase/migrations/202606060002_public_activity_projection.sql"),
      "utf8",
    );
    const viewSelect = migrationSql.slice(
      migrationSql.indexOf("select"),
      migrationSql.indexOf("from public.activities"),
    );
    const publicActivityGrant = migrationSql.slice(
      migrationSql.indexOf("grant select ("),
      migrationSql.indexOf(") on table public.activities"),
    );

    expect(migrationSql).toContain("security_invoker = true");
    expect(migrationSql).toContain('drop policy if exists "Public can read published activities"');
    expect(migrationSql).toContain("using (status = 'published')");
    expect(migrationSql).toContain("revoke all on table public.activities from authenticated");
    expect(migrationSql).not.toContain("grant select, insert, update, delete on table public.activities");
    expect(migrationSql).not.toContain("grant insert, update, delete on table public.activities to authenticated");
    expect(migrationSql).toContain("grant delete on table public.activities to authenticated");
    expect(viewSelect).not.toContain("created_by");
    expect(viewSelect).not.toContain("approved_by");
    expect(publicActivityGrant).not.toContain("created_by");
    expect(publicActivityGrant).not.toContain("approved_by");

    const activityWriteGrants =
      migrationSql.match(/grant (?:insert|update) \([\s\S]*?\) on table public\.activities to authenticated;/g) ?? [];

    expect(activityWriteGrants).toHaveLength(2);
    expect(activityWriteGrants.join("\n")).not.toContain("created_by");
    expect(activityWriteGrants.join("\n")).not.toContain("approved_by");
  });
});

describe("admin activity CRUD RLS boundary", () => {
  it("keeps production writes behind admin/organizer role checks and trigger-managed audit fields", () => {
    const migrationSql = readFileSync(
      path.join(process.cwd(), "supabase/migrations/202606060003_admin_activity_crud_boundary.sql"),
      "utf8",
    );

    expect(migrationSql).toContain("role in ('student', 'admin', 'organizer')");
    expect(migrationSql).toContain("create or replace function public.can_manage_activity");
    expect(migrationSql).toContain("role = 'admin'");
    expect(migrationSql).toContain("role = 'organizer'");
    expect(migrationSql).toContain("organization_id = activity_organization_id");
    expect(migrationSql).toContain("new.created_by = auth.uid()");
    expect(migrationSql).toContain("new.approved_by = auth.uid()");
    expect(migrationSql).toContain('drop policy if exists "Admins can manage activities"');
    expect(migrationSql).toContain('create policy "Activity managers can insert activities"');
    expect(migrationSql).toContain('create policy "Activity managers can update activities"');
    expect(migrationSql).not.toContain("service_role");
  });

  it("allows activity deletes only for safe draft rows", () => {
    const migrationSql = readFileSync(
      path.join(process.cwd(), "supabase/migrations/202606110001_draft_activity_delete_boundary.sql"),
      "utf8",
    );

    expect(migrationSql).toContain("create or replace function public.can_delete_draft_activity");
    expect(migrationSql).toContain("target_status = 'draft'");
    expect(migrationSql).toContain("public.can_manage_activity(target_organization_id)");
    expect(migrationSql).toContain("from public.saved_activities");
    expect(migrationSql).toContain("from public.registrations");
    expect(migrationSql).toContain("from public.participation_evidence");
    expect(migrationSql).toContain('drop policy if exists "Activity managers can delete activities"');
    expect(migrationSql).toContain('create policy "Activity managers can delete draft activities"');
    expect(migrationSql).not.toContain("service_role");
  });

  it("adds public-safe organization fanpage fields and source import grants", () => {
    const migrationSql = readFileSync(
      path.join(process.cwd(), "supabase/migrations/202606110002_import_publish_and_fanpage_directory.sql"),
      "utf8",
    );

    expect(migrationSql).toContain("add column if not exists fanpage_url");
    expect(migrationSql).toContain("add column if not exists avatar_url");
    expect(migrationSql).toContain("organizations_fanpage_url_check");
    expect(migrationSql).toContain("organizations_avatar_url_check");
    expect(migrationSql).toContain("grant select (");
    expect(migrationSql).toContain("fanpage_url");
    expect(migrationSql).toContain("avatar_url");
    expect(migrationSql).toContain("on table public.source_imports to authenticated");
    expect(migrationSql).not.toContain("service_role");
  });

  it("cleans old demo taxonomy without deleting referenced real activity rows", () => {
    const migrationSql = readFileSync(
      path.join(process.cwd(), "supabase/migrations/202606110003_cleanup_seed_taxonomy_for_real_data.sql"),
      "utf8",
    );

    expect(migrationSql).toContain("seed_faculty_slugs");
    expect(migrationSql).toContain("seed_organization_slugs");
    expect(migrationSql).toContain("'cong-nghe-thong-tin'");
    expect(migrationSql).toContain("'doan-thanh-nien-tdmu'");
    expect(migrationSql).toContain("activities.organization_id = organizations.id");
    expect(migrationSql).toContain("set is_active = false");
    expect(migrationSql).not.toContain("delete from public.activities");
    expect(migrationSql).not.toContain("service_role");
  });

  it("grants minimal taxonomy runtime privileges for public reads and admin edits", () => {
    const migrationSql = readFileSync(
      path.join(process.cwd(), "supabase/migrations/202606110004_taxonomy_runtime_grants.sql"),
      "utf8",
    );

    expect(migrationSql).toContain("revoke all on table public.faculties from anon, authenticated");
    expect(migrationSql).toContain("grant select (");
    expect(migrationSql).toContain("on table public.faculties to anon, authenticated");
    expect(migrationSql).toContain("on table public.organizations to anon, authenticated");
    expect(migrationSql).toContain("on table public.activity_categories to anon, authenticated");
    expect(migrationSql).toContain("grant insert (");
    expect(migrationSql).toContain("on table public.organizations to authenticated");
    expect(migrationSql).toContain("on table public.activity_categories to authenticated");
    expect(migrationSql).toContain("grant update (");
    expect(migrationSql).not.toContain("grant delete");
    expect(migrationSql).not.toContain("grant truncate");
    expect(migrationSql).not.toContain("service_role");
  });

  it("refreshes visible activity category filters without creating activity rows", () => {
    const migrationSql = readFileSync(
      path.join(process.cwd(), "supabase/migrations/202606110005_refresh_activity_category_filters.sql"),
      "utf8",
    );

    expect(migrationSql).toContain("'khoi-dong'");
    expect(migrationSql).toContain("'tinh-nguyen-vien'");
    expect(migrationSql).toContain("'mini-game'");
    expect(migrationSql).toContain("where slug = 'van-hoa'");
    expect(migrationSql).toContain("set is_active = false");
    expect(migrationSql).not.toContain("insert into public.activities");
    expect(migrationSql).not.toContain("service_role");
  });

  it("hides broad duplicate category filters without deleting historical rows", () => {
    const migrationSql = readFileSync(
      path.join(process.cwd(), "supabase/migrations/202606110006_hide_duplicate_activity_category_filters.sql"),
      "utf8",
    );

    expect(migrationSql).toContain("where slug in ('hoc-thuat', 'the-thao')");
    expect(migrationSql).toContain("set is_active = false");
    expect(migrationSql).not.toContain("delete from public.activity_categories");
    expect(migrationSql).not.toContain("insert into public.activities");
  });

  it("merges launch filters and clears organization starter rows without deleting activities", () => {
    const migrationSql = readFileSync(
      path.join(process.cwd(), "supabase/migrations/202606110007_merge_filters_and_clear_organizations.sql"),
      "utf8",
    );

    expect(migrationSql).toContain("where slug = 'tinh-nguyen-vien'");
    expect(migrationSql).toContain("where slug = 'huong-nghiep'");
    expect(migrationSql).toContain("set category_id = volunteer_category_id");
    expect(migrationSql).toContain("set category_id = workshop_category_id");
    expect(migrationSql).toContain("set is_active = false");
    expect(migrationSql).toContain("starter_organization_slugs");
    expect(migrationSql).toContain("'clb-tinh-nguyen-tdmu'");
    expect(migrationSql).toContain("'doan-hoi-sinh-vien-tdmu'");
    expect(migrationSql).toContain("delete from public.organizations");
    expect(migrationSql).toContain("where activity.organization_id = organization.id");
    expect(migrationSql).not.toContain("delete from public.activities");
    expect(migrationSql).not.toContain("service_role");
  });

  it("separates official fanpages from organization filter taxonomy", () => {
    const migrationSql = readFileSync(
      path.join(process.cwd(), "supabase/migrations/202606110008_separate_official_fanpages.sql"),
      "utf8",
    );

    expect(migrationSql).toContain("create table if not exists public.official_fanpages");
    expect(migrationSql).toContain("organization_id uuid references public.organizations(id) on delete set null");
    expect(migrationSql).toContain("create policy \"Public can read active official fanpages\"");
    expect(migrationSql).toContain("create policy \"Admins can manage official fanpages\"");
    expect(migrationSql).toContain("grant select (");
    expect(migrationSql).toContain("on table public.official_fanpages to anon, authenticated");
    expect(migrationSql).toContain("insert into public.official_fanpages");
    expect(migrationSql).not.toContain("delete from public.organizations");
    expect(migrationSql).not.toContain("delete from public.activities");
    expect(migrationSql).not.toContain("service_role");
  });

  it("smoke SQL asserts student mutation denial and public projection safety", () => {
    const smokeSql = readFileSync(
      path.join(process.cwd(), "supabase/smoke/activity_rls_smoke.sql"),
      "utf8",
    );

    expect(smokeSql).toContain("student cannot create activities");
    expect(smokeSql).toContain("student cannot update admin-created activity");
    expect(smokeSql).toContain("organizer cannot create for another organization");
    expect(smokeSql).toContain("admin cannot delete published activity");
    expect(smokeSql).toContain("admin can delete draft activity without student records");
    expect(smokeSql).toContain("admin cannot delete draft activity with student records");
    expect(smokeSql).toContain("public_activities does not expose activity audit columns");
  });
});

describe("saved activities RLS boundary", () => {
  it("keeps saved activities private to the authenticated profile owner", () => {
    const migrationSql = readFileSync(
      path.join(process.cwd(), "supabase/migrations/202606060004_saved_activities.sql"),
      "utf8",
    );

    expect(migrationSql).toContain("create table public.saved_activities");
    expect(migrationSql).toContain("primary key (user_id, activity_id)");
    expect(migrationSql).toContain("references public.profiles(id) on delete cascade");
    expect(migrationSql).toContain("references public.activities(id) on delete cascade");
    expect(migrationSql).toContain("alter table public.saved_activities enable row level security");
    expect(migrationSql).toContain("revoke all on table public.saved_activities from anon, authenticated");
    expect(migrationSql).toContain("grant select (user_id, activity_id, created_at)");
    expect(migrationSql).toContain("grant insert (user_id, activity_id)");
    expect(migrationSql).toContain("grant delete on table public.saved_activities to authenticated");
    expect(migrationSql).toContain("user_id = (select auth.uid())");
    expect(migrationSql).toContain("activities.status = 'published'");
    expect(migrationSql).not.toContain("service_role");
  });

  it("keeps the saved activities safety migration idempotent and activity-seed free", () => {
    const safetySql = readFileSync(
      path.join(process.cwd(), "supabase/migrations/202606080009_seed_taxonomy_and_saved_safety.sql"),
      "utf8",
    );

    expect(safetySql).toContain("create table if not exists public.saved_activities");
    expect(safetySql).toContain('drop policy if exists "Users can read own saved activities"');
    expect(safetySql).toContain('create policy "Users can insert own saved activities"');
    expect(safetySql).toContain("insert into public.faculties");
    expect(safetySql).toContain("insert into public.organizations");
    expect(safetySql).toContain("insert into public.activity_categories");
    expect(safetySql).not.toContain("insert into public.activities");
    expect(safetySql).not.toContain("service_role");
  });

  it("smoke SQL asserts saved activity own-row access", () => {
    const smokeSql = readFileSync(
      path.join(process.cwd(), "supabase/smoke/activity_rls_smoke.sql"),
      "utf8",
    );

    expect(smokeSql).toContain("student can save published activity");
    expect(smokeSql).toContain("student cannot save on behalf of another user");
    expect(smokeSql).toContain("student cannot read another user saved activity");
    expect(smokeSql).toContain("student can unsave own activity");
    expect(smokeSql).toContain("anon cannot save activities");
  });
});

describe("Phase 6 registrations RLS boundary", () => {
  it("keeps registrations private to the authenticated profile owner with no hard delete", () => {
    const migrationSql = readFileSync(
      path.join(process.cwd(), "supabase/migrations/202606070005_phase6_registration_evidence.sql"),
      "utf8",
    );

    // Table structure
    expect(migrationSql).toContain("create table public.registrations");
    expect(migrationSql).toContain("unique (user_id, activity_id)");
    expect(migrationSql).toContain("references public.profiles(id) on delete cascade");
    expect(migrationSql).toContain("references public.activities(id) on delete cascade");
    expect(migrationSql).toContain("check (status in ('registered', 'cancelled', 'attended'))");
    expect(migrationSql).toContain("registered_at");
    expect(migrationSql).toContain("cancelled_at");
    expect(migrationSql).toContain("attended_at");

    // RLS
    expect(migrationSql).toContain("alter table public.registrations enable row level security");
    expect(migrationSql).toContain("revoke all on table public.registrations from anon, authenticated");

    // No DELETE grant (cancel is a status update, not hard delete)
    expect(migrationSql).not.toMatch(/grant delete on table public\.registrations/);

    // Own-row policies
    expect(migrationSql).toContain("Students can read own registrations");
    expect(migrationSql).toContain("Students can register for published open activities");
    expect(migrationSql).toContain("Students can update own registration status");
    expect(migrationSql).toContain("user_id = (select auth.uid())");

    // Activity must be published + deadline open for insert
    expect(migrationSql).toContain("activities.status = 'published'");
    expect(migrationSql).toContain("registration_deadline is null");
    expect(migrationSql).toContain("registration_deadline > now()");

    // FK to public.profiles not auth.users
    expect(migrationSql).not.toMatch(/references auth\.users/);

    // No service_role
    expect(migrationSql).not.toContain("service_role");
  });

  it("enforces allowed status transitions and re-register guard via a BEFORE UPDATE trigger", () => {
    const migrationSql = readFileSync(
      path.join(process.cwd(), "supabase/migrations/202606070005_phase6_registration_evidence.sql"),
      "utf8",
    );
    const hardeningSql = readFileSync(
      path.join(
        process.cwd(),
        "supabase/migrations/202606080008_harden_registration_evidence_boundaries.sql",
      ),
      "utf8",
    );

    // Trigger function + trigger exist
    expect(migrationSql).toContain("create or replace function public.registrations_transition_guard");
    expect(migrationSql).toContain("before update on public.registrations");
    expect(migrationSql).toContain("execute function public.registrations_transition_guard");
    expect(hardeningSql).toContain("revoke update (status, cancelled_at, attended_at)");
    expect(hardeningSql).toContain("grant update (status)");
    expect(hardeningSql).toContain("Registration timestamps are managed by status transitions");
    expect(hardeningSql).toContain("new.cancelled_at = now()");
    expect(hardeningSql).toContain("new.attended_at = now()");
    expect(hardeningSql).toContain("new.cancelled_at = null");
    expect(hardeningSql).toContain("new.attended_at = null");

    // Allowed transitions
    expect(hardeningSql).toContain("old.status = 'registered' and new.status = 'cancelled'");
    expect(hardeningSql).toContain("old.status = 'registered' and new.status = 'attended'");
    expect(hardeningSql).toContain("old.status = 'cancelled' and new.status = 'registered'");

    // Re-register guard re-checks published + open deadline at the DB level
    expect(hardeningSql).toContain("Cannot re-register");
    expect(hardeningSql).toContain("Invalid registration status transition");
  });

  it("smoke SQL asserts registration own-row, cancel/re-register, transition guard, and anon block", () => {
    const smokeSql = readFileSync(
      path.join(process.cwd(), "supabase/smoke/activity_rls_smoke.sql"),
      "utf8",
    );

    expect(smokeSql).toContain("student can register for published activity");
    expect(smokeSql).toContain("student cannot register on behalf of another user");
    expect(smokeSql).toContain("student cannot read another user registrations");
    expect(smokeSql).toContain("student cancel registration keeps row with status cancelled");
    expect(smokeSql).toContain("student re-register after cancel does not create a duplicate row");
    expect(smokeSql).toContain("student can self-mark registration attended");
    expect(smokeSql).toContain("anon cannot insert registrations");
    expect(smokeSql).toContain("anon cannot read registrations");

    // Transition guard smoke cases
    expect(smokeSql).toContain("attended -> registered transition is blocked by trigger");
    expect(smokeSql).toContain("cancelled -> registered after deadline is blocked by trigger");
    expect(smokeSql).toContain("cancelled -> registered while not published is blocked by trigger");
    expect(smokeSql).toContain("cancelled -> registered while published and open succeeds");
    expect(smokeSql).toContain("student cannot tamper registration timestamps directly");
  });
});

describe("Phase 6 participation_evidence RLS boundary", () => {
  it("keeps evidence metadata private to the authenticated owner and enforces MIME/size constraints", () => {
    const migrationSql = readFileSync(
      path.join(process.cwd(), "supabase/migrations/202606070005_phase6_registration_evidence.sql"),
      "utf8",
    );
    const hardeningSql = readFileSync(
      path.join(
        process.cwd(),
        "supabase/migrations/202606080008_harden_registration_evidence_boundaries.sql",
      ),
      "utf8",
    );

    // Table structure
    expect(migrationSql).toContain("create table public.participation_evidence");
    expect(migrationSql).toContain("storage_path text not null");
    expect(migrationSql).toContain("file_name text not null");
    expect(migrationSql).toContain("mime_type text not null");
    expect(migrationSql).toContain("size_bytes integer not null");
    expect(migrationSql).toContain("created_at timestamptz not null default now()");

    // MIME allowlist
    expect(migrationSql).toContain("'image/jpeg'");
    expect(migrationSql).toContain("'image/png'");
    expect(migrationSql).toContain("'image/webp'");
    expect(migrationSql).toContain("'application/pdf'");

    // Initial Phase 6 limit was tightened by a later additive migration.
    expect(migrationSql).toContain("size_bytes <= 2097152");
    expect(hardeningSql).toContain("participation_evidence_storage_path_scope_check");
    expect(hardeningSql).toContain("split_part(storage_path, '/', 2) = user_id::text");
    expect(hardeningSql).toContain("split_part(storage_path, '/', 3) = activity_id::text");

    // RLS
    expect(migrationSql).toContain("alter table public.participation_evidence enable row level security");
    expect(migrationSql).toContain("revoke all on table public.participation_evidence from anon, authenticated");

    // Own-row policies
    expect(migrationSql).toContain("Students can read own participation evidence");
    expect(migrationSql).toContain("Students can insert own participation evidence");
    expect(migrationSql).toContain("Students can delete own participation evidence");

    // Evidence insert requires only published activity (not prior registration)
    expect(migrationSql).toContain("activities.status = 'published'");

    // FK to public.profiles not auth.users
    expect(migrationSql).not.toMatch(/references auth\.users/);

    // No service_role
    expect(migrationSql).not.toContain("service_role");
  });

  it("keeps storage bucket private and enforces owner-only path policies", () => {
    const migrationSql = readFileSync(
      path.join(process.cwd(), "supabase/migrations/202606070005_phase6_registration_evidence.sql"),
      "utf8",
    );

    // Bucket
    expect(migrationSql).toContain("participation-evidence");
    expect(migrationSql).toContain("public = false");
    expect(migrationSql).toContain("file_size_limit = 2097152");

    // Storage policies names
    expect(migrationSql).toContain("Evidence owner can read own files");
    expect(migrationSql).toContain("Evidence owner can upload own files");
    expect(migrationSql).toContain("Evidence owner can delete own files");

    // Path convention enforced in policy: evidence/{user_id}/...
    expect(migrationSql).toContain("(storage.foldername(name))[1] = 'evidence'");
    expect(migrationSql).toContain("(storage.foldername(name))[2] = (select auth.uid()::text)");
  });

  it("smoke SQL asserts evidence own-row access, anon block, and storage bucket", () => {
    const smokeSql = readFileSync(
      path.join(process.cwd(), "supabase/smoke/activity_rls_smoke.sql"),
      "utf8",
    );

    expect(smokeSql).toContain("student can insert evidence for published activity without prior registration");
    expect(smokeSql).toContain("student cannot insert evidence metadata with mismatched storage_path activity segment");
    expect(smokeSql).toContain("student cannot read another user participation_evidence");
    expect(smokeSql).toContain("student can delete own participation_evidence");
    expect(smokeSql).toContain("student cannot delete another user participation_evidence");
    expect(smokeSql).toContain("anon cannot insert participation_evidence");
    expect(smokeSql).toContain("anon cannot read participation_evidence");
    expect(smokeSql).toContain("participation-evidence storage bucket exists and is private");
    expect(smokeSql).toContain("participation-evidence storage bucket enforces 5 MB file size limit");
    expect(smokeSql).toContain("student cannot directly update own participation_evidence review_status");
    expect(smokeSql).toContain("student cannot reset review_status by changing file_name only");
    expect(smokeSql).toContain("student cannot reset review_status by changing mime_type only");
    expect(smokeSql).toContain("student cannot reset review_status by changing size_bytes only");
    expect(smokeSql).toContain("student can replace own participation_evidence file via storage_path and review resets to pending");
    expect(smokeSql).toContain("replacing evidence file clears internal review note");
    expect(smokeSql).toContain("another student/non-owner cannot replace evidence storage path");

    expect(smokeSql).toContain("storage objects has Evidence owner can read own files policy");
    expect(smokeSql).toContain("storage objects has Evidence owner can upload own files policy");
    expect(smokeSql).toContain("storage objects has Evidence owner can delete own files policy");
    expect(smokeSql).toContain("registration, evidence, review note, and storage policies do not grant service_role");
  });

  it("adds the current 5MB and one-file per activity evidence limit in a follow-up migration", () => {
    const limitMigrationSql = readFileSync(
      path.join(
        process.cwd(),
        "supabase/migrations/202606120001_evidence_one_file_5mb_limits.sql",
      ),
      "utf8",
    );

    expect(limitMigrationSql).toContain("file_size_limit = 5242880");
    expect(limitMigrationSql).toContain("size_bytes <= 5242880");
    expect(limitMigrationSql).toContain("participation_evidence_one_file_per_user_activity");
    expect(limitMigrationSql).toContain("duplicate participation_evidence rows exist");
    expect(limitMigrationSql).toContain("manual cleanup");
    expect(limitMigrationSql).toContain("grant update (storage_path, file_name, mime_type, size_bytes)");
    expect(limitMigrationSql).not.toContain("grant update (storage_path, file_name, mime_type, size_bytes, review_status)");
    expect(limitMigrationSql).toContain("old.user_id is distinct from (select auth.uid())");
    expect(limitMigrationSql).toContain("old.storage_path is distinct from new.storage_path");
    expect(limitMigrationSql).toContain("metadata_changed_without_storage_path");
    expect(limitMigrationSql).toContain("old.file_name is distinct from new.file_name");
    expect(limitMigrationSql).toContain("old.mime_type is distinct from new.mime_type");
    expect(limitMigrationSql).toContain("old.size_bytes is distinct from new.size_bytes");
    expect(limitMigrationSql).toContain("Evidence metadata changes require a storage_path replacement.");
    expect(limitMigrationSql).toContain("new.review_status = 'pending'");
    expect(limitMigrationSql).toMatch(
      /old\.review_status is distinct from new\.review_status[\s\S]*public\.can_review_participation_evidence\(old\.id\)[\s\S]*Only a reviewer can change participation evidence review status without replacing file metadata\./,
    );
    expect(limitMigrationSql).toMatch(
      /clear_participation_evidence_review_note_on_file_replace\(\)[\s\S]*?security definer/,
    );
    expect(limitMigrationSql).toContain("after update of storage_path");
    expect(limitMigrationSql).not.toContain("after update of storage_path, file_name, mime_type, size_bytes");
    expect(limitMigrationSql).not.toMatch(/delete\s+from\s+public\.participation_evidence\s*(?:;|where)/i);
    expect(limitMigrationSql).not.toContain("service_role");
  });
});

describe("Phase 7 evidence review RLS boundary", () => {
  it("adds review metadata without opening original evidence fields for update", () => {
    const migrationSql = readFileSync(
      path.join(process.cwd(), "supabase/migrations/202606080006_phase7_evidence_review.sql"),
      "utf8",
    );

    expect(migrationSql).toContain("add column if not exists review_status");
    expect(migrationSql).toContain("check (review_status in ('pending', 'accepted', 'rejected'))");
    expect(migrationSql).toContain("reviewed_at timestamptz");
    expect(migrationSql).toContain("grant update (review_status)");
    expect(migrationSql).not.toContain("add column if not exists reference_training_points");
    expect(migrationSql).not.toContain("reference_training_points between 0 and 100");
    expect(migrationSql).not.toContain("grant update (storage_path");
    expect(migrationSql).not.toContain("grant update (user_id");
    expect(migrationSql).toContain("touch_participation_evidence_reviewed_at");
    expect(migrationSql).toContain("Reviewers can update managed participation evidence review");
    expect(migrationSql).toContain("public.can_review_participation_evidence(id)");
    expect(migrationSql).toContain("Reviewers can read profiles for managed evidence");
    expect(migrationSql).toContain("grant select (id, email, display_name)");
    expect(migrationSql).not.toContain("service_role");
  });

  it("removes Phase 7 reference-point storage from follow-up cleanup migration", () => {
    const cleanupSql = readFileSync(
      path.join(process.cwd(), "supabase/migrations/202606080007_remove_phase7_reference_points.sql"),
      "utf8",
    );

    expect(cleanupSql).toContain("drop column if exists reference_training_points");
    expect(cleanupSql).toContain("grant update (review_status)");
    expect(cleanupSql).not.toContain("reference_training_points between 0 and 100");
  });

  it("keeps internal reviewer notes outside student-readable evidence rows", () => {
    const migrationSql = readFileSync(
      path.join(process.cwd(), "supabase/migrations/202606080006_phase7_evidence_review.sql"),
      "utf8",
    );

    expect(migrationSql).toContain("create table if not exists public.participation_evidence_review_notes");
    expect(migrationSql).toContain("review_note_internal text");
    expect(migrationSql).toContain("reviewed_by uuid references public.profiles(id) on delete set null");
    expect(migrationSql).toContain("char_length(review_note_internal) <= 1000");
    expect(migrationSql).toContain("alter table public.participation_evidence_review_notes enable row level security");
    expect(migrationSql).toContain("revoke all on table public.participation_evidence_review_notes from anon, authenticated");
    expect(migrationSql).toContain("Reviewers can read managed evidence review notes");
    expect(migrationSql).toContain("Reviewers can insert managed evidence review notes");
    expect(migrationSql).toContain("Reviewers can update managed evidence review notes");
    expect(migrationSql).toContain("new.reviewed_by = auth.uid()");
    expect(migrationSql).not.toContain("grant insert (evidence_id, review_note_internal, reviewed_by)");
    expect(migrationSql).not.toContain("grant update (review_note_internal, reviewed_by)");
  });

  it("adds reviewer read-only storage access for managed evidence files", () => {
    const migrationSql = readFileSync(
      path.join(process.cwd(), "supabase/migrations/202606080006_phase7_evidence_review.sql"),
      "utf8",
    );

    expect(migrationSql).toContain("Evidence reviewers can read managed files");
    expect(migrationSql).toContain("on storage.objects for select");
    expect(migrationSql).toContain("bucket_id = 'participation-evidence'");
    expect(migrationSql).toContain("pe.storage_path = storage.objects.name");
    expect(migrationSql).toContain("public.can_review_participation_evidence(pe.id)");
    expect(migrationSql).not.toContain("Evidence reviewers can delete managed files");
    expect(migrationSql).not.toContain("on storage.objects for delete");
  });

  it("smoke SQL asserts Phase 7 reviewer/student/storage boundaries", () => {
    const smokeSql = readFileSync(
      path.join(process.cwd(), "supabase/smoke/activity_rls_smoke.sql"),
      "utf8",
    );

    expect(smokeSql).toContain("participation_evidence has review_status column");
    expect(smokeSql).toContain("participation_evidence has no reference training points column");
    expect(smokeSql).toContain("participation_evidence_review_notes table exists");
    expect(smokeSql).toContain("admin can update review metadata without changing original evidence file metadata");
    expect(smokeSql).toContain("reviewer can update review_status for managed evidence");
    expect(smokeSql).toContain("student can read own safe review status");
    expect(smokeSql).toContain("student cannot read internal evidence review notes");

    expect(smokeSql).toContain("organizer can read review evidence for own organization activity");
    expect(smokeSql).toContain("organizer can read student profile for managed evidence");
    expect(smokeSql).toContain("organizer cannot read review evidence for another organization activity");
    expect(smokeSql).toContain("organizer cannot update review metadata outside organization scope");
    expect(smokeSql).toContain("authenticated cannot spoof reviewed_by on internal review notes");
    expect(smokeSql).toContain("authenticated cannot spoof reviewed_at on participation_evidence");
    expect(smokeSql).toContain("storage objects has read-only reviewer evidence policy");
    expect(smokeSql).toContain("reviewer storage policy is read-only");
    expect(smokeSql).toContain("review note, and storage policies do not grant service_role");
  });
});

describe("Spec 010 source_published_at migration boundary", () => {
  it("adds source_published_at as nullable timestamptz without audit columns or service_role", () => {
    const migrationSql = readFileSync(
      path.join(process.cwd(), "supabase/migrations/202606130001_source_published_at.sql"),
      "utf8",
    );

    // Column added safely via ALTER TABLE ... IF NOT EXISTS
    expect(migrationSql).toContain("add column if not exists source_published_at timestamptz");
    // Must remain nullable — no NOT NULL constraint on this column
    expect(migrationSql).not.toMatch(/source_published_at timestamptz not null/);
    // Partial index limited to published activities only
    expect(migrationSql).toContain("activities_source_published_at_idx");
    expect(migrationSql).toContain("where status = 'published'");
    // Recreates view to include the new column at the end
    expect(migrationSql).toContain("create or replace view public.public_activities");
    expect(migrationSql).toContain("source_published_at\nfrom public.activities");
    // Grants
    expect(migrationSql).toContain("grant select (source_published_at) on table public.activities to anon, authenticated;");
    expect(migrationSql).toContain("grant insert (source_published_at) on table public.activities to authenticated;");
    expect(migrationSql).toContain("grant update (source_published_at) on table public.activities to authenticated;");
    // No service_role, no broad table policy changes (this is just a column + index + view + grant)
    expect(migrationSql).not.toContain("service_role");
    expect(migrationSql).not.toContain("create policy");
    expect(migrationSql).not.toContain("drop policy");
  });
});
