# TDMU Activity Platform - Project Analysis

## Executive Summary

The TDMU Activity Platform should start as a lightweight, student-facing activity discovery website for Thu Dau Mot University. Its first value is not official scoring, automation, or a full event management suite. Its first value is helping students find daily activities from faculties, institutes, clubs, Youth Union pages, and other sources without chasing many separate fanpages.

The merged research report shows a real product gap: existing student portals and conduct-point systems usually focus on administrative records after activities happen, while students need help before activities happen. They need one place to find upcoming events, filter by organization and category, check registration deadlines, open the original source or registration link, and later keep personal participation evidence for their own reference.

The recommended MVP is a controlled public activity feed with manual admin posting, source-link tracking, poster support, filters, activity details, and seed data. Automated Facebook crawling or scraping should not be the core MVP because it creates legal, stability, data quality, and maintenance risks. Assisted import from pasted fanpage content can be introduced later as a human-reviewed productivity tool.

## Core Problem And Target Users

### Core Problem

Student activity information at TDMU is fragmented across many channels:

- Faculty, institute, club, Youth Union, and association fanpages.
- University or student portals.
- Google Forms and other registration links.
- Social groups and informal announcement channels.
- Manual spreadsheets and post-event evidence workflows.

This fragmentation causes students to miss activities, misunderstand deadlines, lose source links, and struggle to know whether an activity may relate to conduct/training points. Organizers also lose reach because a Facebook post can be buried by feed algorithms.

### Target Users

Primary users:

- TDMU students who want to find relevant activities quickly.
- Students who want to track participation history and personal evidence for later reference.
- Students who need registration deadlines, event details, and source links in one place.

Secondary users:

- Faculty, institute, club, Youth Union, and association organizers.
- Platform admins who manually curate activity information.
- Later, organization admins who submit activities directly.

Future users:

- Staff or student-affairs stakeholders who need aggregated activity statistics.
- Students managing saved activities, registrations, check-ins, and evidence.

## What Makes This Different

This project should not be positioned as another student portal or an official replacement for TDMU's training-point system at MVP stage.

What makes it different:

- It focuses on discovery before participation, not only administrative records after participation.
- It aggregates activity information across many organizational sources into a single feed.
- It treats source links, registration deadlines, posters, categories, organizations, and review-safe participation metadata as first-class data.
- It can gradually become an organization-managed event platform after proving usefulness to students.
- It keeps human review in the publishing flow, especially for imported fanpage content.

Existing training-point systems are usually recordkeeping systems. This platform should first be a navigation and discovery layer for student life.

## Recommended MVP Direction

MVP 1 should be intentionally small:

- Public activity feed.
- Activity detail page.
- Filters by organization, faculty/institute/club, category, date, and registration deadline status.
- Manual admin posting.
- Source link storage.
- Poster upload or poster URL.
- Activity status: draft, pending, published, expired.
- Seed/sample data.

MVP 1 should avoid accounts unless needed for admin access. Student accounts, saved activities, registration, QR check-in, evidence, official point calculation, notification systems, and crawler experiments should wait.

The best first product question is:

> Can students reliably discover useful activity information faster than checking multiple fanpages manually?

## Why Facebook Crawler/Scraping Must Not Be The Core MVP

Facebook scraping is technically tempting but strategically dangerous as a first dependency.

Reasons it must not be the MVP core:

- It can break whenever Facebook changes page structure or access rules.
- It can trigger rate limits, login walls, captcha, proxy problems, or blocked requests.
- It can violate platform terms or create reputational risk.
- It can import incomplete, stale, or incorrect activity details.
- It can turn the project into a crawler maintenance problem instead of a student product.
- If crawling fails and the system has no manual data workflow, the whole platform loses value.

The safer model is:

1. Manual structured posting.
2. Assisted import from pasted content.
3. Human-reviewed source-link import.
4. Optional source monitor/crawler experiments only after the product is stable.

Any imported content must be reviewed by a human before publication.

## Recommended Phased Roadmap

High-level roadmap:

