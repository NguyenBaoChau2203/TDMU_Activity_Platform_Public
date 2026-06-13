# Test Plan - Source Published At Sorting

## Unit Tests

- Bản ghi có `source_published_at` mới hơn đứng trước bản cũ hơn.
- Bản ghi thiếu `source_published_at` vẫn fallback sang `created_at`.
- Validate chặn timestamp rỗng/không hợp lệ nếu field được nhập sai kiểu.

## UI Tests

- Form import/review có field `Ngày đăng nguồn`.
- Admin nhập ngày nguồn rồi lưu thành công.
- Nếu bỏ trống ngày nguồn, form vẫn cho lưu và hiển thị fallback rõ ràng.

## E2E

- Admin tạo 2 activity với ngày nguồn khác nhau.
- Public feed hiển thị đúng thứ tự mới nhất trước.
- Chỉnh ngày nguồn của một activity làm thứ tự đổi theo.

## Validation

```txt
pnpm typecheck
pnpm lint
pnpm test
pnpm build
pnpm test:e2e
```
