# Spec 003 - Assisted Import From Pasted Fanpage Content

## Goal

Giảm công nhập liệu thủ công cho admin bằng một luồng import có hỗ trợ:

- Admin paste nội dung bài fanpage/thông báo và nhập source URL.
- Hệ thống dùng parser rule-based, deterministic, chạy local để đề xuất activity draft.
- Admin phải review và có thể chỉnh sửa tất cả field trước khi lưu.
- Activity được lưu mặc định ở `draft` hoặc `pending`, không bao giờ `published` tự động.

Đây vẫn là local prototype. Raw pasted content là dữ liệu riêng tư của luồng import, không được xuất hiện ở public feed/detail.

## Users

- Admin dev: dùng luồng assisted import trong môi trường local prototype.
- Public visitor/student: chỉ thấy activity sau khi admin publish rõ ràng từ dashboard.

## Required Scope

### Admin-Only Assisted Import Page

- Có route admin-only cho assisted import, ví dụ `/admin/imports/new` hoặc `/admin/import`.
- Chỉ admin đã đăng nhập mới vào được.
- Form có textarea paste raw post text và input source URL.
- Nút phân tích chạy parser local, không gọi network.
- UI hiển thị raw preview, parser warnings, confidence/review state nếu đơn giản.
- UI hiển thị suggested fields trong form editable.

### Rule-Based Parser

Parser phải đề xuất được khi có pattern rõ:

- `title`
- `summary` hoặc `description`
- `startTime`
- `endTime` nếu có
- `registrationDeadline` nếu có
- `location`
- `mode`: `online`, `offline`, hoặc `hybrid`
- `registrationUrl`
- `sourceUrl` từ input của admin
- `categoryId` hint
- `facultyId` hoặc organization hint nếu pattern đơn giản
- `tagIds` nếu pattern đơn giản

Parser không được tự bịa field quan trọng. Thiếu title/date/location phải trả warning rõ ràng.

### Save Flow

- Admin có thể chỉnh mọi suggested field trước khi lưu.
- Lưu activity ở `draft` hoặc `pending`, không phải `published`.
- Nếu đơn giản, lưu source import record local và link activity với source import.
- Draft/pending không xuất hiện public feed/detail.
- Activity chỉ xuất hiện public sau khi admin publish rõ ràng từ dashboard.

### Private Source Import Boundary

- Raw pasted content chỉ lưu trong local prototype/private source import state.
- Raw content không public.
- Source URL có thể được copy vào activity public sau khi admin review.
- Nếu parser thấy nhắc đến điểm rèn luyện/tập huấn, không tạo UI điểm chính thức. Chỉ giữ private review note hoặc bỏ qua trong Phase 3.

## Parser Rules

Required deterministic patterns:

- Vietnamese date:
  - `dd/mm/yyyy`
  - `dd-mm-yyyy`
  - `ngày 05/06/2026`
- Time:
  - `08:00`
  - `8h00`
  - `7h30`
  - ranges like `08:00 - 11:30`
- Deadline keywords:
  - `hạn đăng ký`
  - `deadline`
  - `đăng ký trước`
  - `đến hết ngày`
- Location keywords:
  - `địa điểm`
  - `tại`
  - `hội trường`
  - `phòng`
  - `sân`
- Registration link:
  - Google Forms
  - `forms.gle`
  - any `http`/`https` URL near `đăng ký`
- Mode:
  - `Google Meet`, `Zoom`, `online`, hoặc link meeting -> `online`
  - mặc định `offline` nếu không có dấu hiệu online
  - nếu có cả dấu hiệu online và offline/location vật lý -> `hybrid`
- Category hint:
  - Từ khóa tình nguyện -> `cat-volunteer`
  - Mặc định/review-needed -> `cat-community`

## Non-Goals

- Không Facebook crawler.
- Không scraping.
- Không Facebook API.
- Không network fetching.
- Không auto-publish.
- Không AI/LLM parser.
- Không QR check-in.
- Không evidence storage.
- Không payment.
- Không mobile app.
- Không official training-point calculation.
- Không complex RBAC.

## Implementation Direction

- Tạo parser nhỏ, maintainable, có unit test.
- Tận dụng localStorage/admin provider hiện có thay vì thêm backend.
- Không thêm dependency mới nếu regex/date parsing đơn giản đủ dùng.
- UI admin nên thực dụng, rõ warning, dễ chỉnh form, mobile-first.

## Production Boundary

Trước khi dùng thật:

- Chuyển source imports sang Supabase table riêng với RLS admin-only.
- Review raw pasted content như dữ liệu có thể chứa thông tin cá nhân.
- Chạy Supabase local smoke test cho source import privacy.
- Security review auth/admin boundary trước khi nối production.
