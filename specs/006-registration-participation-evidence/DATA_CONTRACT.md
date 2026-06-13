# Data Contract - Registration & Participation Evidence

Trạng thái: IMPLEMENTATION-COMPLETE at approved scope. Đây là hợp đồng dữ liệu Phase 6 đã được implement bằng migration, RLS, storage policy, repository/server actions, UI, tests, và smoke checks.

## registrations

```sql
-- Approved contract; migration sẽ được tạo ở chặng DB schema + RLS + smoke.
create table public.registrations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  activity_id uuid not null references public.activities(id) on delete cascade,
  status text not null default 'registered'
    check (status in ('registered', 'cancelled', 'attended')),
  registered_at timestamptz not null default now(),
  cancelled_at timestamptz,
  attended_at timestamptz,
  unique (user_id, activity_id)
);
```

Quy tắc:

- `user_id` luôn từ session server, không nhận từ client; FK tới `public.profiles(id)`, khớp pattern `saved_activities`, không FK trực tiếp tới `auth.users(id)`.
- Insert chỉ hợp lệ khi activity `published` và còn mở đăng ký (enforce ở server action + ràng buộc DB).
- Hủy đăng ký là update row sang `status = 'cancelled'`, ghi `cancelled_at`, không hard delete row.
- Student không được hard delete registration row; lịch sử tối thiểu được giữ qua status/timestamps.
- Đăng ký lại sau `cancelled` được phép nếu activity vẫn `published` và còn mở đăng ký; dùng row cũ, chuyển `status = 'registered'`, reset `cancelled_at` và `attended_at`.
- `attended_at` chỉ do server action `markAttended` của chính user ghi; là cờ tự đánh dấu cá nhân, KHÔNG phải điểm danh chính thức.
- `status = 'attended'` không có giá trị xác nhận với trường.

## participation_evidence

```sql
-- Approved contract; migration sẽ được tạo ở chặng DB schema + RLS + smoke.
create table public.participation_evidence (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  activity_id uuid not null references public.activities(id) on delete cascade,
  storage_path text not null,
  file_name text not null,
  mime_type text not null
    check (mime_type in ('image/jpeg', 'image/png', 'image/webp', 'application/pdf')),
  size_bytes integer not null check (size_bytes > 0),
  created_at timestamptz not null default now()
);
```

Quy tắc:

- KHÔNG lưu nội dung file trong DB. Chỉ lưu metadata. File ở Supabase Storage / private bucket `participation-evidence`.
- `user_id` FK tới `public.profiles(id)`, không FK trực tiếp tới `auth.users(id)`.
- Evidence upload chỉ yêu cầu activity `published`; không bắt buộc sinh viên đã đăng ký trước.
- `storage_path` phải theo format `evidence/{user_id}/{activity_id}/{uuid}-{safe_filename}` để storage RLS chặn truy cập chéo.
- Sinh viên chỉ thấy/sửa/xóa minh chứng của chính mình (RLS own-row).
- Admin KHÔNG cần policy đọc minh chứng trong Phase 6.
- Giới hạn enforce ở server action và smoke/unit test: 5MB/file, tối đa 1 file/user/activity, 100MB/user.
- MIME cho phép: `image/jpeg`, `image/png`, `image/webp`, `application/pdf`. Không video.
- Delete evidence chỉ owner được thực hiện và phải xóa cả object trong private bucket lẫn metadata row.

## Storage bucket

- Bucket: `participation-evidence` (private).
- Public access: tắt.
- Signed URL: 300 giây khi sinh viên xem lại minh chứng của mình.
- Path: `evidence/{user_id}/{activity_id}/{uuid}-{safe_filename}`.
- Storage RLS: chỉ owner (user_id trong path) được read/write/delete object của mình.
- KHÔNG service-role key trong runtime; mọi thao tác đi qua authenticated anon client + RLS hoặc qua server action chạy với context của user.

## TypeScript types dự kiến

```ts
type RegistrationStatus = "registered" | "cancelled" | "attended";

type Registration = {
  id: string;
  userId: string;
  activityId: string;
  status: RegistrationStatus;
  registeredAt: string;
  cancelledAt?: string;
  attendedAt?: string;
};

type ParticipationEvidence = {
  id: string;
  userId: string;
  activityId: string;
  storagePath: string;
  fileName: string;
  mimeType: "image/jpeg" | "image/png" | "image/webp" | "application/pdf";
  sizeBytes: number;
  createdAt: string;
};
```

## Tùy chọn future (KHÔNG làm Phase 6)

- `capacity` trên activity để giới hạn số đăng ký.
- Bảng mã check-in / QR cho future QR/check-in.
- Bảng review minh chứng cho admin nếu sau này cần duyệt.
- Export danh sách đăng ký / minh chứng.
- Source discovery / candidate activities draft cho admin review (KHÔNG Facebook).
