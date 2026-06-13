# Test Plan - Assisted Fanpage Post Screening

## Unit Tests

- Classifier chấm activity-like post cao khi có thời gian, địa điểm, đăng ký và form.
- Classifier chấm thấp cho bài chúc mừng/album/thông báo chung thiếu tín hiệu hoạt động.
- Batch parser tách nhiều block bằng `---` hoặc `===`.
- Batch parser lấy source URL từ dòng `Source:` hoặc `Nguồn:`.
- Candidate mơ hồ không crash và trả warnings.
- Import conversion guard chỉ cho `draft` và `pending`.
- Import conversion guard reject `published` và `expired`.
- Public filter chỉ hiển thị `published` và không lộ raw post text từ draft/pending.

## UI Tests

- Admin paste nhiều bài, bấm phân tích, thấy candidate list.
- Admin chọn candidate và thấy form review editable.
- UI chỉ có nút lưu nháp/lưu chờ duyệt trong import flow.
- Demo save gọi `saveActivity` với status `draft` hoặc `pending`.
- Production save gọi server action với status `draft` hoặc `pending`.

## E2E

- Admin demo paste batch gồm một bài hoạt động và một bài không liên quan.
- Candidate hoạt động được detect, review và lưu nháp.
- Public feed không hiển thị draft mới.
- Admin publish từ dashboard thì activity mới xuất hiện public.

## Validation

```txt
pnpm typecheck
pnpm lint
pnpm test
pnpm build
pnpm test:e2e
```
