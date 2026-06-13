# Acceptance Criteria

- [x] Public feed remains available without login.
- [x] Student registration accepts `@student.tdmu.edu.vn`.
- [x] Student registration rejects non-school email domains.
- [x] Student registration has both client-side validation and shared domain/server-side guard.
- [x] Public registration cannot create admin accounts.
- [x] Admin dev account can log in.
- [x] Admin dashboard is available only after admin login.
- [x] Admin can create a draft activity.
- [x] Admin can edit an activity.
- [x] Admin can set status to `draft`, `pending`, `published`, or `expired`.
- [x] Admin can publish/unpublish from dashboard.
- [x] Admin can delete a `draft` activity only when it has no saved activity, registration, or participation evidence rows attached.
- [x] Published local activity appears in the public feed.
- [x] Draft/pending/expired activities do not appear in the public feed.
- [x] Source URL can be stored.
- [x] Poster URL can be stored when simple.
- [x] Future official participation workflows are documented as login-required for TDMU accounts.
- [x] No `.env`, secrets, Supabase project, crawler, QR, evidence, payment, AI recommendation, or complex RBAC is added.
- [x] Supabase Phase 2 foundation migration is prepared without cloud project creation or production secrets.
- [x] RLS foundation documents public published-read, own-profile student read, admin activity management, and private source imports.
- [x] Supabase JS runtime helpers exist but stay disabled without public env vars.
- [x] `.env.example` documents public Supabase env names without real values.
- [x] Public activity projection excludes audit UUID fields from anonymous reads.

## Status Notes

- These criteria are satisfied for the Phase 2 localStorage prototype only.
- This is not production authentication or production data storage.
- Supabase Auth/Postgres/RLS remains a separate foundation checkpoint before real users, private data, or production admin workflows.
- Supabase foundation is now prepared as SQL/docs, but the app is not connected to a Supabase project yet.
- Runtime helpers are present for the next auth/database wiring step, while localStorage remains the active prototype data path.

## Production CRUD Checkpoint

- [x] Admin activity create/update/publish/unpublish has a Server Actions path backed by `src/lib/server/activity-repository.ts`.
- [x] Server Actions use the session-aware Supabase anon client and do not use a service-role key.
- [x] Production activity mutations require a manually assigned `admin` or organization-scoped `organizer` profile role.
- [x] Student Google login does not grant admin CRUD permission.
- [x] Public/anon users remain read-only and see only published activity projection fields.
- [x] Audit UUID columns stay out of `public.public_activities`.
- [x] LocalStorage admin remains only an explicit demo fallback when Supabase production session/role is unavailable.

## Production Status Notes

- A real admin/organizer profile must be assigned manually in Supabase after the auth user exists.
- Public UI must not create admin, organizer, teacher, or organization-admin accounts.
- Organizer support is intentionally small: organizer can manage activities only for its assigned `organization_id`.
- Phase 3 assisted import remains local demo in this checkpoint; raw pasted source text is not moved to production storage yet.
