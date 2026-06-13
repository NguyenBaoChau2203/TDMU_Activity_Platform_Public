# RLS Notes

## Public Data

Can be publicly readable:

- Active faculties.
- Active organizations.
- Active categories.
- Active tags.
- Published activities.

## Private Data

Must not be publicly readable:

- Profiles beyond public display fields.
- Draft/pending activities.
- Source imports.
- Saved activities.
- Registrations.
- Check-ins.
- Evidence files.
- Notifications.

## Initial Policy Ideas

Phase 2 foundation migration:

- `supabase/migrations/202606060001_phase2_foundation.sql`
- Full note: `docs/architecture/SUPABASE_PHASE2_FOUNDATION.md`

Activities:

- Public can select where `status = 'published'`.
- Admin can select/insert/update/delete.
- Organization admin can manage own organization's activities later.

Profiles:

- User can read/update own profile.
- Admin can read needed profile records.

Saved activities:

- User can select/insert/delete own rows.

Source imports:

- Admin only in early phases.
- Organization admin can manage own imports later.

## Phase 2 Implemented Foundation

- Public read is limited to active metadata and published activities.
- Students can read only their own profile plus the same published activity feed as public users.
- Admin checks use a security-definer helper function and indexed `profiles.role`.
- Activity/tag/source policy columns are indexed.
- `source_imports` has no public read policy.
- No saved activity, registration, check-in, evidence, or training-point tables are created yet.

## Production Admin Activity CRUD

Migration:

- `supabase/migrations/202606060003_admin_activity_crud_boundary.sql`

Runtime:

- Server Actions call a small repository layer with the authenticated Supabase anon client.
- No service-role key is used by app runtime.
- Server Actions check the current profile role before writing; RLS remains the database enforcement layer.

Roles:

- `admin`: can manage all activities.
- `organizer`: can manage only activities where `activities.organization_id = profiles.organization_id`.
- `student`: cannot insert, update, publish, unpublish, or delete activities.
- Public/anon: read-only published projection.

Audit:

- App code does not send `created_by` or `approved_by`.
- The activity trigger sets `created_by`, `approved_by`, and `published_at` from `auth.uid()`/status transitions.
- `public.public_activities` continues to exclude audit UUID columns.

Manual role assignment:

- Admin/organizer production roles must be assigned manually in Supabase DB after a real auth user exists.
- Public signup/login must never create admin or organizer roles.

## Storage Notes

Poster images may be public.

Evidence files must be private and phase-gated.
