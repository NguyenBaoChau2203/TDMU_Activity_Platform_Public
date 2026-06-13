# Supabase Phase 2 Foundation

## Status

Phase 2 currently has a localStorage admin/auth prototype. The Supabase foundation is prepared as SQL migration and architecture documentation only.

No Supabase cloud project, production secret, `.env`, storage bucket, crawler, QR check-in, evidence workflow, payment, mobile app, AI recommendation, or complex RBAC is created in this checkpoint.

Runtime foundation added:

- `@supabase/supabase-js` is installed.
- `src/lib/supabase/client.ts` creates a browser client only when `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` are present.
- `src/lib/supabase/server.ts` creates an anon server client for future server-side reads/actions only when the same public env vars are present.
- `src/app/auth/callback/route.ts` exchanges the Google OAuth code with the anon Supabase client, reads the authenticated user email, rejects non-`@student.tdmu.edu.vn` accounts, clears Supabase auth cookies on rejection, and redirects back to login with a clear error code.
- `src/lib/supabase/auth-callback.ts` centralizes callback redirect sanitization and authenticated student-domain decisions so the rule is testable outside UI text.
- No service-role key helper exists in browser or server runtime code.
- `.env.example` documents required public env var names with empty values only.

Student login UI is now wired to Google-only Supabase Auth when public env vars are present. Missing env vars keep the Google button disabled with a local setup note so the existing localStorage admin/import prototype and automated tests keep working.

Local developer setup note:

- Create `.env.local` manually outside commits.
- Fill only `NEXT_PUBLIC_SUPABASE_URL` with the Supabase Project URL and `NEXT_PUBLIC_SUPABASE_ANON_KEY` with the public anon key.
- Do not add a service-role key to browser code, chat, `.env.example`, or committed files.

## Migration

Initial migration:

- `supabase/migrations/202606060001_phase2_foundation.sql`

Projection migration:

- `supabase/migrations/202606060002_public_activity_projection.sql`

Production CRUD boundary migration:

- `supabase/migrations/202606060003_admin_activity_crud_boundary.sql`

Core tables:

- `profiles`
- `faculties`
- `organizations`
- `activity_categories`
- `activities`
- `activity_tags`
- `activity_tag_map`
- `source_imports`

Not created yet:

- `saved_activities`
- `registrations`
- `checkins`
- `evidence_files`
- `notifications`

## Public Activity Projection

Public clients should not query `public.activities` directly because the base table contains audit UUIDs such as `created_by` and `approved_by`.

Use the `public.public_activities` view for anonymous and student-facing feed/detail reads. The view:

- Returns only `status = 'published'` activities.
- Excludes `created_by` and `approved_by`.
- Keeps source URL/type and display fields needed by the public activity contract.
- Uses `security_invoker = true` so the view obeys underlying table RLS in Supabase/Postgres 15+.
- Grants `select` on the view to `anon` and `authenticated`.
- Does not grant full-table `select` on `public.activities` to public roles; only the same projection columns are selectable so audit UUID columns remain unavailable.
- Leaves direct activity management to authenticated users who satisfy admin RLS policies.

Runtime helper:

- `src/lib/supabase/public-activities.ts` defines the public projection columns and a mapper back to the local `Activity` contract.

## Auth Rules

Student public signup:

- Student login uses Google only.
- Only Google accounts with email addresses ending in `@student.tdmu.edu.vn` may keep a student session.
- Only `@student.tdmu.edu.vn` email addresses create `student` profiles through the auth-user trigger.
- Non-student emails do not create student profiles.
- Public signup does not create admin, teacher, organizer, or organization-admin profiles.
- `src/lib/student-signup-guard.ts` provides the domain-level guard that a future server action/API route must call before creating a Supabase Auth student signup.

Admin assignment:

- Admin role is assigned manually by trusted SQL/service-role workflow after a real auth user exists.
- Do not expose admin role assignment in public UI.
- Do not seed fake production credentials.

Example placeholder for local/dev SQL only:

