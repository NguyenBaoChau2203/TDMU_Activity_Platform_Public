# Test Plan

## Unit Tests

- Student email domain validation.
- Client-side registration guard message.
- Shared domain/server-side registration guard.
- Non-school email rejection.
- Mocked Google OAuth callback route:
  - accepts authenticated `@student.tdmu.edu.vn` email.
  - rejects non-school email without Supabase network calls.
  - sanitizes unsafe `next` values to same-origin paths.
  - signs out and clears Supabase auth cookies on rejected student login.
- Admin account is not created by public registration.
- Activity form validation.
- Activity merge/local override.
- Published-only public visibility.
- Draft activity delete guard: only `draft` rows without saved/registration/evidence data can be deleted.

## E2E Tests

- Public feed still loads.
- Login with dev admin.
- Create a published activity from admin form.
- Verify the new published activity appears in public feed.
- Delete a draft activity from the admin dashboard and verify published activities do not show a delete action.
- Verify student auth remains Google-only.
- When public Supabase env is missing, verify the Google login button is disabled and the missing-env message is visible.
- When public Supabase env is configured through ignored `.env.local`, verify the Google login button is enabled without completing external Google provider login.
- Reject non-school student login through mocked callback/unit coverage.
- Confirm public registration cannot create admin role.

## Manual QA

- Desktop public feed.
- Mobile public feed.
- Admin dashboard.
- Admin create/edit form.
- Login/register form error states.

## Security Review For Current Prototype

- Local auth is demo-only.
- Do not store real private student data.
- Public feed can remain readable, but official participation workflows must require authenticated TDMU accounts.
- Do not reuse demo password wording for production.
- Supabase RLS review required before production auth/data storage.

## Supabase Foundation Review

- Review migration syntax in `supabase/migrations/202606060001_phase2_foundation.sql`.
- Review projection migration syntax in `supabase/migrations/202606060002_public_activity_projection.sql`.
- Run `pnpm supabase:smoke` locally before wiring production admin CRUD.
- Treat the Supabase smoke as a precondition for production Server Actions/repository work, not as a CI default.
- Confirm auth trigger creates student profiles only for `@student.tdmu.edu.vn`.
- Confirm non-student auth users do not receive student profiles through public signup.
- Confirm runtime signup guard rejects non-student emails before student profile creation.
- Confirm admin role assignment is manual SQL/service-role only.
- Confirm public reads use `public_activities` and do not expose `created_by` or `approved_by`.
- Confirm anonymous users cannot directly select full `public.activities` rows or audit/internal columns.
- Confirm public roles do not receive full-table `select` on `public.activities`; any direct select grant is limited to projection columns and still filtered by RLS.
- Confirm students read only their own profile.
- Confirm admins can manage activities and private source imports.
- Confirm no saved activity, registration, check-in, evidence, training-point, payment, crawler, or complex RBAC tables were introduced.

## Production Admin CRUD Review

Unit tests:

- Repository mapping does not write `created_by` or `approved_by` from app code.
- Activity input validation is shared by UI and Server Actions.
- Role guard accepts only `admin` and `organizer`; `student` is rejected.
- Public projection helper excludes audit columns.
- Draft/pending activities stay out of public feed logic.

E2E tests:

- Public feed remains available without login.
- `/admin` blocks public and student sessions from CRUD controls.
- Local admin dashboard clearly labels the LocalStorage demo fallback path.
- E2E does not need to complete Google OAuth provider login.

Supabase smoke:

- `pnpm supabase:smoke` must pass after migration reset.
- Smoke SQL checks admin create/publish, organizer own-organization create, organizer other-organization denial, student create/update denial, public projection visibility, and audit-column non-exposure.

Manual QA:

- Create a real Supabase Auth user through a trusted path.
- Manually set `profiles.role = 'admin'` for the test account, or `profiles.role = 'organizer'` plus `organization_id` for organizer testing.
- Confirm the admin UI switches from local demo fallback to production Supabase CRUD only after the authenticated profile role exists.
