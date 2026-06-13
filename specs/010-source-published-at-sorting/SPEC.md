# Spec 010 - Source Published At Sorting

## Goal

Giúp public feed hiển thị bài theo đúng thứ tự nguồn gốc, không phụ thuộc thời điểm admin import.

- Admin có thể nhập hoặc sửa `source_published_at` khi tạo/sửa activity từ nguồn fanpage.
- Public feed sắp xếp theo `source_published_at` giảm dần.
- Nếu không có `source_published_at`, hệ thống fallback về `created_at` hiện có.
- Mục tiêu là để sinh viên nhìn thấy bài mới nhất trước, kể cả khi bài được nhập muộn hơn.

## Users

- Admin/import reviewer: nhập ngày đăng nguồn thủ công khi duyệt bài.
- Public/student: xem danh sách hoạt động theo thứ tự mới nhất của nguồn.

## Required Scope

### Source Date Field

- Thêm `source_published_at` như một trường timestamp tùy chọn cho activity đã import.
- Trường này là ngày đăng gốc do admin nhập tay từ bài nguồn.
- Trường hỗ trợ múi giờ rõ ràng và không tự suy diễn từ nội dung bài.

### Ordering

- Public feed sort theo `source_published_at desc`.
- Nếu `source_published_at` null, fallback sang `created_at desc`.
- Admin list/preview nên dùng cùng logic sắp xếp để tránh lệch cảm nhận giữa dashboard và public feed.

### UI Surface

- Import/review form có field rõ ràng cho `Ngày đăng nguồn`.
- Activity detail/admin view có nhãn hiển thị ngày đăng nguồn nếu đã nhập.
- Nếu chưa có ngày nguồn, UI phải nói rõ là dữ liệu chưa bổ sung, không tự bịa.

### Validation

- Ngày nguồn không hợp lệ phải bị chặn trước khi lưu.
- Nếu admin để trống, hệ thống vẫn hoạt động bằng fallback.

## Non-Goals

- Không crawler hoặc scraping Facebook.
- Không gọi Facebook API.
- Không tự đọc bài từ fanpage hub.
- Không auto-sync từ fanpage sang web.
- Không auto-publish.
- Không AI/LLM classification.
- Không thêm external service chỉ để lấy ngày đăng.

## Privacy Boundary

- `source_published_at` là metadata công khai, không phải dữ liệu riêng tư.
- Không lưu raw private content mới chỉ để tính ngày đăng.
- Public feed chỉ được thấy ngày nguồn đã review, không thấy raw import text.

## Acceptance Criteria

- [x] Bài có `source_published_at` mới hơn phải đứng trước bài cũ hơn.
- [x] Bài không có `source_published_at` vẫn hiển thị bình thường nhờ fallback.
- [x] Sửa `source_published_at` làm thay đổi thứ tự hiển thị đúng như mong đợi.
- [x] Ngày nguồn có thể hiển thị trên admin/public detail mà không lộ raw text.

## Validation Plan

- [x] Unit tests cho logic sort/fallback (`tests/unit/source-published-at.test.ts`).
- [x] Unit tests cho validate field timestamp (`tests/unit/source-published-at.test.ts`).
- [x] UI tests cho form import/review (`tests/e2e/activity-feed.spec.ts` — field hiện diện + để trống vẫn lưu thành công).
- [x] E2E kiểm tra admin tạo activity không có ngày nguồn vẫn xuất hiện trên public feed.

## Implementation Status

IMPLEMENTATION-COMPLETE at approved scope. Implemented 2026-06-13.

Files changed:
- `supabase/migrations/202606130001_source_published_at.sql` — thêm cột và index.
- `src/lib/types.ts` — `sourcePublishedAt?: string` trên `Activity`.
- `src/lib/activity-validation.ts` — `sourcePublishedAt` trên `ActivityFormInput`, validation reject invalid timestamp.
- `src/lib/activity-store.ts` — pass qua `activityFromForm`.
- `src/lib/server/activity-repository.ts` — cột, type, insert/update, mapper.
- `src/lib/supabase/public-activities.ts` — cột, type, mapper trong public projection.
- `src/lib/server/public-activity-loader.ts` — sort `source_published_at desc nulls last, created_at desc`.
- `src/components/admin/activity-form.tsx` — field "Ngày đăng nguồn" trong admin form.
- `src/components/admin/assisted-import-page.tsx` — field "Ngày đăng nguồn" trong import review.
- `tests/unit/source-published-at.test.ts` — unit tests sort/fallback/validation.
- `tests/e2e/activity-feed.spec.ts` — e2e test field hiện diện và bỏ trống vẫn lưu được.
