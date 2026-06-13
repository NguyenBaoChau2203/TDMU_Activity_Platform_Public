-- Phase 7 - Evidence review support.
-- Scope: reviewer read/update of review metadata for Phase 6 evidence,
--        internal reviewer notes, and read-only reviewer storage access.
-- Non-scope: QR/check-in, official attendance, official training-point scoring,
--            reference point display, exports, service-role runtime,
--            or reviewer mutation of evidence files.
-- Additive only; does not alter or remove Phase 6 evidence file metadata.

-- ---------------------------------------------------------------------------
-- 1. Safe review fields visible to the evidence owner.
-- ---------------------------------------------------------------------------

alter table public.participation_evidence
  add column if not exists review_status text not null default 'pending',
  add column if not exists reviewed_at timestamptz;

do $$
begin
  if not exists (
    select 1 from pg_constraint
    where conname = 'participation_evidence_review_status_check'
  ) then
    alter table public.participation_evidence
      add constraint participation_evidence_review_status_check
      check (review_status in ('pending', 'accepted', 'rejected'));
  end if;

end;
$$;

create index if not exists participation_evidence_review_status_idx
  on public.participation_evidence(review_status);
create index if not exists participation_evidence_activity_review_idx
  on public.participation_evidence(activity_id, review_status);

grant select (review_status, reviewed_at)
  on table public.participation_evidence to authenticated;
grant update (review_status)
  on table public.participation_evidence to authenticated;

create or replace function public.touch_participation_evidence_reviewed_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if old.review_status is distinct from new.review_status then
    new.reviewed_at = now();
  end if;

  return new;
end;
$$;

drop trigger if exists participation_evidence_touch_reviewed_at
  on public.participation_evidence;
create trigger participation_evidence_touch_reviewed_at
before update on public.participation_evidence
for each row execute function public.touch_participation_evidence_reviewed_at();

-- ---------------------------------------------------------------------------
-- 2. Reviewer-scope helper.
-- ---------------------------------------------------------------------------

create or replace function public.can_review_participation_evidence(evidence_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.participation_evidence pe
    join public.activities a on a.id = pe.activity_id
    where pe.id = evidence_id
      and public.can_manage_activity(a.organization_id)
  );
$$;

revoke all on function public.can_review_participation_evidence(uuid) from public;
grant execute on function public.can_review_participation_evidence(uuid) to authenticated;

comment on function public.can_review_participation_evidence(uuid) is
  'Phase 7 reviewer boundary for participation evidence. Admin can review all; organizer can review only evidence for activities in its assigned organization. Uses auth.uid() through can_manage_activity and never service-role runtime.';

-- Reviewer read/update policies for safe review metadata only.
drop policy if exists "Reviewers can read managed participation evidence"
  on public.participation_evidence;
drop policy if exists "Reviewers can update managed participation evidence review"
  on public.participation_evidence;

create policy "Reviewers can read managed participation evidence"
on public.participation_evidence for select
to authenticated
using ((select public.can_review_participation_evidence(id)));

create policy "Reviewers can update managed participation evidence review"
on public.participation_evidence for update
to authenticated
using ((select public.can_review_participation_evidence(id)))
with check ((select public.can_review_participation_evidence(id)));

-- Minimal profile read needed for reviewer lists. This does not grant broad
-- profile access; it only exposes a profile when that student has evidence on
-- an activity the reviewer can manage.
grant select (id, email, display_name)
  on table public.profiles to authenticated;

drop policy if exists "Reviewers can read profiles for managed evidence"
  on public.profiles;

create policy "Reviewers can read profiles for managed evidence"
on public.profiles for select
to authenticated
using (
  exists (
    select 1
    from public.participation_evidence pe
    join public.activities a on a.id = pe.activity_id
    where pe.user_id = profiles.id
      and public.can_manage_activity(a.organization_id)
  )
);

-- ---------------------------------------------------------------------------
-- 3. Internal review notes (not student-readable).
-- ---------------------------------------------------------------------------

create table if not exists public.participation_evidence_review_notes (
  evidence_id uuid primary key
    references public.participation_evidence(id) on delete cascade,
  review_note_internal text,
  reviewed_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint participation_evidence_review_notes_length_check
    check (review_note_internal is null or char_length(review_note_internal) <= 1000)
);

alter table public.participation_evidence_review_notes enable row level security;

revoke all on table public.participation_evidence_review_notes from anon, authenticated;
grant select (evidence_id, review_note_internal, reviewed_by, created_at, updated_at)
  on table public.participation_evidence_review_notes to authenticated;
grant insert (evidence_id, review_note_internal)
  on table public.participation_evidence_review_notes to authenticated;
grant update (review_note_internal)
  on table public.participation_evidence_review_notes to authenticated;

create or replace function public.set_participation_evidence_review_note_audit()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if tg_op = 'INSERT' and new.created_at is null then
    new.created_at = now();
  end if;

  new.reviewed_by = auth.uid();
  new.updated_at = now();
  return new;
end;
$$;

drop trigger if exists participation_evidence_review_notes_set_audit
  on public.participation_evidence_review_notes;
create trigger participation_evidence_review_notes_set_audit
before insert or update on public.participation_evidence_review_notes
for each row execute function public.set_participation_evidence_review_note_audit();

drop policy if exists "Reviewers can read managed evidence review notes"
  on public.participation_evidence_review_notes;
drop policy if exists "Reviewers can insert managed evidence review notes"
  on public.participation_evidence_review_notes;
drop policy if exists "Reviewers can update managed evidence review notes"
  on public.participation_evidence_review_notes;

create policy "Reviewers can read managed evidence review notes"
on public.participation_evidence_review_notes for select
to authenticated
using ((select public.can_review_participation_evidence(evidence_id)));

create policy "Reviewers can insert managed evidence review notes"
on public.participation_evidence_review_notes for insert
to authenticated
with check ((select public.can_review_participation_evidence(evidence_id)));

create policy "Reviewers can update managed evidence review notes"
on public.participation_evidence_review_notes for update
to authenticated
using ((select public.can_review_participation_evidence(evidence_id)))
with check ((select public.can_review_participation_evidence(evidence_id)));

comment on table public.participation_evidence_review_notes is
  'Phase 7 internal reviewer notes for participation evidence. Students do not have RLS policies on this table. Notes support evidence review only and are not official training-point records.';

-- ---------------------------------------------------------------------------
-- 4. Storage read policy for reviewers.
-- ---------------------------------------------------------------------------

do $$
begin
  if exists (
    select 1 from information_schema.tables
    where table_schema = 'storage' and table_name = 'objects'
  ) then
    if not exists (
      select 1 from pg_policies
      where schemaname = 'storage'
        and tablename  = 'objects'
        and policyname = 'Evidence reviewers can read managed files'
    ) then
      execute $policy$
        create policy "Evidence reviewers can read managed files"
        on storage.objects for select
        to authenticated
        using (
          bucket_id = 'participation-evidence'
          and exists (
            select 1
            from public.participation_evidence pe
            where pe.storage_path = storage.objects.name
              and (select public.can_review_participation_evidence(pe.id))
          )
        )
      $policy$;
    end if;
  end if;
end;
$$;

comment on column public.participation_evidence.review_status is
  'Phase 7 review status: pending, accepted, or rejected. Support-only, not official attendance or scoring.';
comment on column public.participation_evidence.reviewed_at is
  'Timestamp of the latest review metadata change, maintained by trigger.';