- Phase 0: repo foundation and documentation.
- Phase 1: public activity feed MVP.
- Phase 2: admin manual posting.
- Phase 3: assisted import from pasted fanpage content.
- Phase 4: organization portal.
- Phase 5: student accounts and saved activities.
- Phase 6: registration and participation evidence (personal, self-mark attended + personal evidence; QR/check-in is a future feature, not Phase 6).
- Phase 7: evidence review (distinct from Phase 6 personal evidence; no reference-point display).
- Phase 8: optional source monitor/crawler experiment.

This order keeps the project useful early while reducing the chance of over-engineering.

## Technical Risks

- Data modeling drift: activity, organization, category, source, and future registration models can become inconsistent if not designed early.
- Supabase Row Level Security mistakes: weak policies could expose private admin or student data.
- Overuse of server/client boundaries in Next.js: unclear data ownership can make the app harder to test and maintain.
- UI complexity creep: dashboards, feeds, filters, and admin forms can grow messy without a component system.
- Crawler complexity: background jobs, queues, proxies, parsing, and source monitoring should not be introduced before the product needs them.
- Poor test coverage: filters, status transitions, and publish workflows need predictable validation.
- Secret handling: `.env` files, service keys, private tokens, and student data must never be committed.

## Product Risks

- Building for admins before proving student demand.
- Treating evidence review or any future training-point support as official too early.
- Making the first version feel like an administrative system instead of a useful student feed.
- Scope creep into mobile app, AI recommendation, QR/check-in, evidence review, and notifications before the feed is proven.
- Lack of reliable content operations: even a simple feed needs someone to add and review activities.
- Low organizer adoption if posting takes more effort than Facebook.
- Low student adoption if data is stale or missing deadlines.

## Legal And Privacy Risks

- Facebook scraping may violate terms of service or create operational risk.
- Imported post content may include copyrighted images, personal data, or inaccurate claims.
- Training-point wording can confuse students if the platform appears official.
- Student saved activities, registrations, check-ins, and evidence files become personal data and must be protected.
- Evidence uploads can contain private documents, faces, student IDs, or sensitive context.
- Admin access logs and source-import logs should be retained carefully.

Mitigation:

- State clearly that MVP information is reference-only unless officially approved.
- Store original source links.
- Require human review before publishing imported content.
- Delay student evidence storage until privacy policies and RLS are ready.
- Avoid storing unnecessary student data.

## AI-Agent Workflow Risks

- Agents may forget product boundaries and add advanced features too early.
- Agents may generate generic UI that looks polished but does not fit student activity workflows.
- Agents may modify unrelated files or break repo conventions.
- Agents may invent schema fields, roles, or business rules without decision records.
- Agents may commit secrets, generated outputs, or fake production credentials if rules are unclear.
- Agents may overfit to crawler implementation because it is technically interesting.

Mitigation:

- Use spec-driven development.
- Keep product decisions in `docs/`.
- Keep implementation specs in `specs/`.
- Require a pre-edit checklist for every agent task.
- Require tests, build/lint checks, and UI screenshots after relevant changes.
- Keep prompt logs and architecture decision records.

## Recommended Technology Stack

For the MVP:

- Next.js + TypeScript.
- Tailwind CSS.
- shadcn/ui + Radix UI.
- Supabase PostgreSQL/Auth/Storage.
- Next.js Server Actions or API routes for simple backend needs.
- Vercel or Cloudflare Pages for initial deployment.
- GitHub Actions for lint/test/build validation.
- Vitest for unit tests and Playwright for user-flow tests.

Defer until needed:

- Render, Docker, VPS, workers, queues, crawler infrastructure.
- Complex RBAC.
- AI parsing or recommendation services.
- Mobile app framework.

## Final Recommendation

Build first:

> A public, mobile-friendly activity feed with activity details, practical filters, manual admin posting, source-link tracking, poster support, statuses, and seed data.

The first release should answer whether students actually benefit from a centralized activity discovery experience. If yes, the platform can move toward admin posting, assisted import, organization self-service, and eventually registration/check-in/evidence workflows.

Do not start with Facebook crawling. Use it later, if at all, as a source-monitor experiment that creates human-reviewed draft candidates.
