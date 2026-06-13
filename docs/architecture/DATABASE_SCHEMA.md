# Database Schema

This file is the architecture-level schema pointer.

The planning draft lives in:

- `docs/analysis/DATABASE_DRAFT.md`

The first Phase 2 Supabase foundation migration lives in:

- `supabase/migrations/202606060001_phase2_foundation.sql`

Companion architecture note:

- `docs/architecture/SUPABASE_PHASE2_FOUNDATION.md`

## Initial Core Tables

- `profiles`
- `faculties`
- `organizations`
- `activity_categories`
- `activities`
- `activity_tags`
- `activity_tag_map`
- `source_imports`

## Future Tables

- `registrations`
- `checkins`
- `evidence_files`
- `notifications`
- `saved_activities`

## Rule

Do not implement future tables until the active phase requires them.

The migration is authoritative for the Phase 2 foundation. Draft/future tables remain non-authoritative until implemented in a later phase.
