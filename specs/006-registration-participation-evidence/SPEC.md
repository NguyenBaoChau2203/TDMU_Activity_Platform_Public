# Spec 006 - Registration & Participation Evidence

Tên tiếng Việt: Đăng ký hoạt động và lưu minh chứng tham gia.

Trạng thái: IMPLEMENTATION-COMPLETE at approved scope (2026-06-08 final audit). DB schema/RLS/storage, registration UI, evidence UI, unit/e2e tests, and Supabase smoke are implemented at the approved Phase 6 scope.

## Approved Decisions

- Phase 6 được duyệt ở scope hiện tại theo rollout nhỏ. Chặng đầu tiên chỉ làm additive migration cho DB schema, RLS, storage policy, và smoke cases; chưa làm UI/server actions ngoài phạm vi chặng đó.
- QR/check-in là future feature, KHÔNG nằm trong Phase 6.
- `attended` giữ là status/cột trên `registrations`; không tách bảng attendance riêng trong Phase 6.
- `registrations.user_id` và `participation_evidence.user_id` FK tới `public.profiles(id)`, khớp pattern `saved_activities`, không FK trực tiếp tới `auth.users(id)`.
- Hủy đăng ký là update row sang `status = 'cancelled'` và ghi `cancelled_at`; student không hard delete row registration.
- Cho đăng ký lại sau khi đã hủy nếu activity vẫn `published` và còn mở đăng ký; dùng row cũ, chuyển lại `status = 'registered'`, reset `cancelled_at` và `attended_at`.
- Evidence upload được phép cho activity `published`; không bắt buộc student đã đăng ký trước.
- Giới hạn evidence: 5MB/file, tối đa 1 file/user/activity, 100MB/user; MIME cho phép `image/jpeg`, `image/png`, `image/webp`, `application/pdf`; không video.
- Storage dùng private bucket `participation-evidence`; path `evidence/{user_id}/{activity_id}/{uuid}-{safe_filename}`; signed URL thời hạn 300 giây; không public URL vĩnh viễn.
- Không dùng service-role key trong runtime app; mọi access đi qua user session, RLS, và storage policy.

## Goal

Cho phép sinh viên TDMU đã đăng nhập:

- Đăng ký tham gia một hoạt động đã published và còn mở đăng ký.
- Xem danh sách hoạt động mình đã đăng ký kèm trạng thái.
- Tự đánh dấu (ở mức cá nhân) hoạt động mình đã tham gia.
- Upload minh chứng cá nhân cho hoạt động để tự lưu và đối chiếu nếu trường tính sót.

Định hướng sản phẩm: đây là nền tảng nội bộ cho sinh viên TDMU. App là nơi trường/admin đăng hoạt động/sự kiện để sinh viên xem, lọc, lưu, và đăng ký tham gia. Admin vẫn đăng hoạt động thủ công như Phase 2.

Phase 6 KHÔNG phải hệ thống điểm rèn luyện chính thức, KHÔNG thay thế quy trình điểm danh chính thức của trường. Minh chứng chỉ để sinh viên tự lưu và đối chiếu cá nhân, KHÔNG phải xác nhận chính thức và KHÔNG được admin duyệt trong Phase 6.

QR/check-in KHÔNG nằm trong Phase 6. Đây là future feature, chỉ làm sau khi có người vận hành thật từ khoa/viện/đoàn/CLB (xem mục Future / Optional Later).

## Users

- Public/anon: chỉ xem public feed và detail. Không đăng ký, không lưu minh chứng.
- Student (`@student.tdmu.edu.vn`): đăng ký/hủy đăng ký hoạt động của chính mình, xem trạng thái đăng ký, tự đánh dấu đã tham gia, upload/xem/xóa minh chứng của chính mình.
- Admin: vẫn đăng hoạt động thủ công. Trong Phase 6 admin KHÔNG cần xem hay duyệt minh chứng sinh viên.

## User Stories

