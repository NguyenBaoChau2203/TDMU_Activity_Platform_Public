# Test Plan - Saved Activities

## Unit

- Repository tạo insert row từ user id server-authenticated.
- Repository list chỉ query `saved_activities.user_id` của user hiện tại.
- Save dùng composite key idempotent.
- Unsave delete theo `user_id + activity_id`.
- Migration text có PK kép, FK, RLS, grant tối thiểu, policy own-row, không service-role.

## RLS Smoke

- Anon không thể insert saved activity.
- Student save được published activity của chính mình.
- Student không save hộ user khác.
- Student không đọc saved activity của user khác.
- Student không xóa saved activity của user khác.
- Student xóa được saved activity của chính mình.

## E2E

- Public user click bookmark trên feed sẽ đi tới login.
- Mock student session local demo có thể lưu activity và xem `/saved`.
- Không tự động hóa Google login thật.

## Validation

Chạy:

- `git status --short --untracked-files=all`
- `pnpm typecheck`
- `pnpm lint`
- `pnpm test`
- `pnpm build`
- `pnpm test:e2e`
- `pnpm supabase:smoke`
