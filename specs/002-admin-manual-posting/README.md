# 002 - Admin Manual Posting + Auth Foundation

Spec này mở Phase 2 cho TDMU Activity Platform sau khi Phase 1 public feed đã ổn định.

Đọc theo thứ tự:

1. `SPEC.md`
2. `DATA_CONTRACT.md`
3. `ACCEPTANCE_CRITERIA.md`
4. `TEST_PLAN.md`

Checkpoint ban đầu dùng local typed data/localStorage để dựng prototype UI/admin nhanh. Hiện production manual activity CRUD đã có Server Actions + repository + Supabase RLS path cho create/update/publish/unpublish.

LocalStorage admin vẫn được giữ là demo fallback rõ ràng khi chưa có Supabase session/role `admin` hoặc `organizer`. Phase 3 assisted import vẫn là localStorage prototype và chưa lưu raw pasted source text lên production DB.
