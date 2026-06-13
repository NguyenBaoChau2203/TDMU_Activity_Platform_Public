# Test Plan - Evidence Review

Trang thai: IMPLEMENTATION-COMPLETE at approved small scope (2026-06-08).

## Unit

- `EvidenceReviewStatus` accepts only `pending`, `accepted`, `rejected`.
- Internal note validation rejects over 1000 chars.
- Reviewer loader rejects anon/student.
- Reviewer loader allows admin.
- Reviewer loader allows organizer only for evidence whose activity organization matches profile organization.
- Reviewer loader does not return evidence outside organizer scope.
- Reviewer signed URL helper rejects evidence outside scope.
- Reviewer review update only changes review metadata and internal note.
- Review update never accepts client-supplied `reviewed_by`.
- Student evidence mapper includes safe review status.
- Student evidence mapper does not expose internal note or reviewer id.
- Runtime scan continues to reject service-role key usage in `src/`.

## RLS Smoke

Run through `pnpm supabase:smoke` after migration.

- Existing Phase 6 student own-row evidence assertions still pass.
- Existing owner-only storage write/delete assertions still pass.
- Existing student cannot read other student's evidence.
- Admin can select reviewable evidence rows.
- Organizer can select evidence for own organization activity.
- Organizer cannot select evidence for another organization activity.
- Student cannot select `participation_evidence_review_notes`.
- Student cannot update `review_status`.
- `participation_evidence.reference_training_points` does not exist after cleanup migration.
- Admin/organizer can update review metadata for scoped evidence.
- Organizer cannot update review metadata outside organization scope.
- Admin/organizer can select/upsert internal note for scoped evidence.
- Student cannot read/upsert internal note.
- Reviewer can create signed URL / select storage object for scoped evidence.
- Organizer cannot read storage object outside organization scope.
- Reviewer cannot delete storage object.
- Smoke/runtime scan confirms no service-role runtime path.

## E2E

- Student uploads evidence but does NOT see review status.
- Admin opens review page and sees uploaded evidence.
- Admin opens file via review action (mock/demo signed URL path if needed).
- Admin marks evidence accepted; student view does NOT change and still shows no review status or point-like copy.
- Admin marks evidence rejected; student view does NOT change.
- Organizer demo session sees only organization-scoped evidence if demo auth fixtures support organizer.
- Student cannot navigate to reviewer page.
- Review page filter by status works.

## Validation

Run final full suite:

- `git status --short --untracked-files=all`
- `pnpm typecheck`
- `pnpm lint`
- `pnpm test`
- `pnpm build`
- `pnpm test:e2e`
- `pnpm supabase:smoke`

If Supabase local smoke cannot run because Docker/Supabase local is unavailable, report the exact failure and do not silently skip.

## Manual review

- Review all UI copy to ensure no reference-point entry/display remains and review is not framed as official attendance/scoring.
- Review diff for scope creep: no QR/check-in, no official attendance, no export, no service-role runtime.
- Review RLS policies for student privacy and organizer scoping.
- Review storage policy for read-only reviewer access.
