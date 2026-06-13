# 🚀 TDMU Activity Platform - Student Activity Discovery & Registration Portal

> A student-facing activity discovery and registration platform for Thủ Dầu Một University (TDMU), built with Next.js, Supabase, and TypeScript.

![Next.js](https://img.shields.io/badge/next.js-v16.2-black?style=flat-square&logo=nextdotjs)
![TypeScript](https://img.shields.io/badge/typescript-v6.0-blue?style=flat-square&logo=typescript)
![Supabase](https://img.shields.io/badge/supabase-v2.107-3ECF8E?style=flat-square&logo=supabase)
![PostgreSQL](https://img.shields.io/badge/postgresql-v17-4169E1?style=flat-square&logo=postgresql)
![Tailwind CSS](https://img.shields.io/badge/tailwindcss-v4.3-38B2AC?style=flat-square&logo=tailwindcss)
![Vitest](https://img.shields.io/badge/vitest-unit_tests-6E9F18?style=flat-square&logo=vitest)
![Playwright](https://img.shields.io/badge/playwright-E2E_tests-2EAD33?style=flat-square&logo=playwright)

---

## Live Demo

The application is deployed on Vercel and is fully functional:
🔗 **[tdmu-activity-platform-public.vercel.app](https://tdmu-activity-platform-public.vercel.app)**

---

## Screenshots

### Public Activity Feed
![Public Activity Feed](public/screenshots/public-feed.png)

### Activity Detail View
![Activity Detail View](public/screenshots/activity-detail.png)

### Admin Dashboard
![Admin Dashboard](public/screenshots/admin-dashboard.png)

---

## Overview

TDMU Activity Platform is an internal web application that helps students at Thủ Dầu Một University discover, save, and register for campus activities and events.

Administrators and organizers publish activities manually through a structured dashboard. Students browse the public feed, filter by faculty or category, register for events, and upload personal participation evidence for their own records.

This project serves as a portfolio demonstration of a full-stack Next.js + Supabase application with a real-world access-control model, multi-phase feature rollout, and a disciplined schema-migration workflow.

---

## Key Features

### Public Access (No Login Required)
- **Activity feed** – browse all published activities with rich metadata
- **Filtering & search** – filter by faculty/institute/club, category, registration deadline status, and activity mode
- **Activity detail pages** – view full descriptions, posters, dates, locations, registration links, and source URLs

### Authenticated Students (`@student.tdmu.edu.vn`)
- **Google OAuth** restricted to the `@student.tdmu.edu.vn` domain
- **Save activities** – personal watchlist backed by Supabase RLS
- **Register for activities** – register, cancel, re-register, and self-mark as attended
- **Participation evidence** – upload, view, and delete personal evidence files (images/PDF) stored in a private Supabase Storage bucket with short-lived signed URLs

### Admin / Organizer Portal
- **Manual activity management** – create, edit, and publish activities via a full-featured form
- **Fanpage post screening** – paste fanpage post content and review rule-based screening results (title, dates, links) before manually publishing
- **Evidence review** – list student-uploaded evidence, open files via short-lived signed URLs, and record review status and internal notes
- **Organization and taxonomy management** – manage faculties, organizations, categories, and tags

---

## Tech Stack

| Layer | Technology |
|---|---|
| Framework | [Next.js 16](https://nextjs.org/) (App Router) |
| Language | TypeScript |
| Styling | [Tailwind CSS v4](https://tailwindcss.com/) + [Radix UI](https://www.radix-ui.com/) |
| Backend / Database | [Supabase](https://supabase.com/) (PostgreSQL + Auth + Storage) |
| Unit Testing | [Vitest](https://vitest.dev/) + [Testing Library](https://testing-library.com/) |
| E2E Testing | [Playwright](https://playwright.dev/) |
| Deployment | [Vercel](https://vercel.com/) |
| Package Manager | [pnpm](https://pnpm.io/) |

---

## Architecture Highlights

- **Supabase as source of truth** – all activity data, auth, saved activities, registrations, and evidence metadata live in Supabase PostgreSQL.
- **RLS-first access model** – every table has Row Level Security enabled; no client can read or write data beyond its own scope.
- **Public projection view** – a `public_activities` PostgreSQL view filters published-only rows and strips audit columns before exposing data to anonymous users.
- **Server actions / server components** – sensitive logic (user ID resolution, registration guards, file URL signing) runs server-side only.
- **No service-role key at runtime** – the application never uses the Supabase service-role key in any server action or API route. All access goes through the user session + RLS.
- **Demo/localStorage fallback** – a `NEXT_PUBLIC_ENABLE_DEMO_MODE` flag activates a local-only demo session for development without a Supabase connection. This path is explicitly disabled in production.

---

## Security & Privacy Notes

- No secrets are committed. Only `NEXT_PUBLIC_SUPABASE_URL` and `NEXT_PUBLIC_SUPABASE_ANON_KEY` (public project keys) are needed to run the application.
- `.env.local` is gitignored. Only `.env.example` (blank keys) is committed.
- Participation evidence files are stored in a **private** Supabase Storage bucket. Access is granted only to the file owner through short-lived signed URLs (300 seconds).
- Student registration and evidence data are protected by RLS policies that enforce `user_id = auth.uid()`.
- The platform does not store real private student data in this repository.

---

## Local Setup

### Prerequisites

- [Node.js](https://nodejs.org/) 20+
- [pnpm](https://pnpm.io/) 11+ (`npm install -g pnpm`)
- A [Supabase](https://supabase.com/) project (free tier is sufficient), **or** demo mode (see below)

### Steps

```bash
# 1. Clone the repository
git clone https://github.com/NguyenBaoChau2203/TDMU_Activity_Platform_Public.git
cd TDMU_Activity_Platform_Public

# 2. Install dependencies
pnpm install --frozen-lockfile

# 3. Configure environment
cp .env.example .env.local
# Edit .env.local and fill in your Supabase project URL and anon key

# 4. Apply database migrations (requires Supabase CLI + Docker)
pnpm dlx supabase db reset

# 5. Start the development server
pnpm dev
```

Open [http://localhost:3000](http://localhost:3000) to view the application.

### Demo Mode (No Supabase Required)

Set `NEXT_PUBLIC_ENABLE_DEMO_MODE=true` in `.env.local` to run the app with a local demo session and seed data. **Do not use demo mode in production.**

---

## Validation

Run the full validation suite before committing or deploying:

```bash
pnpm typecheck      # TypeScript type checking
pnpm lint           # ESLint
pnpm test           # Run unit tests and component assertions with Vitest
pnpm build          # Next.js production build
pnpm test:e2e       # Run Playwright E2E integration tests (Chromium + mobile-Chrome)
pnpm supabase:smoke # Run local DB, RLS, and storage smoke assertions (requires Docker)
```

**Current status:** All checks passing as of 2026-06-13.

---

## Deployment (Vercel)

1. Import the repository into [Vercel](https://vercel.com/).
2. Set the following environment variables in Vercel project settings:

   | Variable | Description |
   |---|---|
   | `NEXT_PUBLIC_SUPABASE_URL` | Your Supabase project URL |
   | `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Your Supabase anon/public key |
   | `NEXT_PUBLIC_ENABLE_DEMO_MODE` | Leave unset or set to `false` for production |

3. Apply database migrations to your Supabase cloud project:
   ```bash
   pnpm dlx supabase db push --linked
   ```

4. Deploy. Vercel will run `pnpm build` automatically.

---

## Project Status & Roadmap

This is a **portfolio/MVP project** demonstrating a production-quality architecture for a real-world university activity platform.

### Completed Phases

| Phase | Feature | Status |
|---|---|---|
| 1 | Public activity feed + filtering | ✅ Complete |
| 2 | Admin manual posting + Google OAuth | ✅ Complete |
| 3 | Assisted fanpage post screening (human-reviewed) | ✅ Complete |
| 5 | Student saved activities | ✅ Complete |
| 6 | Registration & participation evidence | ✅ Complete |
| 7 | Evidence review (admin/organizer) | ✅ Complete |

### Planned / Future

- **Phase 4** – Organization self-service portal (pending product decisions)
- **Phase 8** – Optional source monitor / crawler experiment (public sources only, human review gate, never auto-publish)
- QR check-in / official attendance (future, requires real operator from faculty/club)
- Official training-point calculation (future, not part of current scope)

### Hard Scope Boundaries (Current MVP)

- ❌ No Facebook crawler or scraping
- ❌ No auto-publish from any source
- ❌ No QR check-in or official attendance in current build
- ❌ No AI recommendation engine
- ❌ No payment processing
- ❌ No real private student data in this repository

---

## Documentation & Specs

Detailed architectural specifications, system designs, and feature rollouts are organized under the [/docs](docs) and [/specs](specs) directories.

> 💡 **Note on Language**: While the main codebase, architectural overviews, and developer guides are presented in English, the detailed product specifications and internal audit logs are written in Vietnamese to align with the localized administrative and operational context of Thủ Dầu Một University (TDMU).

---

## Author

- **Nguyễn Bảo Châu**
- Email: [Baochau1512v@gmail.com](mailto:Baochau1512v@gmail.com)
- GitHub: [@NguyenBaoChau2203](https://github.com/NguyenBaoChau2203)

---

## License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

---

## Contributing

This is a personal portfolio project. Issues and discussions are welcome.

---

## Vietnamese Note (Lưu ý dành cho nhà tuyển dụng)

Dự án **TDMU Activity Platform** là nền tảng quản lý và tìm kiếm hoạt động ngoại khóa dành cho sinh viên trường Đại học Thủ Dầu Một (TDMU). Đây là sản phẩm portfolio cá nhân tập trung vào việc thể hiện kỹ năng phát triển ứng dụng Full-stack chuyên nghiệp với Next.js App Router, Supabase (PostgreSQL, Auth, Storage), cơ chế phân quyền Row Level Security (RLS) bảo mật cao, và quy trình kiểm thử tự động toàn diện (Vitest, Playwright, DB Smoke Checks).
