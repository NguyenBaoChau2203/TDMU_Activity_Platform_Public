# Data Contract - Organization Portal

Trang thai: DRAFT / FUTURE.

## Existing Reuse

Phase 4 nen reuse cac bang da co:

- `public.profiles`
- `public.organizations`
- `public.activities`
- `public.activity_categories`
- `public.activity_tags`
- `public.activity_tag_map`

Role hien co:

```ts
type UserRole = "student" | "admin" | "organizer";
```

`profiles.organization_id` la boundary chinh cho organizer scope.

## Activity Ownership Rules

- Admin co the select/insert/update/delete activities trong approved admin CRUD scope.
- Organizer chi duoc tao/sua activity voi `organization_id = profiles.organization_id`.
- Organizer submit activity bang status `pending`.
- Public chi doc activities `published` qua public projection.
- Student khong co quyen tao/sua activity.

## Potential Future Fields

Chi them neu active spec duyet:

- `activities.review_note_internal text null`: note noi bo admin/organizer, khong public.
- `activities.submitted_at timestamptz null`: luc organizer gui review.
- `activities.reviewed_at timestamptz null`: luc admin approve/reject.
- `activities.rejected_at timestamptz null`: chi neu chot status/reject model.

Khong them field diem, QR/check-in, attendance, export, hoac crawler trong Phase 4.

## RLS Expectations

- Organizer read own organization drafts/pending/published rows.
- Organizer cannot read drafts/pending rows of other organizations.
- Organizer insert/update must satisfy `public.can_manage_activity(organization_id)`.
- Admin can read/review all activities.
- Public projection excludes private review notes, audit UUIDs, and draft/pending rows.
- Source import raw text remains private and admin/organizer scoped only if assisted import is explicitly approved for organizer.

## Auth Assignment

Organizer roles must be assigned manually by trusted admin/Supabase workflow after the auth user exists. Public student Google login must never create `admin`, `organizer`, or organization-admin roles.
