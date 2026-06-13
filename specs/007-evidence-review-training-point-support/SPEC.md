# Spec 007 - Evidence Review

Ten tieng Viet: Duyet minh chung tham gia.

Trang thai: IMPLEMENTATION-COMPLETE at approved scope (2026-06-08). Spec nay da duoc implement theo scope nho ben duoi.

## Goal

Cho phep reviewer duoc phan quyen xem danh sach minh chung sinh vien da upload o Phase 6, mo file bang signed URL ngan han, cap nhat trang thai review, va ghi chu noi bo.

Student-facing UI hien tai an trang thai review minh chung theo product decision moi. Backend/reviewer review metadata van giu nguyen de admin/organizer review noi bo; khong hien diem tham khao hay bat ky so diem nao trong Phase 7 de sinh vien khong tap trung vao diem.

## Users

- Student (`@student.tdmu.edu.vn`): xem minh chung cua chinh minh; UI hien tai khong hien `pending`/`accepted`/`rejected`.
- Admin: review minh chung cua moi hoat dong.
- Organizer: review minh chung cua hoat dong thuoc organization minh duoc gan trong `profiles.organization_id`.
- Public/anon: khong co quyen voi review/evidence private.

## User Stories

- La reviewer, toi muon xem danh sach minh chung da upload theo hoat dong, de doi chieu khi sinh vien can ho tro.
- La reviewer, toi muon mo file minh chung qua signed URL ngan han, de khong can public hoa file private.
- La reviewer, toi muon danh dau minh chung la `pending`, `accepted`, hoac `rejected`, de co trang thai doi chieu ro rang.
- La reviewer, toi muon ghi chu noi bo cho quyet dinh review, de cac reviewer khac hieu ngu canh ma khong hien ghi chu nay cho sinh vien.
- La student, toi muon quan ly minh chung cua minh ma khong thay trang thai review trong UI hien tai, de man hinh chi tap trung vao luu tru/doi chieu ca nhan.

## In Scope

- Route review danh cho admin/organizer, vi du `/admin/evidence`.
- Danh sach evidence gom thong tin hoat dong, sinh vien, file, thoi gian upload, kich thuoc file, va `review_status`.
- Filter nho: theo status review va keyword hoat dong/email/file.
- Reviewer tao signed URL ngan han de xem file private khi co quyen voi hoat dong lien quan.
- Reviewer update:
  - `review_status`: `pending`, `accepted`, `rejected`.
  - `review_note_internal`: ghi chu noi bo, khong hien cho student.
- Student evidence panel hien danh sach minh chung cua chinh minh, nhung khong hien trang thai review trong UI hien tai.
- Reviewer backend van luu `review_status` va `review_note_internal`; note noi bo khong hien cho student.
- RLS/storage policy mo read cho reviewer theo role hien co, khong mo delete/upload thay student.

## Non-Goals

Khong lam trong Phase 7:

- Khong QR/check-in.
- Khong diem danh chinh thuc.
- Khong diem tham khao.
- Khong tinh diem ren luyen chinh thuc.
- Khong export bang diem, khong export danh sach minh chung.
- Khong thay the he thong diem ren luyen cua TDMU.
- Khong admin sua/xoa/upload thay minh chung cua student.
- Khong broad access den tat ca private files neu khong co role hop le.
- Khong tao role/RBAC phuc tap moi.
- Khong service-role runtime.
- Khong crawler/Facebook, payment, mobile app, AI recommendation, notification/email.

## Product Decisions

1. Reviewer scope dung `public.can_manage_activity(activity.organization_id)` da co tu Phase 2. Admin co full scope, organizer chi theo organization.
2. Ghi chu review la noi bo. Student khong duoc doc note noi bo hay reviewer id.
3. Student van co quyen xoa minh chung cua chinh minh nhu Phase 6. Vi Phase 7 khong tao ho so diem chinh thuc, viec xoa minh chung se xoa ca review note lien quan qua cascade.
4. Khong co `reference_training_points` trong active scope. UI khong duoc dung tu ngu "diem da cong", "diem tham khao", "diem chinh thuc", "da xac nhan diem".
5. Review action chi cap nhat review metadata, khong cap nhat `storage_path`, `file_name`, `mime_type`, `size_bytes`, `user_id`, `activity_id`.
6. Student-facing UI hien tai an review status theo product decision; khong reintroduce badge "Dang cho review" neu chua co quyet dinh moi.

## Workflows

### Reviewer list

1. Reviewer vao `/admin/evidence`.
2. Server loader xac thuc session va profile role.
3. Query chi tra ve evidence ma reviewer co quyen quan ly hoat dong.
4. Reviewer loc theo status hoac keyword.
5. Reviewer bam "Xem" de tao signed URL ngan han.
6. Reviewer cap nhat status/note trong form nho tren tung row/card.

### Student evidence UI

1. Student vao detail activity da co evidence panel Phase 6.
2. Panel load own evidence.
3. Tung file hien metadata can thiet nhu ten tep, kich thuoc, thoi gian upload va thao tac xem/xoa/thay.
4. Khong hien badge `Dang cho review`, `Da chap nhan de doi chieu`, `Bi tu choi`, diem tham khao, note noi bo, hay reviewer identity.

## Acceptance Criteria

- [x] Admin xem duoc danh sach evidence cua tat ca activities.
- [x] Organizer chi xem duoc evidence cua activity thuoc organization minh quan ly.
- [x] Student khong xem duoc evidence/review note cua student khac.
- [x] Reviewer tao signed URL duoc cho file trong scope; khong tao duoc cho file ngoai scope.
- [x] Reviewer update duoc `pending`/`accepted`/`rejected` va note noi bo.
- [x] Review update khong sua metadata/file goc cua evidence.
- [x] Student-facing UI hien tai an review status cua evidence cua chinh minh.
- [x] Student khong thay internal review note.
- [x] UI khong hien diem tham khao, khong hien badge review status cho student, va khong goi review la diem danh hay xac nhan diem ren luyen chinh thuc.
- [x] Khong co service-role key trong runtime.
- [x] Khong co QR/check-in, official attendance, export diem, crawler, payment, mobile app, AI recommendation.

## Rollout Plan

1. Spec-only: tao spec 007 va cap nhat index/roadmap/prompt log.
2. DB/RLS/storage: additive migration cho review columns, internal note table, reviewer RLS, storage reviewer read policy; cap nhat smoke.
3. Server/data layer: repository/loader/actions cho reviewer list, signed URL, review update; cap nhat student evidence shape.
4. UI: reviewer page; student evidence panel khong hien review status theo product decision hien tai.
5. Tests: unit, e2e, smoke; full validation.
6. Docs final: cap nhat status Phase 7 implementation-complete neu validation pass.

## Migration / Production Risk

- RLS/storage la rui ro cao nhat: khong duoc ro ri private evidence giua student, hoac mo qua rong cho organizer.
- Column/table grants can dung dung muc: internal note khong nam tren row student co the doc.
- Signed URL khong log ra console/analytics.
- Migration khong drop/rename cot bang Phase 6. Migration cleanup chi drop cot diem tham khao cua ban Phase 7 cu neu da tung tao trong DB dev.
- Supabase local smoke phai chay neu migration/policy thay doi.
