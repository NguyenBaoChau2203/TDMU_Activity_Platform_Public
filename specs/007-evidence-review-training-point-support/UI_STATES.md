# UI States - Evidence Review

Trang thai: IMPLEMENTATION-COMPLETE at approved small scope (2026-06-08).

## Reviewer page `/admin/evidence`

### Access states

- Anon: redirect/login message; no evidence data fetched.
- Student: permission message; no evidence data fetched.
- Admin: can see all reviewable evidence.
- Organizer: can see only evidence for activities in assigned organization.

### List states

- Loading: compact skeleton rows/cards.
- Empty all: "Chua co minh chung nao can review."
- Empty filter: "Khong co minh chung khop bo loc."
- Error: clear message, no fallback to localStorage in production.

### Row/card content

- Activity title and organization.
- Student email/display name if available.
- File name, MIME/size, uploaded date.
- Review status badge:
  - `pending`: "Cho review".
  - `accepted`: "Da chap nhan de doi chieu".
  - `rejected`: "Da tu choi".
- Internal note textarea or compact edit field for reviewer only.
- Buttons:
  - View file: opens signed URL.
  - Save review: updates status/note.

### Review form states

- Status select: pending/accepted/rejected.
- Internal note: optional, max 1000 chars.
- Saving: disable submit and show pending state.
- Success: row/card updates in place.
- Validation errors: status invalid, note too long.
- Permission error: show clear message if reviewer lost scope/session.

## Student evidence panel

Phase 7 extends the reviewer backend but does NOT expose review status to students.

- Existing Phase 6 evidence list and upload states remain exactly as is.
- Student MUST NOT see review status (`pending`, `accepted`, `rejected`).
- Never show diem tham khao or any point-like number.
- Never show `review_note_internal` or reviewer identity.
- No copy should mention review status or reference point.

## Navigation

- Add reviewer/admin navigation link only when session role is `admin` or `organizer`.
- Keep existing student navigation unchanged.
- Do not add a public landing page or marketing section.

## Responsive rules

- Mobile-first list/cards.
- Desktop can use a dense table or card list consistent with existing admin dashboard.
- No nested decorative cards.
- No large hero.
- Text must wrap cleanly in buttons/badges.
- Use existing Tailwind/shadcn-compatible components and lucide icons where already used.

## Forbidden copy

Do not use:

- "Diem da cong"
- "Diem tham khao"
- "Diem chinh thuc"
- "Da xac nhan diem"
- "Diem danh chinh thuc"
- "Thay the he thong diem ren luyen"

Use:

- "Ho tro doi chieu"
- "Trang thai review minh chung"
- "Khong phai xac nhan diem chinh thuc"
