# Spec 002 - Admin Manual Posting + Auth Foundation

## Goal

Cho phép admin tạo, sửa, publish/unpublish hoạt động thủ công và đặt nền cho đăng nhập/đăng ký trước khi kết nối Supabase thật.

Định hướng sản phẩm: đây là nền tảng nội bộ cho sinh viên TDMU, không phải website sự kiện mở cho người ngoài.

## Users

- Public visitor: xem hoạt động `published`.
- Student: có thể đăng ký tài khoản demo bằng email trường dạng `@student.tdmu.edu.vn`.
- Admin dev: đăng nhập bằng tài khoản seed rõ ràng để quản lý hoạt động trong môi trường local.

Public visitor chỉ xem thông tin cơ bản. Các workflow tham gia, lưu hoạt động chính thức, đăng ký, check-in, minh chứng, và điểm rèn luyện sau này phải yêu cầu tài khoản TDMU.

## Required Scope

### Auth Foundation

- Có màn đăng nhập.
- Có màn đăng ký sinh viên.
- Public student registration chỉ chấp nhận email kết thúc bằng `@student.tdmu.edu.vn`.
- Email ngoài trường không được tạo tài khoản sinh viên.
- Validation email sinh viên phải có ở client-side và domain-level/server-side guard. Prototype hiện có client-side form check và shared domain guard; production phải enforce lại ở server/Supabase.
- Admin role không được tự đăng ký từ form public.
- Admin chỉ được seed dev hoặc assign thủ công ở backend thật sau này.

### Admin Manual Posting

- Admin dashboard tối giản.
- Danh sách hoạt động với status.
- Form tạo hoạt động.
- Form sửa hoạt động.
- Required fields: title, organization, category, start time, description, status.
- Activity statuses: `draft`, `pending`, `published`, `expired`.
- Source URL.
- Poster URL.
- Registration URL nếu có.
- Publish/unpublish activity.
- Chỉ activity `published` mới hiện ở public feed.

## Current Implementation Decision

Giai đoạn này đã bắt đầu runtime foundation an toàn cho Supabase nhưng chưa chuyển app sang production auth/database.

Đã có:

- `@supabase/supabase-js`.
- Browser/server anon helpers dùng `NEXT_PUBLIC_SUPABASE_URL` và `NEXT_PUBLIC_SUPABASE_ANON_KEY`.
- `.env.example` với tên biến rỗng, không có secret thật.
- Domain-level signup guard cho email `@student.tdmu.edu.vn`.
- Public activity projection view để public client đọc dữ liệu đã publish mà không lộ audit UUID.

Chưa có:

- Supabase cloud project.
- `.env`.
- Service role helper trong runtime app.
- UI auth/database wiring thật.

Checkpoint Supabase foundation đã được chuẩn bị bằng SQL/docs:

- `supabase/migrations/202606060001_phase2_foundation.sql`
- `supabase/migrations/202606060002_public_activity_projection.sql`
- `docs/architecture/SUPABASE_PHASE2_FOUNDATION.md`

App vẫn chưa kết nối Supabase thật; localStorage vẫn là fallback/demo prototype cho Phase 2 cho tới khi có project, env vars, server-side guards, và RLS review chạy thực tế.

Prototype dùng:

- Seed data TypeScript hiện có.
- `localStorage` cho session demo, student users demo, và activity do admin tạo/sửa.
- Dev admin rõ ràng: `admin.dev@tdmu.local`.

Giới hạn:

- Auth localStorage không an toàn cho production.
- Password demo không dùng cho dữ liệu thật.
- Activity mới chỉ tồn tại trong trình duyệt hiện tại.
- Local app chưa có database audit log, storage policy hoặc poster upload thật.
- RLS foundation đã có trong migration nhưng chưa chạy trên Supabase project thật.

## Supabase Integration Proposal

Khi người dùng duyệt, Phase 2 production nên chuyển sang:

- `@supabase/supabase-js` cho client/server integration.
- Supabase Auth với email/password hoặc magic link.
- `profiles` table chứa `role`.
- Admin role được assign thủ công qua SQL/admin panel, không qua public signup.
- Student signup domain phải được enforce trong server action/API hoặc Supabase trigger/policy, không chỉ ở UI.
- Server action/API tương lai phải gọi `assertStudentSignupAllowed` hoặc guard tương đương trước khi tạo student signup.
- PostgreSQL tables cho profiles, faculties, organizations, activity_categories, activities, activity_tags, activity_tag_map, source_imports.
- RLS:
  - Public đọc activity qua `public_activities`, không đọc trực tiếp toàn bộ `activities`.
  - Student chỉ đọc public và profile của chính mình.
  - Student profile chỉ tạo tự động cho email `@student.tdmu.edu.vn`.
  - Email ngoài trường không tạo student profile.
  - Admin role assign thủ công bằng SQL/service-role workflow, không qua public form.
  - Workflow lưu hoạt động, đăng ký tham gia, check-in, minh chứng, và điểm rèn luyện yêu cầu authenticated TDMU user.
  - Admin đọc/ghi activities.
- Storage poster upload chỉ sau khi có bucket policy rõ ràng.

Không tạo project, không tạo secrets, không commit `.env`.

## Demo Mode Gating Decision (2026-06-07)

Hardening trước production, không thêm feature. Chốt ranh giới giữa demo/localStorage và production:

- Production source of truth là Supabase (auth + activities + saved activities, có RLS).
- Demo mode / localStorage fallback (dev-admin login, demo student session, local activity CRUD, seed-as-feed, local saved list) **chỉ được phép khi `NODE_ENV !== "production"`**, hoặc khi có cờ opt-in tường minh `NEXT_PUBLIC_ENABLE_DEMO_MODE="true"`.
- Cờ `NEXT_PUBLIC_ENABLE_DEMO_MODE` chỉ dùng cho e2e/preview local (chạy `next start` nên `NODE_ENV=production` nhưng vẫn cần prototype). **Deploy production thật KHÔNG được set cờ này.**
- Trong production thật (demo tắt):
  - Thiếu/khai sai Supabase env phải hiển thị trạng thái lỗi rõ ràng, **không** rơi về seed/localStorage/admin demo.
  - Không render form đăng nhập admin demo ở `/login`.
  - Session `role=admin` từ localStorage **không** được bypass admin guard.
  - Không merge seed/local activities thành dữ liệu hiển thị như thật.
  - Session demo cũ trong localStorage **không** được ưu tiên đè session Supabase.

Helper trung tâm: `src/lib/demo-mode.ts` (`isDemoModeAllowed`). Mọi đường demo production-risk phải đi qua helper này.

## Non-Goals

- Không crawler/scraping.
- Không QR check-in.
- Không evidence storage.
- Không payment.
- Không AI recommendation.
- Không mobile app.
- Không complex RBAC.
- Không điểm rèn luyện/chấm điểm chính thức.
