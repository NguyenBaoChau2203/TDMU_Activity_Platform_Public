# Security Model

## MVP Security Principles

- Public users can read only published activities and public metadata.
- Admin users can manage activities.
- Draft and pending activities are not public.
- Source imports are private.
- Real student data must not be stored during early MVP unless required by a phase.

## Auth Model By Phase

Phase 1:

- Public read.
- Seed/sample data.
- Admin auth can be deferred if using static seed data.

Phase 2:

- Admin authentication.
- Manual activity management.
- Supabase Auth/Postgres/RLS foundation is prepared in SQL, but the current app remains a localStorage prototype until real Supabase connection and secrets are configured.
- Student public signup must create student profiles only for `@student.tdmu.edu.vn`.
- Admin roles are assigned manually by trusted SQL/service-role workflow, not public registration.
- Production admin activity CRUD now has a Server Actions + repository path that uses only the authenticated Supabase anon client.
- `admin` can manage activities; `organizer` can manage only activities for its assigned `organization_id`.
- Admin/organizer roles still require manual Supabase DB assignment after an auth user exists.
- Student Google login remains student-only and does not imply admin or organizer permission.
- LocalStorage admin is an explicit demo fallback only, not a production security boundary.

Phase 4:

- Organization admin role.
- Organization-scoped permissions.

Phase 5+:

- Student accounts.
- Saved activities.
- Private user data protected by RLS.

## Secret Handling

- Browser uses only public anon keys.
- Service-role keys never go to browser.
- App runtime must not use service-role keys for admin CRUD.
- `.env` files are local and ignored.
- Use `.env.example` only for variable names, never real values.
- Do not create Supabase cloud projects or production secrets without explicit approval.

## Public Read Boundary

- Public visitors can read published activity data only.
- Public feed/detail reads should use `public.public_activities` or an equivalent published-only projection.
- Public visitors cannot create, edit, publish, unpublish, save, register, check in, submit evidence, or manage internal workflows.

## Risk Areas

- RLS policies.
- Storage policies.
- Admin-only routes.
- Source import raw text.
- Evidence uploads in future phases.
