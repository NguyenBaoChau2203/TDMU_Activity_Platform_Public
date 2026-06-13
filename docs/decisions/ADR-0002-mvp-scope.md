# ADR-0002 - MVP Scope

## Status

Accepted.

## Context

The research report shows a real student need for activity discovery. It also shows high risk if the project starts as a Facebook crawler or official training-point replacement.

## Decision

MVP 1 includes:

- Public activity feed.
- Activity detail page.
- Filters.
- Manual admin posting.
- Source link storage.
- Poster URL or upload.
- Activity statuses.
- Seed/sample data.

MVP 1 excludes:

- Automatic Facebook crawler.
- QR check-in.
- Official training-point calculation.
- Student evidence storage.
- AI recommendation.
- Mobile app.
- Payment.
- Complex RBAC.

## Consequences

Benefits:

- Useful student value appears early.
- Lower legal and technical risk.
- Easier to validate demand.

Tradeoffs:

- Initial data quality depends on manual curation.
- Admin effort remains until assisted import is added.

## References

- `docs/analysis/MVP_SCOPE.md`
- `docs/analysis/PROJECT_ANALYSIS.md`
