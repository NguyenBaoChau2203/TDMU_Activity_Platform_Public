# Spec 006 - Registration & Participation Evidence

Tên tiếng Việt: Đăng ký hoạt động và lưu minh chứng tham gia.

Phase 6 cho phép sinh viên TDMU đã đăng nhập đăng ký tham gia hoạt động đã published và còn mở đăng ký, xem danh sách hoạt động đã đăng ký, tự đánh dấu hoạt động đã tham gia ở mức cá nhân, và upload minh chứng cá nhân cho hoạt động để tự lưu và đối chiếu nếu trường tính sót.

Minh chứng chỉ để sinh viên tự lưu và đối chiếu. KHÔNG phải xác nhận chính thức, không phải điểm danh chính thức, và admin chưa duyệt minh chứng trong Phase 6.

Trạng thái: IMPLEMENTATION-COMPLETE at approved scope (2026-06-08 final audit). Tất cả 4 chặng rollout (DB/RLS/storage, registration UI, evidence UI, tests/e2e/smoke) đã implement và passing. Không mở rộng sang admin evidence review, official attendance, training-point workflow, hay QR/check-in.

QR/check-in đã được chuyển sang future feature, không nằm trong Phase 6 (xem `SPEC.md` mục Future / Optional Later).

Implement Phase 6 theo từng chặng nhỏ. Không mở rộng sang admin evidence review, official attendance, training-point workflow, hay QR/check-in trong Phase 6.

Tài liệu chính:

- `SPEC.md`
- `DATA_CONTRACT.md`
- `UI_STATES.md`
- `TEST_PLAN.md`
