# Test Plan - Registration & Participation Evidence

Trạng thái: IMPLEMENTATION-COMPLETE at approved scope. Kế hoạch test này đã được dùng để validate Phase 6 bằng unit/e2e và Supabase smoke.

## Unit

- Repository insert registration lấy `user_id` từ server session, không từ client.
- Migration/schema dùng `registrations.user_id references public.profiles(id)` và `participation_evidence.user_id references public.profiles(id)`, không dùng `auth.users(id)`.
- Insert bị từ chối khi activity không `published`.
- Insert bị từ chối khi quá `registration_deadline`.
- Đăng ký idempotent: đăng ký lại không tạo trùng (unique `user_id + activity_id`).
- Cancel chỉ update row của chính user sang `cancelled`, ghi `cancelled_at`, không hard delete.
- Re-register sau `cancelled` được phép khi activity vẫn `published` và còn mở; row cũ chuyển về `registered`, reset `cancelled_at` và `attended_at`, không tạo row thứ hai.
- Mark attended chỉ đổi trạng thái row của chính user sang `attended`; là cờ cá nhân, không điểm danh chính thức.
- List registrations chỉ trả về rows của chính user.
- Evidence insert validate loại file (chỉ image/jpeg, image/png, image/webp, application/pdf).
- Evidence insert được phép cho activity `published` dù user chưa đăng ký activity đó.
- Evidence insert validate kích thước file chính xác: reject > 5MB/file.
- Evidence insert reject nếu vượt giới hạn 1 file/user/activity.
- Evidence insert reject nếu vượt quota tổng 100MB/user.
- Evidence insert reject video và các MIME ngoài `image/jpeg`, `image/png`, `image/webp`, `application/pdf`.
- Evidence delete chỉ xóa row + object của chính user.
- Signed URL trả về cho owner với expiry 300 giây; reject cho user khác.
- Runtime không dùng service-role key cho registration/evidence/storage actions.
- Migration text có: PK, FK tới `public.profiles(id)`, unique key, RLS bật, policy own-row student, constraint status, storage bucket config.

## RLS Smoke

- Anon không insert/select/update/delete `registrations`.
- Student đăng ký được activity published của chính mình.
- Student đăng ký lại được sau `cancelled` nếu activity vẫn published và còn mở, không tạo row trùng.
- Student không đăng ký hộ user khác.
- Student không đọc đăng ký của user khác.
- Student hủy được đăng ký của chính mình.
- Student hủy đăng ký không xóa row; row chuyển sang `status = 'cancelled'`.
- Student self-mark `attended` cho đăng ký của chính mình.
- Anon không insert/select/update/delete `participation_evidence`.
- Student insert/select/delete evidence chỉ cho row có `user_id = auth.uid()`.
- Student upload evidence cho activity published mà chưa có registration row.
- Student không đọc/xóa evidence của user khác.
- Storage bucket: student chỉ read/write/delete object trong path `evidence/{own_user_id}/...`.
- Storage bucket: student không access path `evidence/{other_user_id}/...`.
- Storage signed URL có thời hạn 300 giây.
- Smoke/runtime scan xác nhận không có service-role key path trong runtime app cho registration/evidence/storage.

## E2E

- Anon bấm "Đăng ký" trên detail sẽ đi tới login.
- Mock/demo student session đăng ký được hoạt động và thấy ở `/registrations`.
- Demo student hủy đăng ký, trạng thái cập nhật.
- Demo student đăng ký lại sau khi hủy nếu activity còn mở; không xuất hiện duplicate ở `/registrations`.
- Demo student đánh dấu "Đã tham gia", badge cập nhật.
- Demo student upload minh chứng cho activity published dù chưa đăng ký activity đó.
- Demo student upload minh chứng hợp lệ, thấy trong danh sách.
- Demo student xóa minh chứng, danh sách cập nhật.
- Upload file sai loại bị reject với thông báo rõ.
- Upload file quá lớn bị reject với thông báo rõ.
- Không tự động hóa Google login thật.

## Validation

Chạy theo từng chặng rollout:

- `git status --short --untracked-files=all`
- `pnpm typecheck`
- `pnpm lint`
- `pnpm test`
- `pnpm build`
- `pnpm test:e2e` (chặng UI)
- `pnpm supabase:smoke` (chặng DB; cần Docker/Supabase local, nếu thiếu phải báo rõ)
