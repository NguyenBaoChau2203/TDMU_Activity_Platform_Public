# System Overview

## MVP Architecture

```txt
Browser
  -> Next.js Web App
  -> Supabase PostgreSQL/Auth/Storage
```

MVP focuses on public activity discovery and manual admin posting.

## Later Architecture

```txt
Browser
  -> Next.js Web App
  -> Supabase PostgreSQL/Auth/Storage
  -> Worker service for assisted import/source monitor
  -> Human review queue
```

Workers, Docker, Render, VPS, queues, and source monitors are deferred until needed.

## Main Modules Once App Exists

Recommended future structure:

```txt
src/
  app/
  components/
  features/
    activities/
    admin/
    organizations/
  lib/
    supabase/
    validation/
  data/
    seed/
```

## Key Data Flow

1. Admin creates activity as draft.
2. Admin publishes activity.
3. Public users read published activities.
4. Students open details/source/registration links.
5. Later: organizations submit pending activities for review.

## Core Constraint

The public app must keep working even if future assisted import or source monitoring fails.