- Là sinh viên đã đăng nhập, tôi muốn đăng ký một hoạt động đang mở đăng ký, để ghi nhận ý định tham gia.
- Là sinh viên, tôi muốn hủy đăng ký trước hạn, khi không tham gia được.
- Là sinh viên, tôi muốn xem danh sách hoạt động mình đã đăng ký và trạng thái từng cái, để theo dõi lịch tham gia.
- Là sinh viên, tôi muốn tự đánh dấu một hoạt động là "đã tham gia" ở mức cá nhân, để tự quản lý lịch sử tham gia của mình.
- Là sinh viên, tôi muốn upload minh chứng cá nhân (ảnh hoặc PDF nhỏ) cho một hoạt động, để tự lưu và đối chiếu nếu trường tính sót.
- Là sinh viên, tôi muốn xem lại và xóa minh chứng của chính mình, để tự quản lý dữ liệu cá nhân.

## In-Scope

### Registration (đăng ký)

- Sinh viên đã đăng nhập đăng ký một hoạt động khi và chỉ khi:
  - Hoạt động `status = 'published'`.
  - Còn mở đăng ký: chưa quá `registration_deadline` (nếu hoạt động có đặt deadline).
- Mỗi sinh viên chỉ có tối đa một bản ghi đăng ký cho một hoạt động (unique theo `user_id + activity_id`), kể cả sau khi đã hủy.
- Sinh viên hủy đăng ký của chính mình bằng cách update row sang `status = 'cancelled'`; không hard delete registration row.
- Sinh viên được đăng ký lại sau khi đã hủy nếu activity vẫn `published` và còn mở đăng ký; row cũ chuyển lại `status = 'registered'`, reset `cancelled_at` và `attended_at`.
- `user_id` luôn lấy từ Supabase session ở server, không tin client.
- Trạng thái đăng ký tối thiểu: `registered`, `cancelled`, `attended`.
  - `attended` là cờ tự đánh dấu cá nhân của sinh viên, KHÔNG phải điểm danh chính thức và KHÔNG có giá trị xác nhận với trường.

### Registration status view (sinh viên)

- Route mới hiển thị danh sách hoạt động đã đăng ký của sinh viên hiện tại kèm trạng thái.
- Trên activity detail page hiển thị trạng thái đăng ký hiện tại và nút đăng ký/hủy.

### Self-mark attended (đánh dấu đã tham gia ở mức cá nhân)

- Sinh viên có thể tự chuyển một đăng ký của mình sang `attended` để ghi nhận cá nhân là đã tham gia.
- Đây chỉ là ghi chú cá nhân; không sinh ra xác nhận chính thức, không khóa, không cần admin duyệt.

### Participation evidence (minh chứng tham gia)

- Sinh viên upload minh chứng cá nhân cho một hoạt động (ảnh hoặc PDF nhỏ).
- Chỉ yêu cầu activity `status = 'published'`; không bắt buộc sinh viên đã đăng ký activity trước đó.
- File minh chứng KHÔNG lưu trong database; chỉ lưu ở object storage / private bucket.
- Database chỉ lưu metadata: `user_id`, `activity_id`, `storage_path`, `file_name`, `mime_type`, `size_bytes`, `created_at`.
- Sinh viên xem lại và xóa minh chứng của chính mình.
- Khi xem, dùng signed URL 300 giây; không có public URL vĩnh viễn.
- Giới hạn: 5MB/file, tối đa 1 file/user/activity, 100MB/user; MIME cho phép `image/jpeg`, `image/png`, `image/webp`, `application/pdf`; không video.
- Minh chứng chỉ để sinh viên tự lưu và đối chiếu nếu trường tính sót. KHÔNG phải xác nhận chính thức. Admin KHÔNG duyệt minh chứng trong Phase 6.

### Admin (không đổi trong Phase 6)

- Admin vẫn đăng/sửa hoạt động thủ công như Phase 2.
- Admin KHÔNG cần xem danh sách đăng ký hay minh chứng trong Phase 6.

## Out-of-Scope (chặn scope creep)

Không làm trong Phase 6, kể cả khi tiện tay:

