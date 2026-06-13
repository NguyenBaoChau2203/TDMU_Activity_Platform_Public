# Acceptance Criteria

- [x] Public visitor can open the activity feed without logging in.
- [x] Feed shows only published activities.
- [x] Activity card includes title, organization, date/time, category, and location/mode.
- [x] Student can filter by faculty/institute/club.
- [x] Student can filter by category.
- [x] Student can filter by registration deadline status.
- [x] Student can search by keyword.
- [x] Student can open an activity detail page.
- [x] Detail page shows source link when available.
- [x] Detail page shows registration link when available.
- [x] Missing optional fields do not break layout.
- [x] Empty state appears when filters match no activities.
- [x] UI works on mobile and desktop.
- [x] No crawler, QR check-in, official point calculation, evidence storage, AI recommendation, payment, or complex RBAC is implemented.

## Notes

- Training-point availability was removed from Phase 1 because current project rules define this MVP as activity discovery only.
- Auth/admin work is tracked in `specs/002-admin-manual-posting/`.
