# Spec 005 - Saved Activities

## Goal

Cho phép sinh viên TDMU đã đăng nhập cá nhân hóa việc khám phá hoạt động bằng thao tác lưu/bỏ lưu hoạt động đã published.

## Users

- Public/anon: xem public feed và detail, không lưu hoạt động.
- Student: đăng nhập bằng tài khoản TDMU, lưu/bỏ lưu hoạt động của chính mình.
- Admin/organizer: có thể lưu/bỏ lưu hoạt động bằng chính user id của mình, ngoài quyền quản trị hiện có.

## Required Scope

- Tạo `public.saved_activities` trong Supabase/Postgres.
- Dùng RLS để user chỉ select/insert/delete row có `user_id = auth.uid()`.
- Không tin `user_id` từ client; server actions lấy user từ Supabase session.
- Hiển thị saved state trên activity card và detail page.
- Thêm route `/saved` cho "Hoạt động đã lưu".
- Header chỉ hiện "Đã lưu" khi có session.
- Production saved activities dùng Supabase. Local demo fallback chỉ được dùng cho session demo/localStorage hiện có và phải được gắn nhãn rõ.

## Non-Goals

- Không registration nội bộ.
- Không QR check-in.
- Không evidence.
- Không tính điểm rèn luyện.
- Không crawler/scraping.
- Không AI recommendation.
- Không notifications.
- Không mobile app.
- Không service-role runtime path.

## Acceptance Criteria

- Public visitor có thể xem activity nhưng click lưu sẽ được chuyển tới login hoặc nhận thông báo rõ.
- User đã đăng nhập có thể lưu một activity published.
- User đã đăng nhập có thể bỏ lưu activity của chính mình.
- User đã đăng nhập xem được `/saved`.
- User không đọc, tạo, hoặc xóa saved rows của user khác.
- Smoke test RLS cover own-row select/insert/delete và anon denial.
- Unit/e2e validation cover repository/action behavior và UI flow không dùng Google login thật.
