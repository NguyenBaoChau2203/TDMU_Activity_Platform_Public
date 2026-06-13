# Spec 001 - Public Activity Feed

## Goal

Build the first student-facing discovery experience: a public activity feed and activity detail page using seed/sample data.

Students should be able to find activities faster than checking many fanpages manually.

## Users

- Public visitor.
- TDMU student browsing activities.

Admin users are not part of this spec except as future context.

## User Stories

- As a student, I can view a list of published activities without logging in.
- As a student, I can filter activities by faculty/institute/club, category, and registration deadline status.
- As a student, I can open an activity detail page.
- As a student, I can open the original source link and registration link when available.
- As a student, I can understand when optional information is missing.

## Required Screens

### Public Activity Feed

Shows:

- Activity list.
- Filter controls.
- Search input if simple.
- Empty state.

Each activity card shows:

- Title.
- Organization.
- Category.
- Date/time.
- Registration deadline when available.
- Location or mode.

### Activity Detail Page

Shows:

- Title.
- Poster if available.
- Description.
- Organization.
- Category and tags.
- Start/end time.
- Registration deadline.
- Location/mode.
- Registration URL.
- Source URL.

## Non-Goals

- No automatic Facebook crawler.
- No admin dashboard.
- No authentication.
- No Supabase connection required if seed data is used.
- No QR check-in.
- No official training-point calculation.
- No student evidence storage.
- No AI recommendation.
- No mobile app.
- No notification system.
- No payment.
- No complex RBAC.

## Recommended Implementation Direction

For the very first build, use local typed seed data. This keeps Phase 1 focused on product value and UI validation.

Supabase integration can begin in Phase 2 or at the end of Phase 1 only if the feed is stable.

## Wording Rule

Do not show training-point labels in Phase 1. The MVP is an activity discovery feed, not an official training-point system.

## Links

Relevant planning docs:

- `docs/analysis/MVP_SCOPE.md`
- `docs/analysis/ROADMAP.md`
- `docs/design/DESIGN_SYSTEM.md`
