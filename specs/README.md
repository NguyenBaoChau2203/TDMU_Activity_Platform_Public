# Specs

> 💡 **Note for International Reviewers**: Detailed specifications and domain requirements are written in Vietnamese, as the application's target audience and operational context are specific to Thủ Dầu Một University (TDMU) in Vietnam.

Specs define what agents may implement.

Rule:

- No major feature should be implemented without an active spec.
- Each spec must include goals, non-goals, acceptance criteria, and validation.

Current active spec:

- None.

Completed specs:

- `001-public-activity-feed` (Phase 1).
- `002-admin-manual-posting` (Phase 2, Supabase-backed admin CRUD + RLS + Google OAuth student auth).
- `003-assisted-import` (Phase 3 local prototype).
- `005-saved-activities` (Phase 5, Supabase `saved_activities` with own-row RLS) - completed.
- `006-registration-participation-evidence` (Phase 6, Registration & Participation Evidence) - implementation-complete at approved scope (2026-06-08 final audit). DB/RLS/storage/registration flow/evidence flow/tests/smoke all passing.
- `007-evidence-review-training-point-support` (Phase 7, Evidence Review) - implementation-complete at approved scope (2026-06-08). Reviewer list/status/internal notes/student safe status UI/DB RLS/storage read policy/tests are implemented. Reference-point display/storage was removed from active product scope.
- `008-fanpage-directory` (Fanpage Directory) - public fanpage listing plus admin-managed fanpage/avatar fields on organizations.

Next implementation stage:

- No active implementation stage. QR/check-in, official attendance, reference-point display, official training-point scoring, and exports remain future work and require a new approved spec.

Draft / future specs:

- `004-organization-portal` (Phase 4, organization-managed draft submission) - draft only, not approved for implementation. Open decisions remain around organizer role naming, reject model, post-publish edits, organization profile fields, organizer use of assisted import, and manual account assignment.

Use `_template.md` when creating new specs.
