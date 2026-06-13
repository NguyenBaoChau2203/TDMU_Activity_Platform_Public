# Test Plan - Organization Portal

Trang thai: DRAFT / FUTURE.

## Unit

- Role guard rejects anon/student and allows organizer/admin.
- Organizer input cannot override `organization_id` outside assigned profile organization.
- Activity validation still requires title, organization, category, start time, description, and safe URLs.
- Public mapper excludes internal review fields.

## RLS Smoke

- Organizer can select/insert/update activities for own organization.
- Organizer cannot select drafts/pending activities from another organization.
- Organizer cannot insert/update activities for another organization.
- Student cannot create/update activities.
- Anon cannot read drafts/pending activities.
- Admin can approve/publish.
- Public projection shows only published rows.

## E2E

- Organizer demo/mock session creates draft and submits for review.
- Admin sees pending item and publishes it.
- Public feed shows the activity only after admin publish.
- Organizer cannot access/edit another organization item.

## Validation

When Phase 4 becomes active, run:

- `pnpm typecheck`
- `pnpm lint`
- `pnpm test`
- `pnpm build`
- `pnpm test:e2e`
- `pnpm supabase:smoke`

If Supabase local smoke cannot run because Docker/Supabase local is unavailable, report the exact failure and do not silently skip.
