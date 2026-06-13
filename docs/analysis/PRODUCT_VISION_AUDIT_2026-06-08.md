# Product vision audit - 2026-06-08

> **English Note**: This is an internal product vision audit document written in Vietnamese. It evaluates the current MVP implementation against the core vision and roadmap, validating database constraints, RLS policies, testing suites, and feature boundaries.

## Verdict

Website hiện đã đúng phần lõi của vision ở phạm vi đã duyệt: sinh viên có cổng tập trung để xem/lọc hoạt động, lưu hoạt động, đăng ký, xem hoạt động đã đăng ký/tham gia, tự lưu minh chứng cá nhân; admin có CRUD thủ công, assisted import dạng paste-to-draft ở local prototype, và reviewer có review minh chứng ở phạm vi nhỏ. Không phát hiện code runtime triển khai Facebook crawler/scraping, QR/check-in, điểm rèn luyện chính thức, export, hay service-role runtime.

Các phần chưa đủ scope để implement ngay: Phase 4 organization portal, admin taxonomy CRUD production, production source import records, workflow tự đăng của CLB/thầy cô, quản lý danh sách/số lượng, điểm danh thông minh, tổng hợp danh sách. Những mục này nên nằm ở spec/roadmap trước khi code.

## Vision matrix

| Product vision item | Hiện trạng | Phase/spec | Code/DB/UI/test | Verdict |
| --- | --- | --- | --- | --- |
| Cổng tập trung hoạt động cho sinh viên | Feed public, detail, seed/Supabase production path | Phase 1 | `ActivityFeed`, `ActivityDetailPage`, activity repository/tests/e2e | Done |
| Lọc theo chủ đề và đơn vị tổ chức | Chủ đề, khoa/viện, trạng thái hạn đăng ký; đã bổ sung filter đúng `organizationId` | Phase 1/2 | `activity-filters`, UI filter, unit/e2e | Done for current data; admin taxonomy CRUD Missing |
| Sinh viên lưu hoạt động | Supabase `saved_activities` + demo fallback | Phase 5 | RLS own-row, UI saved page, tests | Done |
| Sinh viên đăng ký/xem đã đăng ký/tham gia | Register/cancel/re-register/self-mark attended personal scope | Phase 6 | Server actions/repository/RLS/tests/e2e/smoke | Done |
| Sinh viên lưu minh chứng cá nhân | Private bucket + metadata, own-row RLS, signed URL | Phase 6 | Evidence panel/repository/RLS/storage/tests | Done |
| Admin đăng nhanh bằng paste nội dung/link, không crawler | Assisted import tạo draft để admin review, local prototype only | Phase 3 | Import parser/page/e2e; no Facebook scraping/API | Partial: prototype done, production storage future |
| Admin quản lý taxonomy | Có seed categories/faculties/organizations; chưa có admin CRUD taxonomy | Future scope | Data hardcode/seed + filters | Missing/Future |
| Hoạt động hết hạn đăng ký không còn nổi bật; admin được nhắc | Deadline status dùng ngày thật; card/detail/admin warning đã được chỉnh | Phase 1/2 audit fix | `getRegistrationStatus`, cards, admin panel, e2e | Done for current scope |
| Tương lai CLB/thầy cô tự đăng | Chưa implement; đã tạo Phase 4 draft/future spec | Phase 4 draft | `specs/004-organization-portal/` | Future |
| Tương lai QR/check-in/official scoring/export | Không implement runtime; chỉ giữ roadmap/future boundary | Future only | Docs/search/code audit | Future |

## Phase verdict

| Phase/spec | Verdict | Notes |
| --- | --- | --- |
| 001 public feed | Done | Feed/detail/filter/status tests pass; no crawler. |
| 002 admin manual posting + auth | Done at current scope | Admin CRUD and Google student auth exist; taxonomy CRUD is not part of implemented scope. |
| 003 assisted import | Done as local prototype | Paste-to-draft only; no auto-publish and no Facebook scraping/API. Production source-import storage remains future. |
| 004 organization portal | Draft/Future | Spec was missing; created a draft proposal with open product decisions, no implementation. |
| 005 saved activities | Done | Supabase own-row RLS with demo fallback clearly labelled. |
| 006 registration + personal evidence | Done | Personal registration/evidence only; no official attendance/scoring. Added DB hardening for registration timestamp tamper and evidence path scope. |
| 007 evidence review | Done at approved small scope | Review status and internal notes only; no reference-point field in active scope. Folder name still contains historical wording. |
| Future roadmap | Future | QR/check-in, official points, exports, organizer self-service require new approved spec/operator. |

## Findings fixed in this audit

- Deadline logic no longer defaults production UI to the old demo reference date; tests pass explicit demo date where needed.
- Public filters now separate organizer (`organizationId`) from related faculty/institute.
- Admin dashboard now surfaces published activities whose registration deadline is closed or closing soon, with edit/unpublish prompts.
- Closed-deadline activity copy is less misleading: it says registration is closed, not that the activity ended.
- Participation copy avoids implying official attendance/training-point handling.
- Registration timestamp columns are now trigger-managed from status transitions; authenticated users get `UPDATE(status)` only.
- Evidence metadata `storage_path` now has a DB constraint matching `evidence/{user_id}/{activity_id}/...`.
- Phase 4 missing spec gap is documented as draft/future, not silently implemented.
- Feature boundary/docs/spec status drift around Phase 3/6/7 and current evidence scope was cleaned up.

## Residual risks and future work

- Admin taxonomy management needs a dedicated spec: CRUD, slug/merge rules, active/inactive taxonomy, migration from hardcode/seed, and UI impact.
- Production assisted import needs private Supabase source-import records and RLS before replacing the local prototype.
- Evidence delete and review updates are still multi-step repository flows; consider RPC/transaction design when production hardening begins.
- Phase 4 organization portal has open product decisions around role model, submission/rejection lifecycle, post-publish edits, and organizer onboarding.
- The Phase 7 directory name still includes historical `training-point-support`; current docs clarify that active product scope stores no point/reference field.
- CodeGraph database exists, but status command could not be rerun after edits because sandbox access failed and escalation was not available for that check.

## Validation

- `pnpm typecheck`: pass.
- `pnpm lint`: pass.
- `pnpm test`: pass, 224/224 tests.
- `pnpm build`: pass.
- `pnpm test:e2e`: pass, 36/36 tests across chromium and mobile-chrome.
- `pnpm supabase:smoke`: pass after approved Docker escalation.

