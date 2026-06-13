# Test Plan

## Unit Tests

Parser tests:

- Extract title from first meaningful line.
- Extract `dd/mm/yyyy`.
- Extract `dd-mm-yyyy`.
- Extract `ngày dd/mm/yyyy`.
- Extract time `08:00`.
- Extract time `8h00` and `7h30`.
- Extract time range `08:00 - 11:30`.
- Extract deadline from `hạn đăng ký`.
- Extract deadline from `deadline`.
- Extract deadline from `đăng ký trước`.
- Extract deadline from `đến hết ngày`.
- Extract location from `địa điểm`.
- Extract location from `tại`.
- Extract location from `hội trường`, `phòng`, and `sân`.
- Extract Google Forms and `forms.gle` registration links.
- Prefer URL near `đăng ký` when multiple URLs exist.
- Preserve source URL from admin input.
- Detect online from Google Meet/Zoom/online.
- Detect hybrid when both online signal and physical location exist.
- Default category to `cat-community`.
- Map tình nguyện keywords to `cat-volunteer`.
- Return warnings for missing title/date/location.
- Keep training-point mention as private review note or ignore; never create score UI data.
- Ambiguous/empty post does not throw.

Store tests:

- Save source import locally without exposing raw text through public activity list.
- Save activity as `draft` or `pending`, not `published`.
- Link activity to source import if implemented simply.

## E2E Tests

Flow: paste -> review -> save draft/pending.

1. Login as dev admin.
2. Navigate to assisted import page.
3. Paste sample Vietnamese fanpage post.
4. Enter source URL.
5. Click `Phân tích nội dung`.
6. Verify suggested title/date/source/registration link fields.
7. Edit at least one suggested field.
8. Save as draft or pending.
9. Verify admin dashboard contains saved activity.
10. Verify public feed does not show saved draft/pending.
11. Publish from admin dashboard.
12. Verify public feed shows published activity.

Negative flow:

1. Login as dev admin.
2. Paste ambiguous post missing date/location.
3. Analyze.
4. Verify warnings render.
5. Verify UI remains editable and does not crash.

## Manual QA

- Desktop assisted import page.
- Mobile assisted import page.
- Long pasted content textarea does not break layout.
- Warning text is readable and not hidden behind hover-only UI.
- Draft/pending visibility boundary is clear.
- Raw content is not visible on public feed/detail.

## Validation

Run before commit:

```txt
pnpm typecheck
pnpm lint
pnpm test
pnpm build
pnpm test:e2e
```
