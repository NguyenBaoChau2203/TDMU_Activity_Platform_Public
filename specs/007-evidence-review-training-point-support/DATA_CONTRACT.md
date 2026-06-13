# Data Contract - Evidence Review

Trang thai: IMPLEMENTATION-COMPLETE at approved small scope (2026-06-08).

## participation_evidence additions

Additive migration tren bang Phase 6 `public.participation_evidence`:

```sql
alter table public.participation_evidence
  add column review_status text not null default 'pending'
    check (review_status in ('pending', 'accepted', 'rejected')),
  add column reviewed_at timestamptz;
```

Quy tac:

- Existing rows default `review_status = 'pending'`.
- `reviewed_at` cap nhat khi reviewer thuc hien review action.
- Reviewer chi duoc update `review_status`; `reviewed_at` do trigger cap nhat.
- Khong update file/evidence goc: `user_id`, `activity_id`, `storage_path`, `file_name`, `mime_type`, `size_bytes`, `created_at`.
- Student duoc select own rows va thay `review_status`, `reviewed_at`.

## participation_evidence_review_notes

Bang moi luu note noi bo va reviewer audit. Student khong co policy doc bang nay.

```sql
create table public.participation_evidence_review_notes (
  evidence_id uuid primary key
    references public.participation_evidence(id) on delete cascade,
  review_note_internal text,
  reviewed_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
```

Quy tac:

- Mot evidence co toi da mot row note noi bo.
- `review_note_internal` la ghi chu noi bo cho reviewer, khong hien cho student.
- `reviewed_by` lay tu server session, khong tin client.
- Row bi xoa cascade neu student xoa evidence cua chinh minh.
- Khong luu diem tham khao, khong luu diem chinh thuc, khong export.

## RLS / Grants

### Student

- `participation_evidence`: select/insert/delete own-row nhu Phase 6.
- Student thay cac cot an toan: file metadata, `review_status`, `reviewed_at`.
- Student khong co update policy tren review fields.
- Student khong co select/insert/update/delete tren `participation_evidence_review_notes`.

### Reviewer

Reviewer la authenticated profile thoa:

```sql
public.can_manage_activity(activity.organization_id)
```

Trong do:

- `admin`: all activities.
- `organizer`: activities thuoc `profiles.organization_id`.

Reviewer duoc:

- Select evidence rows cua activities trong scope.
- Update chi cac cot review metadata tren `participation_evidence`.
- Select/insert/update internal note rows cua evidence trong scope.
- Tao signed URL doc file storage trong scope.

Reviewer khong duoc:

- Insert evidence thay student.
- Delete evidence/file cua student.
- Update storage path, file name, MIME, size, user, activity.
- Dung service-role key trong runtime.

### Storage

Bucket van la private `participation-evidence`.

Policy Phase 7 them read-only cho reviewer:

- Owner student tiep tuc read/write/delete path `evidence/{own_user_id}/...`.
- Reviewer duoc `select` object neu object `name` khop `participation_evidence.storage_path` va evidence activity nam trong scope `can_manage_activity`.
- Reviewer khong duoc insert/update/delete object.
- Signed URL TTL tiep tuc 300 giay.

## TypeScript types

```ts
type EvidenceReviewStatus = "pending" | "accepted" | "rejected";

type ParticipationEvidence = {
  id: string;
  userId: string;
  activityId: string;
  storagePath: string;
  fileName: string;
  mimeType: EvidenceMimeType;
  sizeBytes: number;
  createdAt: string;
  reviewStatus: EvidenceReviewStatus;
  reviewedAt?: string;
};

type ReviewerEvidence = ParticipationEvidence & {
  activityTitle: string;
  activitySlug: string;
  organizationName: string;
  studentEmail: string;
  studentDisplayName?: string;
  reviewNoteInternal?: string;
};
```

## Server actions / loaders

- `listEvidenceForReview(filters)`: reviewer-only; returns rows in allowed activity scope.
- `getReviewerEvidenceSignedUrl(evidenceId)`: reviewer-only; returns signed URL for scoped evidence.
- `updateEvidenceReview(input)`: reviewer-only; updates status and upserts internal note.
- Existing student `listMyEvidence(activityId)` returns safe review status fields only.

## Constraints

- `review_status` values: `pending`, `accepted`, `rejected`.
- Internal note length should be limited at app layer to 1000 chars.
- No reference-point column, no official-score table, no export table, no training-point ledger.
