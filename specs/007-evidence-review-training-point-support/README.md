# Spec 007 - Evidence Review

Ten tieng Viet: Duyet minh chung tham gia.

Trang thai: IMPLEMENTATION-COMPLETE at approved scope (2026-06-08). Spec nay chi cho phep workflow review nho va an toan tren nen Phase 6; khong mo rong sang diem danh chinh thuc, diem tham khao, QR/check-in, export diem, hay service-role runtime.

## Tom tat

Phase 7 them luong reviewer xem minh chung sinh vien da upload, cap nhat trang thai review, va ghi chu noi bo. Student chi thay trang thai review cua minh chung cua chinh minh. Khong co diem tham khao trong UI, API contract, hay active DB scope de sinh vien khong bi keo su chu y vao diem.

Reviewer scope dung role hien co:

- `admin`: review minh chung cua moi hoat dong.
- `organizer`: chi review minh chung cua hoat dong thuoc `organization_id` da duoc gan cho profile, thong qua `public.can_manage_activity(activity.organization_id)`.

Khong tao role moi, khong tao workflow to chuc phuc tap, khong dung service-role key trong runtime app.

## Tai lieu

- `SPEC.md`
- `DATA_CONTRACT.md`
- `UI_STATES.md`
- `TEST_PLAN.md`

## Quyet dinh da chot

- Review metadata khong duoc sua file minh chung goc (`storage_path`, `file_name`, `mime_type`, `size_bytes`, `created_at`, `user_id`, `activity_id`).
- `review_status` toi thieu: `pending`, `accepted`, `rejected`.
- Ghi chu review noi bo khong hien cho student.
- Student van co the xoa minh chung cua chinh minh; vi day khong phai ho so diem chinh thuc, xoa minh chung se xoa ca metadata review lien quan.
- Reviewer co quyen doc file minh chung qua signed URL ngan han neu va chi neu co quyen quan ly hoat dong lien quan.
- Khong co diem tham khao trong Phase 7. Review chi ho tro doi chieu minh chung, khong tinh diem chinh thuc, khong export, khong ghi nhan thay he thong diem ren luyen cua truong.

## Spec self-review

- Scope khop roadmap Phase 7 va khong mo QR/check-in, official attendance, crawler, payment, AI, mobile app, complex RBAC.
- Data contract additive: them cot review an toan va bang note noi bo; khong pha schema Phase 6.
- RLS giu student own-row; reviewer access qua `can_manage_activity`; storage chi mo read cho reviewer, khong mo write/delete file.
- Runtime tiep tuc dung Supabase user session + RLS; khong service-role key.
- UI copy bat buoc noi ro review chi ho tro doi chieu, khong phai diem danh hay xac nhan diem chinh thuc.
- Test plan co unit, e2e, smoke cho RLS/storage/review permissions.

Ket luan self-review: khong con open question san pham blocker cho implementation nho trong scope nay.

## Implementation summary

- Additive Supabase migration them review status, internal review notes, reviewer RLS, va reviewer read-only storage policy. Migration cleanup bo cot diem tham khao neu DB dev cu da tung chay ban Phase 7 truoc.
- Reviewer route `/admin/evidence` cho admin/organizer theo `can_manage_activity`.
- Student evidence panel hien review status cua chinh minh va khong hien internal note.
- Validation: typecheck, lint, unit, build, e2e pass; Phase 7 Supabase smoke pass sau migration.
