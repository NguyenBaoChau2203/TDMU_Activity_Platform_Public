# 003 - Assisted Import From Pasted Fanpage Content

Spec này mở Phase 3 local prototype cho assisted import sau Phase 2 admin manual posting.

Đọc theo thứ tự:

1. `SPEC.md`
2. `DATA_CONTRACT.md`
3. `UI_STATES.md`
4. `ACCEPTANCE_CRITERIA.md`
5. `TEST_PLAN.md`

Phạm vi hiện tại chỉ là admin paste nội dung bài fanpage/thông báo, parser rule-based đề xuất activity draft, admin bắt buộc review/chỉnh sửa trước khi lưu. Luồng này vẫn admin-only và localStorage-backed.

Không crawler, không scraping, không Facebook API, không AI parser, không auto-publish. Khi chuyển production, source imports phải nằm sau Supabase local smoke/RLS privacy review và admin-only Server Actions/repository write path.
