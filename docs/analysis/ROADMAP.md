# TDMU Activity Platform - Roadmap

## Roadmap Principles

- The platform is not an official replacement for TDMU's training-point system at MVP stage.
- MVP should be a useful student-facing activity discovery tool first.
- The product is an internal TDMU student platform, not an open event website for outside users.
- Public feed can remain readable, but saved activity, registration, check-in, evidence, and any future official training-point workflows require authenticated TDMU accounts.
- Student self-registration is limited to `@student.tdmu.edu.vn`; admin, teacher, and organizer roles are manually assigned or explicitly seeded in development.
- The system should gradually become an organization-managed event platform.
- Facebook scraping/crawling is optional, experimental, and never a core dependency.
- Imported post content must be reviewed by a human before publishing.
- Build in small phases.
- Every phase must have tests and validation.
- Never commit secrets, `.env` files, generated build outputs, or private student data.

## Phase 0 - Repo Foundation And Documentation

Goal:

- Establish project decisions, structure, and agent-safe working rules before application code starts.

Features:

- Create planning docs.
- Create product brief.
- Create architecture and database drafts.
- Create design-system brief.
- Create first implementation spec for public activity feed.
- Define validation checklist and prompt-log format.

Non-goals:

- No app scaffold.
- No Supabase project creation.
- No dependency installation.
- No crawler.
- No fake secrets.

Acceptance criteria:

- `docs/analysis/` contains the planning documents.
- MVP scope is explicitly bounded.
- Tech stack decision is documented.
- Database draft exists.
- AI-agent workflow rules exist.
- Phase 1 spec is ready before code begins.

Validation checklist:

- `git status` reviewed.
- Docs are readable and internally consistent.
- No application code changed.
- No secrets or generated files added.

Suggested AI agent task size:

- 1 to 3 documents per task, or one spec per task.

## Phase 1 - Public Activity Feed MVP

Goal:

- Let students view and filter published activities without logging in.

Features:

- Next.js app scaffold.
- Public activity feed.
- Activity detail page.
- Filters by organization, faculty/institute/club, category, date, and registration deadline status.
- Seed/sample data.
- Basic responsive layout.

Non-goals:

- No admin dashboard yet unless needed for demo data.
- No crawler.
- No QR check-in.
- No official training point calculation.
- No official student participation workflows.
- No notifications.

Acceptance criteria:

- Public visitors can browse published activities.
- Filters work with seed/sample data.
- Activity detail pages show source and registration links when present.
- Only published activities appear publicly.
- Empty states and missing optional fields are handled cleanly.

Validation checklist:

- Lint passes.
- Type check passes.
- Build passes.
- Unit tests cover filter logic.
- Playwright test covers feed-to-detail navigation.
- Desktop and mobile screenshots reviewed.

Suggested AI agent task size:

- One page, component group, or data fixture per task.

## Phase 2 - Admin Manual Posting

Goal:

- Allow an admin to create, edit, preview, and publish activities manually.

Features:

- Admin authentication.
- Auth foundation for future TDMU-account workflows.
- Activity create/edit form.
- Draft, pending, published, expired statuses.
- Poster URL or upload.
- Source URL storage.
- Basic validation.
- Admin list view for activities.

Non-goals:

- No organization self-service.
- No full student account workflows beyond email-domain registration foundation if explicitly implemented.
- No direct registration.
- No crawler.
- No complex RBAC.

Acceptance criteria:

- Admin can create a draft activity.
- Admin can publish an activity.
- Published activity appears in the public feed.
- Draft and pending activities do not appear publicly.
- Admin can edit existing activity details.

Validation checklist:

- Lint, type check, build pass.
- Form validation tests cover required fields.
- Status transition tests exist.
- RLS policies are reviewed if Supabase is connected.
- Playwright test covers admin create to public visibility.

Suggested AI agent task size:

- One admin screen or one server/database workflow per task.

## Phase 3 - Assisted Import From Pasted Fanpage Content

Status:

- Local prototype started on 2026-06-06.
- Spec lives in `specs/003-assisted-import/`.
- Current implementation is admin-only paste-and-review, localStorage-backed, rule-based, and not production source ingestion.

Goal:

- Reduce manual data-entry work while preserving human review.

Features:

- Admin can paste fanpage post text or a source link.
- Rule-based parser suggests title, dates, deadline, location, registration link, source link, and training-point hints.
- Admin reviews and edits suggestions before creating an activity.
- Source import record is stored.
- Imported activity is saved as `draft` or `pending` until an admin explicitly publishes it.

