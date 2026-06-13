# Data Contract

## SourceImport

Chỉ dùng local prototype trong Phase 3. Khi chuyển Supabase, table `source_imports` phải có RLS admin-only.

```ts
type SourceImport = {
  id: string;
  activityId?: string;
  sourceUrl?: string;
  sourceType: "manual" | "facebook" | "website" | "google_form" | "other";
  rawText: string;
  parsedData: AssistedImportSuggestion;
  status: "draft" | "parsed" | "reviewed" | "converted" | "rejected";
  reviewNotes?: string;
  createdAt: string;
  reviewedAt?: string;
};
```

## AssistedImportInput

```ts
type AssistedImportInput = {
  rawText: string;
  sourceUrl?: string;
};
```

## AssistedImportSuggestion

```ts
type AssistedImportSuggestion = {
  title?: string;
  summary?: string;
  description?: string;
  organizationId?: string;
  organizationHint?: string;
  facultyId?: string;
  facultyHint?: string;
  categoryId: string;
  tagIds: string[];
  startTime?: string;
  endTime?: string;
  registrationDeadline?: string;
  location?: string;
  mode: "online" | "offline" | "hybrid";
  registrationUrl?: string;
  sourceUrl?: string;
  reviewNotes: string[];
  warnings: string[];
  confidence: "low" | "medium" | "high";
};
```

## Activity Creation Rule

Suggestion có thể được chuyển thành `Activity` sau khi admin review:

```ts
type ActivityStatusForImportSave = "draft" | "pending";
```

Required fields before saving:

- `title`
- `organizationId`
- `categoryId`
- `startTime`
- `description`
- `status`

If parser cannot provide a required field, UI must keep it editable and show warning. Admin must fill required fields before save.

## Privacy Rule

Public activity contract may expose:

- reviewed activity fields
- reviewed `sourceUrl`
- reviewed `registrationUrl`

Public activity contract must not expose:

- `rawText`
- parser warnings
- private review notes
- source import record ID unless explicitly reviewed as safe later
- audit/admin IDs

## Training Point Boundary

If raw text mentions điểm rèn luyện, tập huấn, minh chứng, hoặc điểm cộng:

- Do not create official score fields.
- Do not render public official score UI.
- Store at most a private review note in local source import state.
