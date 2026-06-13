# Data Contract

## AuthUser

```ts
type AuthUser = {
  id: string;
  email: string;
  name: string;
  role: "student" | "admin";
};
```

## LocalUserRecord

Chỉ dùng cho prototype local.

```ts
type LocalUserRecord = AuthUser & {
  password: string;
};
```

## Activity

Tiếp tục dùng contract Phase 1:

```ts
type Activity = {
  id: string;
  slug: string;
  title: string;
  summary?: string;
  description: string;
  organizationId: string;
  categoryId: string;
  facultyId?: string;
  tagIds: string[];
  startTime: string;
  endTime?: string;
  registrationDeadline?: string;
  location?: string;
  mode: "online" | "offline" | "hybrid";
  registrationUrl?: string;
  sourceUrl?: string;
  posterUrl?: string;
  status: "draft" | "pending" | "published" | "expired";
};
```

## Public Visibility Rule

Only `status: "published"` activities appear in the public feed.

## Admin Registration Rule

Public registration creates only student accounts and only for `@student.tdmu.edu.vn`.

Admin accounts must be seeded in development or assigned manually in the future database.

## Supabase Phase 2 Foundation

Migration:

- `supabase/migrations/202606060001_phase2_foundation.sql`
- `supabase/migrations/202606060002_public_activity_projection.sql`

Tables:

- `profiles`
- `faculties`
- `organizations`
- `activity_categories`
- `activities`
- `activity_tags`
- `activity_tag_map`
- `source_imports`

Rules:

- Public reads published activities through `public.public_activities`, plus active public metadata.
- Public activity projection excludes audit UUID fields such as `created_by` and `approved_by`.
- Public projection view uses `security_invoker = true` and column-level base table grants for projection fields only.
- Student auth users get a `student` profile only when email ends with `@student.tdmu.edu.vn`.
- Non-student emails do not create student profiles through the auth trigger.
- Admin role is assigned manually by trusted SQL/service-role workflow.
- No saved activities, registrations, check-ins, evidence, training-point records, payment, crawler, or complex RBAC tables are included in this foundation.

Runtime env names:

```txt
NEXT_PUBLIC_SUPABASE_URL=
NEXT_PUBLIC_SUPABASE_ANON_KEY=
```

These names are documented in `.env.example` with empty values only.
