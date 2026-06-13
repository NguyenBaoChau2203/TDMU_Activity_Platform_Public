# Spec 009 - Assisted Fanpage Post Screening

## Goal

Giảm thời gian dò bài từ các fanpage chính thức đã biết bằng một luồng hỗ trợ an toàn:

- Admin paste thủ công nhiều bài/source URL vào một màn hình admin.
- Hệ thống dùng keyword/rule deterministic để chấm mức liên quan đến hoạt động.
- Hệ thống tái sử dụng parser assisted import hiện có để tạo suggestion cho từng candidate.
- Admin chọn candidate, review và chỉnh sửa field trước khi lưu.
- Activity tạo từ candidate chỉ được lưu ở `draft` hoặc `pending`, không bao giờ tự `published`.

## Users

- Admin/organizer reviewer: lọc nhanh nội dung đã copy thủ công từ fanpage chính thức.
- Public/student: không thấy raw post text, candidate, parser warning hoặc source import record.

## Required Scope

### No-Network Batch Input

- Admin nhập một textarea nhiều bài đăng.
- Mỗi bài được tách bằng một dòng chỉ gồm `---` hoặc `===`.
- Mỗi block có thể có dòng `Source: https://...` hoặc `Nguồn: https://...`.
- Nếu không có delimiter, toàn bộ input được xem là một candidate.
- Không fetch URL, không gọi Facebook API, không đọc trang web từ URL.

### Rule-Based Relevance Classifier

Classifier phải deterministic và dựa trên tín hiệu đơn giản:

- Tín hiệu mạnh: đăng ký, form, hạn đăng ký, thời gian, địa điểm, hội thảo, workshop, cuộc thi, chương trình, tình nguyện, tham gia.
- Tín hiệu phụ: sinh viên, câu lạc bộ, đoàn hội, khoa/viện, Google Forms/source URL.
- Tín hiệu giảm điểm: chúc mừng, album, kết quả, lịch nghỉ, tuyển dụng, thông báo chung không có ngày/địa điểm.
- Kết quả gồm score, label, reasons, warnings và recommendation.

### Candidate Review List

- Sau phân tích, UI hiển thị danh sách candidate với title gợi ý, confidence/relevance, warnings và source URL nếu có.
- Candidate không đủ tín hiệu không crash; vẫn hiển thị để admin bỏ qua hoặc review thủ công.
- Raw text chỉ xuất hiện trong admin review panel, không public.

### Conversion Rule

- Admin có thể lưu candidate đã review thành activity `draft` hoặc `pending`.
- UI không có nút publish trực tiếp trong luồng import/screening.
- Server action import phải reject mọi input `published` hoặc `expired`.
- Activity chỉ public sau khi admin publish rõ ràng từ dashboard.

## Non-Goals

- Không crawler hoặc scraping Facebook.
- Không gọi Facebook API.
- Không tự đồng bộ từ fanpage directory.
- Không auto-publish.
- Không AI/LLM classification trong code.
- Không thêm dependency, worker, queue, cron hoặc external service.
- Không thêm Supabase table/RLS mới trong lát này.
- Không lưu private student data.

## Privacy Boundary

- Raw post text là dữ liệu private/admin-only.
- Public activity chỉ được phép lộ các field đã review như title, description, source URL và registration URL.
- Public feed/detail không được lộ raw text, classifier reasons, parser warnings hoặc source import ID.

## Production Boundary

Lát này dùng lại path source import hiện có. Nếu sau này cần candidate queue riêng trong Supabase, phải tạo migration/RLS plan trước, ít nhất gồm:

- table riêng cho candidates/import batches;
- RLS admin/organizer-only;
- audit field tối thiểu;
- retention/cleanup policy cho raw text;
- smoke test chứng minh public/student không đọc được raw content.