- Không QR / check-in. Đây là future feature, chỉ làm khi có người vận hành thật từ khoa/viện/đoàn/CLB.
- Không điểm danh chính thức. `attended` chỉ là cờ tự đánh dấu cá nhân.
- Không duyệt minh chứng bởi admin / không evidence review workflow.
- Không tính điểm rèn luyện chính thức hoặc hiển thị điểm dự kiến.
- Không export CSV/Excel danh sách đăng ký hay minh chứng.
- Không notification / email / nhắc hạn.
- Không payment / thu phí.
- Không AI recommendation.
- Không mobile app riêng. Chỉ web responsive hiện có.
- Không complex RBAC. Chỉ tái dùng `student` / `admin` đã có.
- Không Facebook crawler / scraping.
- Không quản lý danh sách tham gia bởi thầy cô / khoa / viện / đoàn / CLB.
- Không seat allocation / giới hạn số lượng / waitlist. (Có thể ghi `capacity` ở data model là tùy chọn future, nhưng KHÔNG enforce trong Phase 6.)
- Không service-role key trong runtime app.
- Không lưu file ảnh/PDF trong database; chỉ lưu metadata, file ở storage.
- Không video minh chứng.

## Future / Optional Later (KHÔNG implement trong Phase 6)

Các hướng dưới đây chỉ ghi nhận định hướng, không phải cam kết và không code trong chặng này:

### QR / Check-in (future)

- Chỉ làm khi có người vận hành thật từ khoa/viện/đoàn/CLB.
- Khi đó mới thêm điểm danh chính thức, mã/QR check-in, và quản lý danh sách tham gia phía tổ chức.
- Phase 6 cố tình KHÔNG tạo bảng mã check-in để tránh nợ kỹ thuật cho tính năng chưa có chủ vận hành.

### Source discovery / crawl hỗ trợ tìm nguồn (future / prototype)

- Chỉ là hướng future/prototype, KHÔNG implement trong Phase 6.
- KHÔNG crawl Facebook, KHÔNG scraping Facebook.
- Nếu sau này làm, chỉ hỗ trợ nguồn public được phép như website trường/khoa, tạo draft cho admin review, không auto publish.
- Admin vẫn là người quyết định đăng thủ công.

## Data Model dự kiến

Hai bảng Supabase mới (chi tiết cột ở `DATA_CONTRACT.md`):

- `public.registrations`: một dòng cho mỗi (sinh viên, hoạt động). Giữ `user_id`, `activity_id`, `status`, `registered_at`, `cancelled_at`, `attended_at`. Unique `(user_id, activity_id)`. `user_id` FK tới `public.profiles(id)`.
- `public.participation_evidence`: metadata minh chứng cá nhân. Giữ `user_id`, `activity_id`, `storage_path`, `file_name`, `mime_type`, `size_bytes`, `created_at`. `user_id` FK tới `public.profiles(id)`. KHÔNG lưu nội dung file trong DB.

KHÔNG tạo bảng mã check-in trong Phase 6 (để dành cho future QR/check-in).

## Storage Policy (minh chứng)

- Private bucket Supabase Storage `participation-evidence`; không public.
- Khi xem dùng signed URL 300 giây, không có public URL vĩnh viễn.
- Giới hạn loại file: chỉ ảnh (`image/jpeg`, `image/png`, `image/webp`) và PDF nhỏ (`application/pdf`). Không video.
- Giới hạn mỗi file: 5MB.
- Giới hạn số minh chứng mỗi activity: 1 file cho mỗi `(user, activity)`.
- Quota tổng mỗi user: 100MB/user trong giai đoạn đầu.
- Nếu implement sau này: resize/compress ảnh phía client trước khi upload.
- `storage_path` luôn gắn với `user_id`: `evidence/{user_id}/{activity_id}/{uuid}-{safe_filename}` để RLS storage chặn truy cập chéo.

## RLS / Security Expectations

Nguyên tắc chung: tái dùng pattern Phase 2/Phase 5. Không service-role key trong runtime. Không tin client.

`public.registrations`:

- Anon: không select/insert/update/delete.
- Student: select/insert/update chỉ cho row có `user_id = auth.uid()`. Không hard delete registration row. Update giới hạn ở chuyển `registered` -> `cancelled`, `registered` -> `attended`, hoặc `cancelled` -> `registered` khi đăng ký lại hợp lệ cho row của chính mình.
- Insert phải kiểm tra activity `status = 'published'` và còn mở đăng ký; logic đặt ở server action + ràng buộc DB.
- Admin: không cần truy cập trong Phase 6 (có thể để policy admin tối thiểu/none; KHÔNG mở rộng vì Phase 6 không có admin list).

`public.participation_evidence`:

