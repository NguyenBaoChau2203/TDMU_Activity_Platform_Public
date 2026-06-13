# TDMU Activity Platform - MVP Scope

## MVP Definition

MVP 1 is a student-facing activity discovery website with manual admin-managed data.

The product direction is an internal TDMU student platform, not an open event website for outside users. Public visitors may view basic published activity information, but official participation workflows must require a TDMU account.

It should help students answer:

- What activities are available?
- Which organization is running the activity?
- When is it happening?
- Is there a registration deadline?
- Where is the original source link?
- How can I open the registration link?
- Which activities are worth saving or joining after logging in with a TDMU account?

MVP 1 is not an official conduct-point system, not a crawler, and not a complete event-management platform.

## MVP 1 Includes

### Public Activity Feed

Features:

- List of published activities.
- Mobile-friendly layout.
- Search by title or keyword.
- Clear activity cards with title, organization, date, location/mode, category, status, and registration deadline.
- Empty state when no activities match filters.

### Activity Detail Page

Features:

- Activity title.
- Description.
- Poster image if available.
- Organization and faculty/institute/club context.
- Category and tags.
- Start/end time.
- Registration deadline.
- Location or online mode.
- Registration URL if available.
- Source URL.

### Filters

Filters required:

- Faculty/institute/club.
- Activity category.
- Registration deadline status such as open, closing soon, or closed.

Optional but acceptable if simple:

- Online/offline/hybrid mode.
- Tag filter.

### Manual Admin Posting

Admin can create and update activities manually through a structured form.

Required fields:

- Title.
- Organization.
- Category.
- Start time.
- Description or summary.
- Status.

Recommended fields:

- End time.
- Registration deadline.
- Location.
- Mode.
- Registration URL.
- Source URL.
- Poster URL or uploaded poster.
- Tags.

### Source Link Storage

Every activity should be able to store:

- Original source URL.
- Source type, such as Facebook post, website, Google Form, or manual.
- Notes about where the data came from.

### Poster Upload Or Poster URL

MVP can support either:

- Supabase Storage poster upload.
- A poster URL field.

If upload is harder in the first build, start with poster URL and add upload in Phase 2.

### Activity Status

Statuses:

- `draft`: created but not visible publicly.
- `pending`: waiting for review or approval.
- `published`: visible publicly.
- `expired`: no longer active or past display window.

Rules:

- Only `published` activities appear in the public feed.
- `expired` activities may be hidden by default or shown through an archive filter later.
- Status changes should be logged later when audit history is added.

### Seed/Sample Data

Seed data should include:

- A few faculties/institutes.
- A few organizations.
- Common activity categories.
- Sample activities with varied dates and statuses.
- Sample tags.

Seed data must not contain private student data or fake production secrets.

## MVP 1 Must Not Include

Do not include:

- Automatic Facebook crawler.
- Facebook scraping implementation.
- QR check-in.
- Official training point calculation.
- Training-point availability, expected points, or reference-only point display.
- Student evidence storage.
- AI recommendation.
- Mobile app.
- Complex notification system.
- Payment.
- Overly complex RBAC.
- Full organization portal.
- Direct student registration inside the platform.
- Unauthenticated saved activity, registration, check-in, evidence, or training-point workflows.

## User Roles In MVP 1

Keep roles minimal:

- Public visitor: can view published activities.
- Student: can use official participation workflows only after TDMU-account login in later phases.
- Admin: can manage activity data.

Do not create many roles yet. Organization admins and students can be added in later phases.

Student accounts must use `@student.tdmu.edu.vn`. Admin, teacher, and organizer roles must be manually assigned or seeded clearly in development, not self-registered through public forms.

## Data Boundaries

MVP 1 should store:

- Activity data.
- Organization data.
- Faculty/institute data.
- Category and tag data.
- Source links.
- Poster URLs or uploaded poster paths.

MVP 1 should not store:

- Student private profiles beyond required admin accounts.
- Student evidence files.
- Official training-point records.
- Sensitive identity documents.
- Access tokens for Facebook or other external platforms.

## Acceptance Criteria

MVP 1 is acceptable when:

- A student can open the public feed without logging in.
- A student can filter activities by faculty/institute/club, category, and registration deadline status.
- A student can open an activity detail page.
- A student can open the source link and registration link if provided.
- An admin can create a draft activity.
- An admin can publish an activity.
- Unpublished activities do not appear publicly.
- Seed/sample data exists for local development and demos.
- No crawler, QR, evidence, payment, or complex RBAC features are present.

## Validation Checklist

Before calling MVP 1 complete:

- Public feed works on desktop and mobile.
- Filters are tested with multiple combinations.
- Activity detail page handles missing optional fields.
- Admin form validates required fields.
- Only published activities are public.
- Source URLs are stored and displayed safely.
- Poster image errors do not break the layout.
- Lint, type check, unit tests, and build pass.
- At least one Playwright flow covers feed to detail navigation.
- No `.env`, secrets, generated build outputs, or private data are committed.

## Final MVP Recommendation

Build the smallest useful activity discovery loop first:

> Seed data -> public feed -> filters -> activity detail -> saved/participated activity UI -> manual admin posting -> publish status.

This proves the student value before investing in automation, accounts, registration, or check-in infrastructure.
