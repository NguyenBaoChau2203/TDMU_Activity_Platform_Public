# Spec 008 - Fanpage Directory

## Goal

Cho sinh viên tra cứu nhanh fanpage chính thức của khoa, viện, câu lạc bộ, Đoàn và Liên chi hội trong hệ sinh viên TDMU.

Fanpage được quản lý tách riêng khỏi bộ lọc hoạt động. Một đơn vị trong bộ lọc có thể có nhiều fanpage chính thức, ví dụ fanpage của viện và fanpage của Đoàn/Liên chi hội của cùng một viện.

## Non-Goals

- Không crawler/scraping Facebook.
- Không gọi Facebook API.
- Không đồng bộ bài viết fanpage tự động.
- Không tạo organization portal self-service.
- Không lưu thông tin cá nhân sinh viên.
- Không thêm QR/check-in, điểm rèn luyện chính thức, export hoặc workflow duyệt mới.

## Users

- Public visitor / sinh viên: xem và lọc danh sách fanpage.
- Admin: thêm/sửa link fanpage, avatar fanpage và gắn fanpage vào đơn vị liên quan khi cần.

## User Stories

- Là sinh viên, tôi muốn tìm fanpage theo tên để mở nguồn thông báo gốc nhanh hơn.
- Là sinh viên, tôi muốn lọc theo loại đơn vị để xem nhóm khoa, viện, CLB, Đoàn hoặc Liên chi hội.
- Là admin, tôi muốn nhập link fanpage và avatar fanpage cho từng fanpage chính thức để dữ liệu public luôn lấy từ Supabase.

## Screens / Workflows

- Public `/fanpages`: danh sách fanpage, tìm kiếm theo tên, lọc theo loại đơn vị, mở link fanpage.
- Admin `/admin/fanpages`: thêm/sửa fanpage chính thức.
- Admin `/admin/organizations`: trang tương thích cũ, vẫn có thể mở luồng quản lý fanpage nếu người dùng đi từ điều hướng hiện tại.
- Admin `/admin/categories`: quản lý bộ lọc hoạt động, tách khỏi fanpage.

## Data Fields

- `official_fanpages.name`: tên fanpage.
- `official_fanpages.slug`: slug duy nhất.
- `official_fanpages.type`: loại đơn vị hiển thị trong bộ lọc.
- `official_fanpages.organization_id`: tùy chọn liên kết tới đơn vị trong bộ lọc.
- `official_fanpages.fanpage_url`: URL HTTP/HTTPS.
- `official_fanpages.avatar_url`: URL HTTP/HTTPS hoặc path bắt đầu bằng `/`.
- `official_fanpages.is_active`: điều khiển việc hiển thị public.

## States

- Loading: dùng render mặc định của Next/AppShell.
- Empty: chưa có fanpage phù hợp hoặc chưa có fanpage nào được nhập.
- Error: nếu Supabase đọc lỗi, app giữ boundary production/demo hiện có.
- Permission: chỉ admin hệ thống được sửa fanpage production theo RLS hiện tại.

## Acceptance Criteria

- [x] Public có route `/fanpages`.
- [x] Public chỉ hiển thị fanpage active từ bảng fanpage riêng.
- [x] Public tìm kiếm fanpage theo tên.
- [x] Public lọc fanpage theo loại đơn vị.
- [x] Mỗi item hiển thị tên, loại đơn vị, avatar hoặc fallback initials, và link mở fanpage.
- [x] Admin có thể thêm/sửa fanpage trong `/admin/fanpages`.
- [x] Admin có thể đi vào luồng fanpage từ `/admin/organizations` để tương thích điều hướng cũ.
- [x] Bộ lọc hoạt động tách riêng, không còn gộp quản lý fanpage vào taxonomy.
- [x] Supabase schema có bảng fanpage riêng với RLS phù hợp.
- [x] Không thêm crawler, scraping, Facebook API, QR/check-in hoặc điểm rèn luyện chính thức.

## Validation Checklist

- [ ] Lint.
- [ ] Type check.
- [ ] Unit tests.
- [ ] Build.
- [ ] Playwright/e2e cho route public và admin edit.

## Out Of Scope

- Tự động lấy avatar từ Facebook.
- Quản trị fanpage bởi từng tổ chức.
- Import bài viết tự động từ danh sách fanpage.
