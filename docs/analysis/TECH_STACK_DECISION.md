# TDMU Activity Platform - Tech Stack Decision

## Decision Summary

The recommended MVP stack is:

- Next.js + TypeScript.
- Tailwind CSS.
- shadcn/ui + Radix UI.
- Supabase PostgreSQL/Auth/Storage.
- Vercel for the simplest Next.js deployment, or Cloudflare Pages if the app is mostly static/edge-friendly.
- Render, Docker, VPS, and background workers only when assisted import, source monitoring, or crawler experiments actually require them.

This stack is practical for a solo student developer and still leaves room for future scaling.

## Next.js vs Separate React + Backend

### Next.js

Recommended for MVP.

Strengths:

- One codebase for public pages, admin pages, API routes, and server actions.
- Good SEO for public activity pages.
- Simple deployment on Vercel.
- TypeScript can be shared across UI, server logic, and database types.
- Fits a small project where the backend is mostly CRUD, filtering, auth, and uploads.

Risks:

- Server/client boundaries must be kept clear.
- Backend logic can become scattered if every feature creates its own route without conventions.
- Long-running jobs do not belong in normal request handlers.

Best use in this project:

- Public feed and activity detail pages.
- Admin manual posting.
- Supabase-backed CRUD.
- Simple API endpoints for admin operations.

### Separate React + Backend

Not recommended for MVP unless there is a hard requirement.

Strengths:

- Clear separation between frontend and backend.
- Easier to run background services or complex APIs later.
- Backend can be deployed independently.

Costs:

- More setup, more deployment surfaces, more auth coordination.
- More complexity for a solo developer.
- More complexity for a solo developer and harder to keep logic consistent across services.

Best use later:

- If the app needs a dedicated API service.
- If crawler/source-monitor workers become real production services.
- If many external integrations require backend isolation.

## Supabase vs Firebase

### Supabase

Recommended.

Why it fits:

- The domain is relational: profiles, faculties, organizations, activities, categories, tags, registrations, check-ins, and evidence.
- PostgreSQL makes filtering, reporting, joins, and future exports easier.
- Row Level Security can express admin, organization, and student access rules.
- Auth and Storage are integrated enough for MVP.
- SQL schema is explicit, relational, and straightforward to query with tools and scripts.

Risks:

- RLS must be designed carefully.
- SQL migrations need discipline.
- Service-role keys must never be exposed to the browser.

### Firebase

Not preferred for this project.

Strengths:

- Fast realtime app setup.
- Good mobile ecosystem.
- Useful for simple document-shaped apps.

Costs for this project:

- Activity data has many relationships.
- Complex filters and reporting can become awkward in NoSQL.
- Data model drift is more likely when features create ad hoc document structures.

Firebase could work, but Supabase is a better match for event discovery plus future registrations, check-ins, and evidence workflows.

## Vercel vs Cloudflare Pages vs Render

### Vercel

Recommended default for MVP with Next.js.

Strengths:

- Smooth Next.js deployment.
- Preview deployments are useful for code review and QA.
- Simple environment variable management.
- Good fit for public pages plus admin dashboard.

Watch-outs:

- Not ideal for long-running background jobs.
- Crawler or queue workloads should run somewhere else.

### Cloudflare Pages

Good option for a simpler static/edge-friendly deployment.

Strengths:

- Strong CDN and DNS ecosystem.
- Good for static or mostly static frontend.
- Can pair with Supabase for backend services.

Watch-outs:

- Some Next.js full-stack features may require more care than Vercel.
- Background crawler work still needs a separate service.

### Render

Not needed for the first MVP unless a separate backend or worker is introduced.

Strengths:

- Good for backend services, cron jobs, workers, and Dockerized apps.
- Useful once assisted import or source monitoring needs scheduled processing.

Watch-outs:

- Adds another deployment platform to manage.
- Not worth introducing for a simple feed and admin CRUD app.

## When Docker Is Needed

Docker is useful when:

- A separate backend service is introduced.
- A worker needs a consistent runtime.
- Parser/crawler experiments need dependencies that differ from the Next.js app.
- The project moves to Render, VPS, or self-hosted services.
- CI needs a reproducible environment for integration tests.

Docker is not needed when:

- The MVP is a Next.js app deployed to Vercel or Cloudflare Pages.
- Supabase is hosted.
- There are no background workers.
- Local development works with normal package scripts.

Recommendation:

- Do not add Docker in Phase 0 or Phase 1.
- Add Docker only when a backend worker or crawler experiment becomes real.

## When VPS Is Needed

A VPS is useful when:

- The project needs long-running workers.
- The project needs self-hosted queues, Redis, or custom cron.
- The team wants full control over runtime, logs, and network behavior.
- Supabase or other services need to be self-hosted later.
- Source-monitor experiments require infrastructure that managed platforms do not support well.

A VPS is not needed when:

- The app is a public feed plus admin CRUD.
- Supabase handles database/auth/storage.
- Deployment is on Vercel or Cloudflare Pages.
- There are no long-running jobs.

Recommendation:

- Avoid VPS for MVP.
- Revisit VPS after Phase 6 or Phase 8 if worker/crawler needs justify it.

## Recommended Stack For A Solo Student Developer

Use:

- Next.js App Router.
- TypeScript.
- Tailwind CSS.
- shadcn/ui + Radix UI.
- Supabase PostgreSQL/Auth/Storage.
- Supabase migrations or SQL files.
- Vercel deployment.
- GitHub Actions for lint/test/build.
- Vitest for unit tests.
- Playwright for feed/detail/admin flow tests.

Avoid at MVP:

- Separate backend.
- Docker.
- VPS.
- Complex RBAC.
- Crawler infrastructure.
- AI recommendation.
- Mobile app.

## Recommended Stack For Future Scaling

Keep:

- Next.js for public web and dashboards.
- Supabase/PostgreSQL as the core data store.
- Tailwind + shadcn/ui + Radix UI for consistent UI.

Add only when needed:

- Render or VPS for workers.
- Docker for backend/worker packaging.
- Queue system for import, notifications, and source monitoring.
- Dedicated API layer if server actions/API routes become crowded.
- Object storage policies for student evidence files.
- More formal observability and audit logs.

Future architecture:

```txt
Browser
  -> Next.js web app
  -> Supabase Auth / PostgreSQL / Storage
  -> Worker service for import, notifications, or source monitoring
  -> Human review queue before publish
```

## Final Decision

Start with Next.js + TypeScript + Tailwind CSS + shadcn/ui + Radix UI + Supabase + Vercel.

This is the simplest stack that can deliver the MVP, support a clean public experience, and grow into organization-managed posting without forcing infrastructure complexity too early.
