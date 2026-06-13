# UI States - Organization Portal

Trang thai: DRAFT / FUTURE.

## Organizer Dashboard

- Loading: compact list skeleton.
- Empty: "Don vi cua ban chua co ban nhap hoat dong."
- Permission: anon/student thay thong bao can tai khoan organizer/admin; khong fetch private drafts.
- Error: thong bao ro, khong fallback localStorage trong production.

## Activity Draft Form

- Create draft.
- Edit own draft.
- Submit for review.
- Validation errors for required fields: title, organization, category, start time, description, status.
- Source URL/registration URL validation.
- Deadline warning if registration deadline is in the past.

## Admin Review

- Pending queue for organization-submitted drafts.
- Approve/publish action.
- Return/reject action only after product decision on reject model.
- Internal note visible only to admin/organizer roles in scope.

## Public Visibility

- Draft/pending/rejected items are never public.
- Published items appear through the same public feed/detail as Phase 1/2.

## Copy Rules

- No official training-point or scoring copy.
- No QR/check-in copy.
- No auto-publish promise.
- Keep wording practical: "gui review", "ban nhap", "da xuat ban", "can cap nhat".