```sql
-- Replace the UUID and email with a real dev auth user created through a trusted admin path.
insert into public.profiles (id, email, display_name, role)
values ('00000000-0000-0000-0000-000000000000', 'admin@example.tdmu.edu.vn', 'Admin Dev', 'admin')
on conflict (id) do update
set role = 'admin';
```

The placeholder above must not be used as production data.

## RLS Summary

Public:

- Can read active faculties, organizations, categories, and tags.
- Can read only activities with `status = 'published'`.
- Can read tag mappings only for published activities.
- Cannot read profiles or source imports.

Authenticated student:

- Can read the public feed.
- Can read only their own profile.
- Cannot manage activities.

Admin:

- Can manage faculties, organizations, categories, tags, profiles, activities, activity tag mappings, and source imports.
- Source imports remain private because raw pasted content may contain personal data.

Organizer:

- Can manage activities and activity tag mappings only for the assigned `profiles.organization_id`.
- Organizer role is manually assigned in Supabase DB; there is no public organizer signup.

Student:

- Can read the public feed and own profile only.
- Cannot create, update, publish, unpublish, or delete activities.

## Production Admin CRUD Runtime

The manual activity form and dashboard now have a production path:

- Server Actions in `src/app/admin/actions.ts`.
- Repository in `src/lib/server/activity-repository.ts`.
- Role guard in `src/lib/server/admin-activity-auth.ts`.
- Server-side loaders in `src/lib/server/admin-activity-loader.ts`.
- Public feed/detail Supabase read path through `public.public_activities`.

The runtime still uses only `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY`.

No service-role key is created, read, or required by app runtime.

Admin/organizer role assignment remains manual:

```sql
-- Replace values with a real auth user and, for organizer, a real organization.
update public.profiles
set role = 'admin'
where id = '<auth_user_id>';
```

Student Google login does not imply admin permission. A non-student Google account is accepted by the callback only when its existing profile has a manually assigned `admin` or `organizer` role.

## Local Prototype Boundary

The current app still uses localStorage for:

- Demo session.
- Demo student accounts.
- Dev admin login fallback.
- Admin-created local activities when production Supabase session/role is unavailable.
- Assisted import source records and draft/pending conversion workflow.

This is acceptable for local workflow testing only. Production activity CRUD should use the Server Actions/repository path above.

Still localStorage after this checkpoint:

- Dev admin login/session.
- Phase 3 assisted import source records and draft/pending conversion workflow.
- Public feed may merge seed/browser-local demo activities when Supabase projection has no rows in local development.

No longer public:

- Email/password student registration UI.
- Admin/teacher/organizer self-registration.

## Admin CRUD Boundary

Do not move production admin CRUD into browser Supabase writes.

Keep writes behind:

- Server Actions.
- Shared validation.
- `admin`/`organizer` role guard.
- Supabase RLS policies.

## Production Deploy Env Guard

Production source of truth is Supabase. The demo/localStorage prototype must be unreachable in a real production runtime (see `src/lib/demo-mode.ts` and the demo-mode gating decision in `specs/002-admin-manual-posting/SPEC.md`).

Before/at deploy, validate the production environment with:

```sh
pnpm validate:production-env
```

The guard (`scripts/validate-production-env.mjs`) fails the deploy when:

- `NEXT_PUBLIC_SUPABASE_URL` is missing or empty.
- `NEXT_PUBLIC_SUPABASE_ANON_KEY` is missing or empty.
- `NEXT_PUBLIC_ENABLE_DEMO_MODE` is `"true"` (demo fallback would be reachable).

The guard reports problems by variable name only and never prints secret values. Run it against the deploy target's environment (for example, in the CI/deploy step right before `pnpm build`).

`NEXT_PUBLIC_ENABLE_DEMO_MODE=true` is only for the local e2e/preview build (`scripts/build-e2e.mjs`, `scripts/run-e2e.mjs`); never set it on a production deploy.
- Trigger-managed audit columns.
