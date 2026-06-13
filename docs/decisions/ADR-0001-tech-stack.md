# ADR-0001 - Tech Stack

## Status

Accepted.

## Context

The project needs a practical stack for a solo student developer while leaving a path to scale into organization posting, registration, QR check-in, and evidence workflows later.

The domain is relational and benefits from a public website with good filtering and detail pages.

## Decision

Use:

- Next.js + TypeScript.
- Tailwind CSS.
- shadcn/ui + Radix UI.
- Supabase PostgreSQL/Auth/Storage.
- Vercel for initial deployment.

Defer:

- Separate backend.
- Docker.
- VPS.
- Render workers.
- Crawler infrastructure.
- Complex RBAC.

## Consequences

Benefits:

- Simple MVP development.
- Strong public web support.
- Good relational data model.
- Easier AI-agent reasoning through TypeScript and SQL.

Tradeoffs:

- Long-running workers need a later service.
- Supabase RLS requires careful design.
- Next.js server/client boundaries need discipline.

## References

- `docs/analysis/TECH_STACK_DECISION.md`
