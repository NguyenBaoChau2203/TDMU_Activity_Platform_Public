-- Evidence hardening follow-up.
-- Current product decision: max 5 MB per evidence file and one evidence row
-- per (user_id, activity_id). This migration is additive and intentionally
-- does not delete duplicate evidence rows; duplicates require manual cleanup.

-- ---------------------------------------------------------------------------
-- 1. Tighten the effective file-size limit to 5 MB.
-- ---------------------------------------------------------------------------

alter table public.participation_evidence
  drop constraint if exists participation_evidence_size_bytes_check;

alter table public.participation_evidence
  add constraint participation_evidence_size_bytes_check
  check (size_bytes > 0 and size_bytes <= 5242880);

do $$
begin
  if exists (
    select 1
    from information_schema.tables
    where table_schema = 'storage'
      and table_name = 'buckets'
  ) then
    update storage.buckets
    set
      file_size_limit = 5242880,
      allowed_mime_types = array[
        'image/jpeg',
        'image/png',
        'image/webp',
        'application/pdf'
      ]
    where id = 'participation-evidence';
  end if;
end;
$$;

comment on constraint participation_evidence_size_bytes_check
  on public.participation_evidence is
  'Current evidence file size limit: 5 MB (5242880 bytes).';

-- ---------------------------------------------------------------------------
-- 2. Enforce one evidence row per student/activity without deleting data.
-- ---------------------------------------------------------------------------

do $$
declare
  duplicate_evidence record;
begin
  select user_id, activity_id, count(*) as row_count
  into duplicate_evidence
  from public.participation_evidence
  group by user_id, activity_id
  having count(*) > 1
  limit 1;

  if duplicate_evidence.user_id is not null then
    raise exception
      'Cannot add participation_evidence_one_file_per_user_activity: duplicate participation_evidence rows exist for user_id %, activity_id % (% rows). Perform manual cleanup before rerunning this migration.',
      duplicate_evidence.user_id,
      duplicate_evidence.activity_id,
      duplicate_evidence.row_count
      using errcode = 'check_violation';
  end if;
end;
$$;

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'participation_evidence_one_file_per_user_activity'
  ) then
    alter table public.participation_evidence
      add constraint participation_evidence_one_file_per_user_activity
      unique (user_id, activity_id);
  end if;
end;
$$;

comment on constraint participation_evidence_one_file_per_user_activity
  on public.participation_evidence is
  'Current product rule: one evidence file per student per activity.';

-- ---------------------------------------------------------------------------
-- 3. Allow safe owner replacement by updating the existing evidence row.
-- ---------------------------------------------------------------------------

grant update (storage_path, file_name, mime_type, size_bytes)
  on table public.participation_evidence to authenticated;

drop policy if exists "Students can replace own participation evidence file"
  on public.participation_evidence;

create policy "Students can replace own participation evidence file"
on public.participation_evidence for update
to authenticated
using (user_id = (select auth.uid()))
with check (
  user_id = (select auth.uid())
  and review_status = 'pending'
  and split_part(storage_path, '/', 1) = 'evidence'
  and split_part(storage_path, '/', 2) = user_id::text
  and split_part(storage_path, '/', 3) = activity_id::text
  and mime_type in ('image/jpeg', 'image/png', 'image/webp', 'application/pdf')
  and size_bytes > 0
  and size_bytes <= 5242880
  and exists (
    select 1
    from public.activities
    where activities.id = participation_evidence.activity_id
      and activities.status = 'published'
  )
);

-- File replacement invalidates previous review metadata. RLS WITH CHECK cannot
-- compare OLD vs NEW rows, so this trigger owns the operation split:
-- owners may replace the storage object path, reviewers may change review
-- status. Metadata-only edits are rejected.
create or replace function public.touch_participation_evidence_reviewed_at()
returns trigger
language plpgsql
set search_path = public
as $$
declare
  storage_path_replaced boolean := old.storage_path is distinct from new.storage_path;
  metadata_changed_without_storage_path boolean :=
    old.storage_path is not distinct from new.storage_path
    and (
      old.file_name is distinct from new.file_name
      or old.mime_type is distinct from new.mime_type
      or old.size_bytes is distinct from new.size_bytes
    );
begin
  if metadata_changed_without_storage_path then
    raise exception 'Evidence metadata changes require a storage_path replacement.'
      using errcode = 'insufficient_privilege';
  end if;

  if storage_path_replaced then
    if old.user_id is distinct from (select auth.uid()) then
      raise exception 'Only the evidence owner can replace evidence storage paths.'
        using errcode = 'insufficient_privilege';
    end if;

    new.review_status = 'pending';
    new.reviewed_at = null;
    return new;
  end if;

  if old.review_status is distinct from new.review_status then
    if not (select public.can_review_participation_evidence(old.id)) then
      raise exception 'Only a reviewer can change participation evidence review status without replacing file metadata.'
        using errcode = 'insufficient_privilege';
    end if;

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

create or replace function public.clear_participation_evidence_review_note_on_file_replace()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if old.storage_path is distinct from new.storage_path then
    delete from public.participation_evidence_review_notes
    where evidence_id = new.id;
  end if;

  return new;
end;
$$;

drop trigger if exists participation_evidence_clear_review_note_on_file_replace
  on public.participation_evidence;
create trigger participation_evidence_clear_review_note_on_file_replace
after update of storage_path
on public.participation_evidence
for each row execute function public.clear_participation_evidence_review_note_on_file_replace();