- Anon: không quyền nào.
- Student: select/insert/delete/update chỉ cho row có `user_id = auth.uid()`. Delete evidence phải xóa cả object trong private bucket và metadata row, chỉ bởi owner.
- Admin: KHÔNG cần xem minh chứng trong Phase 6 (Phase 6 không duyệt minh chứng). Không tạo policy cho admin đọc toàn bộ.
- Storage bucket: policy chỉ cho owner (`user_id` trong path) đọc/ghi/xóa object của mình.

Server action layer:

- `registerForActivity(activityId)`: lấy `user_id` từ session, kiểm tra activity published và còn hạn, insert registration `registered` hoặc đăng ký lại từ row `cancelled` bằng cách reset `cancelled_at` và `attended_at`.
- `cancelRegistration(activityId)`: chuyển registration của chính user sang `cancelled`, ghi `cancelled_at`, không hard delete row.
- `markAttended(activityId)`: chuyển registration của chính user sang `attended` (ghi chú cá nhân).
- `listMyRegistrations()`: liệt kê đăng ký của chính user.
- `addEvidence(activityId, file)`: chỉ cho activity `published`, không bắt buộc đã đăng ký; validate MIME, 5MB/file, 1 file/user/activity, 100MB/user; upload lên private bucket `participation-evidence` theo path `evidence/{user_id}/{activity_id}/{uuid}-{safe_filename}`, ghi metadata.
- `listMyEvidence(activityId)` / `getEvidenceSignedUrl(evidenceId)`: chỉ cho owner; signed URL 300 giây.
- `deleteEvidence(evidenceId)`: xóa object + metadata của chính user.

Bảo mật khác:

- Không gửi `user_id` từ client cho bất kỳ action nào.
- Không log signed URL hay storage path nhạy cảm ra console/analytics.
- Không tạo public endpoint enumerate minh chứng.
- Coi minh chứng là dữ liệu cá nhân riêng tư; chỉ owner truy cập.

## UI Screens cần có

- Activity detail page (cập nhật): thêm khối trạng thái đăng ký + nút "Đăng ký" / "Hủy đăng ký", hiển thị hạn đăng ký, trạng thái mở/đóng; nút "Đánh dấu đã tham gia" cho hoạt động mình đã đăng ký.
- Route "Hoạt động đã đăng ký" của sinh viên (ví dụ `/registrations`): danh sách hoạt động đã đăng ký kèm trạng thái và link tới detail.
- Khu vực minh chứng của sinh viên (ví dụ trong detail hoặc `/registrations`): upload minh chứng, danh sách minh chứng của chính mình, nút xem (signed URL) và xóa.
- Header: chỉ hiện link "Đã đăng ký" khi có session sinh viên.

Mobile-first, tái dùng design system hiện có. Không thêm trang landing hoa mỹ.

## States / Errors

- Loading: khi tải danh sách đăng ký, trạng thái đăng ký, danh sách minh chứng.
- Empty: sinh viên chưa đăng ký hoạt động nào; hoạt động chưa có minh chứng nào của mình.
- Permission: anon bấm đăng ký / upload minh chứng được chuyển tới login hoặc nhận thông báo rõ.
- Error đăng ký: hoạt động không published, đã quá hạn đăng ký, hoạt động không tồn tại, đã đăng ký rồi.
- Error minh chứng: file sai loại (không phải ảnh/PDF), file quá lớn, vượt số lượng cho phép, vượt quota user.
- Network/Supabase down: hiển thị lỗi rõ ràng, không rơi về localStorage trong production (tuân theo demo-mode guard hiện có).

## Acceptance Criteria