Non-goals:

- No automatic crawler.
- No auto-publish.
- No scraping protected content.
- No Facebook API.
- No AI parser unless rule-based parsing proves insufficient.

Acceptance criteria:

- Pasted content creates a draft suggestion, not a public activity.
- Admin can edit all suggested fields.
- Original raw text and source URL are stored privately.
- Imported content requires explicit review before publishing.

Validation checklist:

- Parser unit tests cover Vietnamese date/deadline/link patterns.
- Bad or ambiguous input does not crash the app.
- Source import records are not publicly readable.
- Playwright test covers paste, review, create draft.

Suggested AI agent task size:

- One parser rule group or one review UI step per task.

## Phase 4 - Organization Portal

Spec:

- Draft/future spec lives in `specs/004-organization-portal/`.
- This phase is not approved for implementation until the open product decisions in that spec are resolved.

Goal:

- Allow approved organizations to submit and manage their own activity drafts.

Features:

- Organization admin role.
- Organization dashboard.
- Create/edit own activities.
- Submit for review.
- System admin approval flow.
- Basic organization profile management.

Non-goals:

- No direct registration unless Phase 6 starts.
- No check-in.
- No official point approval.
- No complex multi-level approval tree.

Acceptance criteria:

- Organization admin can create activities only for their organization.
- Submitted activities enter pending status.
- System admin can approve or reject.
- Approved activities become published.
- Organization admin cannot edit other organizations' activities.

Validation checklist:

- RLS policies tested for admin and organization admin.
- Role-based UI states reviewed.
- Lint, type check, build pass.
- Playwright tests cover organization submit and admin approve.

Suggested AI agent task size:

- One role workflow or one dashboard screen per task.

## Phase 5 - Student Accounts And Saved Activities

Goal:

- Let students personalize discovery without introducing heavy administrative workflows.

Features:

- Student login.
- Save/unsave activities.
- Saved activities page.
- Optional personal calendar view.
- Basic deadline reminders in-app if simple.

Non-goals:

- No evidence files.
- No official training-point records.
- No QR check-in.
- No complex notification system.

Acceptance criteria:

- Student can save a published activity.
- Student can remove a saved activity.
- Student can view saved activities.
- Students cannot see other students' saved lists.

Validation checklist:

- RLS policies tested for saved activities.
- Unit tests cover save uniqueness.
- Playwright test covers login, save, view saved list.
- Privacy review completed.

Suggested AI agent task size:

- One student account feature per task.

## Phase 6 - Registration & Participation Evidence

Tên tiếng Việt: Đăng ký hoạt động và lưu minh chứng tham gia.

Spec: `specs/006-registration-participation-evidence/` (IMPLEMENTATION-COMPLETE at approved scope, 2026-06-08 final audit).

Trạng thái rollout:

- Phase 6 implementation-complete: DB schema + RLS + storage policy + transition guard, registration flow (register/cancel/re-register/self-mark attended), evidence flow (upload/list/delete với signed URL), unit tests 110/110, e2e 30/30, supabase:smoke pass.
- QR/check-in vẫn là future feature và không nằm trong Phase 6.

Goal:

- Cho phép sinh viên đã đăng nhập đăng ký hoạt động, theo dõi đăng ký của mình, tự đánh dấu đã tham gia ở mức cá nhân, và lưu minh chứng cá nhân để tự đối chiếu nếu trường tính sót.

Features:

- Direct registration cho hoạt động published còn mở đăng ký.
- Registration status (`registered`, `cancelled`, `attended`).
- My registrations: sinh viên xem danh sách hoạt động đã đăng ký của chính mình.
- Self-mark attended: sinh viên tự đánh dấu một đăng ký là đã tham gia (ghi chú cá nhân, không phải điểm danh chính thức).
- Personal participation evidence: sinh viên upload/xem/xóa minh chứng cá nhân (ảnh hoặc PDF nhỏ).
- Evidence metadata trong DB; file ở private bucket; xem qua signed URL ngắn hạn.

Non-goals:

- No QR check-in. QR/check-in là future feature, chỉ làm khi có người vận hành thật từ khoa/viện/đoàn/CLB.
- No official attendance / điểm danh chính thức. `attended` chỉ là cờ tự đánh dấu cá nhân.
- No admin/organizer review of evidence in Phase 6. Minh chứng là dữ liệu cá nhân, không xác nhận chính thức.
- No official training-point calculation.
- No export, no notification, no payment.
- No seat allocation / capacity / waitlist.
- No Facebook crawler/scraping.