- [x] Sinh viên đã đăng nhập đăng ký được hoạt động published còn mở đăng ký.
- [x] Sinh viên không đăng ký được hoạt động chưa published hoặc đã quá hạn.
- [x] Sinh viên hủy được đăng ký của chính mình bằng update row sang `cancelled`, không hard delete.
- [x] Sinh viên đăng ký lại được sau `cancelled` nếu activity vẫn published và còn mở; row cũ được reset `cancelled_at`/`attended_at`, không tạo duplicate.
- [x] Sinh viên xem được danh sách hoạt động đã đăng ký của mình và trạng thái.
- [x] Sinh viên tự đánh dấu được một đăng ký là `attended` ở mức cá nhân.
- [x] Sinh viên upload được minh chứng ảnh/PDF nhỏ cho activity published, kể cả khi chưa đăng ký activity đó.
- [x] Minh chứng lưu ở private bucket `participation-evidence`; DB chỉ giữ metadata; xem qua signed URL 300 giây.
- [x] Sinh viên xem và xóa được minh chứng của chính mình.
- [x] File sai loại / quá lớn / vượt số lượng / vượt quota bị từ chối với thông báo rõ.
- [x] Sinh viên không đọc/sửa/xóa được đăng ký hoặc minh chứng của sinh viên khác.
- [x] Anon bị chặn khỏi đăng ký và minh chứng.
- [x] Không có service-role key trong runtime; RLS smoke pass.
- [x] Không có QR/check-in, không điểm danh chính thức, không duyệt minh chứng trong build Phase 6.

## Non-Goals

Xem mục Out-of-Scope ở trên. Phase 6 không bao gồm QR/check-in, điểm danh chính thức, duyệt minh chứng, điểm rèn luyện, export, notification, payment, AI recommendation, mobile app, complex RBAC, crawler, hay quản lý danh sách tham gia phía tổ chức.

## Rollout Plan (chia chặng nhỏ khi implement)

Mỗi chặng là một task riêng, có validation riêng, không gộp:

1. DB schema + RLS + smoke: migration cho `registrations` và `participation_evidence`, policy own-row, constraint status, storage bucket policy; viết `pnpm supabase:smoke` cases. Chưa có UI.
2. Student registration UI + server actions: đăng ký/hủy/đánh dấu đã tham gia trên detail page + route `/registrations`.
3. Evidence upload UI + server actions: upload/list/view(signed URL)/delete minh chứng của chính mình, validate loại/kích thước/số lượng/quota.
4. Tests/e2e: unit cho repository/action, Playwright cho luồng (dùng demo/mock session, không Google login thật).

Mỗi chặng chạy: `pnpm typecheck`, `pnpm lint`, `pnpm test`, `pnpm build`, và với chặng DB thêm `pnpm supabase:smoke`, với chặng UI thêm `pnpm test:e2e`.

## Migration / Production Risk

- Migration mới phải additive (chỉ thêm bảng/policy), không phá schema Phase 2/Phase 5.
- RLS phải review kỹ: rủi ro lớn nhất là rò rỉ đăng ký hoặc minh chứng giữa sinh viên.
- Storage path phải gắn `user_id` để chặn truy cập chéo; signed URL phải ngắn hạn.
- Idempotency của đăng ký dựa trên ràng buộc DB (unique key), không chỉ ở app.
- Tuân thủ production env guard hiện có: production dùng Supabase, không fallback localStorage.
- Không tạo Supabase cloud project, không tạo secret, không commit `.env` trong quá trình implement.
- `pnpm supabase:smoke` cần Docker/Supabase local; nếu môi trường không có, báo rõ lý do thay vì bỏ qua âm thầm.

## Resolved Decisions

1. `attended` giữ trên `registrations` dưới dạng status/cột (`status = 'attended'`, `attended_at`), không tách bảng riêng trong Phase 6.
2. Evidence upload được phép cho activity `published`, không bắt buộc sinh viên đã đăng ký trước.
3. Giới hạn cụ thể: 5MB/file, tối đa 1 file/user/activity, 100MB/user; MIME chỉ gồm `image/jpeg`, `image/png`, `image/webp`, `application/pdf`; không video.
4. Chặng đầu chỉ enforce giới hạn size/MIME/quota; resize/compress ảnh phía client là tối ưu future, không phải điều kiện chặn implement.
5. Bucket name: `participation-evidence` private. Path: `evidence/{user_id}/{activity_id}/{uuid}-{safe_filename}`. Signed URL: 300 giây.
6. `user_id` ở `registrations` và `participation_evidence` FK tới `public.profiles(id)`, không FK trực tiếp tới `auth.users(id)`.
7. Hủy đăng ký là update row sang `cancelled`, không hard delete. Đăng ký lại sau `cancelled` được phép nếu activity vẫn `published` và còn mở đăng ký; reset `cancelled_at` và `attended_at`.