Acceptance criteria:

- Student can register for a published, open activity.
- Student cannot register after deadline if the activity enforces a deadline.
- Student can view own registrations and cancel own registration.
- Student can self-mark a registration as attended (personal note only).
- Student can upload/view/delete own evidence; files live in a private bucket with short-lived signed URLs.
- Invalid file type/size, over per-activity file count, or over per-user quota is rejected.
- Students cannot read/modify other students' registrations or evidence.

Validation checklist:

- Registration RLS policies tested (own-row student).
- Evidence RLS + storage bucket policies tested (owner-only).
- Deadline logic unit-tested.
- File upload tests cover invalid file types and size/quota limits.
- Privacy review completed.
- Playwright test covers register, view registrations, self-mark attended, upload/delete evidence (mock/demo session).

Suggested AI agent task size:

- One registration or one evidence workflow per task.

## Phase 7 - Evidence Review

Status:

- IMPLEMENTATION-COMPLETE at approved small scope (2026-06-08).
- Spec lives at `specs/007-evidence-review-training-point-support/`.
- Implemented scope is intentionally narrow: reviewer list, review status, internal notes, and reviewer read-only signed URL access.
- Reference-point support was removed from active scope on 2026-06-08 so students do not focus on point-like signals.
- Validation after product vision audit/hardening: `pnpm typecheck` pass, `pnpm lint` pass, `pnpm test` 122/122 pass, `pnpm build` pass, `pnpm test:e2e` 36/36 pass, and `pnpm supabase:smoke` pass after cleanup and hardening migrations.

Goal:

- Support organizers/reviewers with evidence review workflows, building on the personal evidence stored in Phase 6.

Phân biệt với Phase 6:

- Phase 6 chỉ là minh chứng cá nhân do sinh viên tự lưu để tự đối chiếu, KHÔNG chính thức, KHÔNG có ai duyệt.
- Phase 7 thêm review workflow và role-based reviewer access trong scope nhỏ của spec 007; không mở sang điểm tham khảo, official scoring hay QR/check-in.

Features:

- Evidence review status và review notes (do reviewer, không phải sinh viên).
- Reviewer access giới hạn theo role.
- Reviewer read-only access to evidence files through short-lived signed URLs.

Non-goals:

- No claim to replace official TDMU scoring.
- No automatic official point assignment.
- No reference-point entry/display.
- No broad access to private evidence files.
- No exportable official score/history in this small Phase 7 scope.
- No QR/check-in or official attendance.

Acceptance criteria:

- Evidence files remain private by default (đã có từ Phase 6).
- Reviewer access is limited by role.
- Student can see review status for their own evidence.
- Internal review notes are not visible to students.
- Review actions không sửa được minh chứng gốc của sinh viên.

Validation checklist:

- Storage bucket policies reviewed.
- Table RLS policies reviewed (student-own vs reviewer-read).
- File upload tests cover invalid file types and size limits.
- Privacy review completed.
- Manual review of all user-facing wording.

Suggested AI agent task size:

- Future changes should stay similarly small: one review workflow or one RLS policy group per task.

## Phase 8 - Optional Source Monitor / Crawler Experiment

Goal:

- Explore whether public sources can generate useful candidate activities without becoming a platform dependency.

Features:

- Source list management.
- Scheduled source checks only where allowed.
- Candidate activity queue.
- Parser suggestions.
- Human review before conversion.
- Logging and error reporting.

Non-goals:

- No auto-publishing.
- No scraping behind login walls.
- No proxy/captcha arms race.
- No dependency on Facebook for platform uptime.
- No collection of unnecessary personal data.

Acceptance criteria:

- Source monitor creates private candidates only.
- Admin must review before publishing.
- The public feed still works if the monitor fails.
- Errors are visible to admins.
- Legal/terms review is completed before production use.

Validation checklist:

- Worker can fail without affecting the public app.
- Logs do not include secrets.
- Candidate queue is private.
- Parser tests cover representative sources.
- Human review flow tested.

Suggested AI agent task size:

- One source type, parser rule group, or worker function per task.

## Roadmap Recommendation

Complete Phase 0 and Phase 1 before touching crawler, QR, evidence, AI recommendation, or mobile app work. The platform becomes valuable when students can trust the feed and when organizers can publish with less friction than scattered manual channels.
