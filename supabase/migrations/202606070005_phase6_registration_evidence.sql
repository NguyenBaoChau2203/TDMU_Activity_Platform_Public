-- Phase 6 chặng 1 – Registration & Participation Evidence DB schema + RLS.
-- Scope: registrations (student own-row), participation_evidence (student own-row),
--        storage bucket participation-evidence (owner-only path policy).
-- Non-scope: UI, server actions, QR/check-in, admin evidence review,
--            official attendance, training-point calculation, service-role runtime.
-- Additive only; does not alter any Phase 2/Phase 5 table or policy.

-- ---------------------------------------------------------------------------
-- 1. registrations
-- ---------------------------------------------------------------------------

create table public.registrations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  activity_id uuid not null references public.activities(id) on delete cascade,
  status text not null default 'registered'
    check (status in ('registered', 'cancelled', 'attended')),
  registered_at timestamptz not null default now(),
  cancelled_at timestamptz,
  attended_at timestamptz,
  unique (user_id, activity_id)
);

create index registrations_user_id_idx         on public.registrations(user_id);
create index registrations_activity_id_idx     on public.registrations(activity_id);
create index registrations_user_status_idx     on public.registrations(user_id, status);
create index registrations_user_registered_at_idx
  on public.registrations(user_id, registered_at desc);

alter table public.registrations enable row level security;

-- Revoke all broad grants first; grant only what each role needs.
revoke all on table public.registrations from anon, authenticated;

-- authenticated (student/admin): select own + insert + update own
grant select  (id, user_id, activity_id, status, registered_at, cancelled_at, attended_at)
  on table public.registrations to authenticated;
grant insert  (user_id, activity_id)
  on table public.registrations to authenticated;
grant update  (status, cancelled_at, attended_at)
  on table public.registrations to authenticated;
-- No delete grant: students update to 'cancelled', never hard delete.

-- ---------- RLS policies for registrations ----------

-- anon: no access at all (no policy = deny by default under RLS).

-- Student select: own rows only.
create policy "Students can read own registrations"
on public.registrations for select
to authenticated
using (user_id = (select auth.uid()));

-- Student insert: own user_id, activity must be published and registration open.
-- Server action also validates; DB constraint is the second line of defense.
create policy "Students can register for published open activities"
on public.registrations for insert
to authenticated
with check (
  user_id = (select auth.uid())
  and exists (
    select 1
    from public.activities
    where activities.id = registrations.activity_id
      and activities.status = 'published'
      and (
        activities.registration_deadline is null
        or activities.registration_deadline > now()
      )
  )
);

-- Student update: own rows only; can change status and timestamps.
-- Transitions allowed: registered -> cancelled, registered -> attended,
--                      cancelled -> registered (re-register when still open).
-- No hard delete; cancellation is status update.
create policy "Students can update own registration status"
on public.registrations for update
to authenticated
using  (user_id = (select auth.uid()))
with check (user_id = (select auth.uid()));

-- No admin policy for Phase 6; admins do not view registration lists.

-- ---------- Trigger: enforce allowed status transitions + re-register guard ----------

create or replace function public.registrations_transition_guard()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if old.status = new.status then
    return new;
  end if;

  if old.status = 'registered' and new.status in ('cancelled', 'attended') then
    return new;
  end if;

  if old.status = 'cancelled' and new.status = 'registered' then
    if not exists (
      select 1
      from public.activities
      where activities.id = new.activity_id
        and activities.status = 'published'
        and (
          activities.registration_deadline is null
          or activities.registration_deadline > now()
        )
    ) then
      raise exception 'Cannot re-register: activity is not published or registration deadline has passed';
    end if;
    return new;
  end if;

  raise exception 'Invalid registration status transition: % -> %', old.status, new.status;
end;
$$;

create trigger registrations_transition_guard
before update on public.registrations
for each row execute function public.registrations_transition_guard();

comment on table public.registrations is
  'Phase 6 student activity registrations. One row per (student, activity). '
  'Cancel is status=cancelled update, not hard delete. '
  'attended is a personal self-mark flag, not official attendance. '
  'Rows are private to the authenticated profile owner through RLS; '
  'app runtime uses anon/session clients only, no service-role key.';

-- ---------------------------------------------------------------------------
-- 2. participation_evidence
-- ---------------------------------------------------------------------------

create table public.participation_evidence (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.profiles(id) on delete cascade,
  activity_id uuid not null references public.activities(id) on delete cascade,
  storage_path text not null,
  file_name text not null,
  mime_type text not null
    check (mime_type in (
      'image/jpeg', 'image/png', 'image/webp', 'application/pdf'
    )),
  size_bytes integer not null check (size_bytes > 0 and size_bytes <= 2097152),
  created_at timestamptz not null default now()
);

create index participation_evidence_user_id_idx
  on public.participation_evidence(user_id);
create index participation_evidence_activity_id_idx
  on public.participation_evidence(activity_id);
create index participation_evidence_user_activity_idx
  on public.participation_evidence(user_id, activity_id);

alter table public.participation_evidence enable row level security;

revoke all on table public.participation_evidence from anon, authenticated;

grant select  (id, user_id, activity_id, storage_path, file_name, mime_type, size_bytes, created_at)
  on table public.participation_evidence to authenticated;
grant insert  (user_id, activity_id, storage_path, file_name, mime_type, size_bytes)
  on table public.participation_evidence to authenticated;
grant delete  on table public.participation_evidence to authenticated;

-- ---------- RLS policies for participation_evidence ----------

-- anon: no access.

-- Student select: own rows only.
create policy "Students can read own participation evidence"
on public.participation_evidence for select
to authenticated
using (user_id = (select auth.uid()));

-- Student insert: own user_id, activity must be published.
-- No requirement that student has already registered for the activity.
create policy "Students can insert own participation evidence"
on public.participation_evidence for insert
to authenticated
with check (
  user_id = (select auth.uid())
  and exists (
    select 1
    from public.activities
    where activities.id = participation_evidence.activity_id
      and activities.status = 'published'
  )
);

-- Student delete: own rows only.
-- Server action must also delete the storage object before removing the metadata row.
create policy "Students can delete own participation evidence"
on public.participation_evidence for delete
to authenticated
using (user_id = (select auth.uid()));

-- No admin policy for Phase 6; admins do not review evidence.

comment on table public.participation_evidence is
  'Phase 6 participation evidence metadata. File content lives in the private '
  'Supabase Storage bucket participation-evidence; only metadata is stored here. '
  'storage_path follows the pattern evidence/{user_id}/{activity_id}/{uuid}-{safe_filename}. '
  'Limits enforced in server action: 2 MB/file, 3 files/user/activity, 100 MB/user. '
  'MIME allowed: image/jpeg, image/png, image/webp, application/pdf. No video. '
  'Rows are private to the authenticated profile owner through RLS; '
  'no service-role key is used at runtime.';

-- ---------------------------------------------------------------------------
-- 3. Supabase Storage bucket policy (DDL notation for local migration record).
--    The actual bucket is created via Supabase dashboard or `supabase storage`
--    CLI. This block documents the intended policy as a migration comment and
--    inserts into storage.buckets / storage.policies if the local schema has
--    those tables (Supabase local dev environment).
-- ---------------------------------------------------------------------------

do $$
begin
  -- Create the private bucket if it does not already exist.
  -- In the local Supabase stack this table is managed by the storage service.
  if exists (
    select 1 from information_schema.tables
    where table_schema = 'storage' and table_name = 'buckets'
  ) then
    insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
    values (
      'participation-evidence',
      'participation-evidence',
      false,                         -- private; no public URL
      2097152,                       -- 2 MB per file
      array['image/jpeg','image/png','image/webp','application/pdf']
    )
    on conflict (id) do update
      set
        public = false,
        file_size_limit = 2097152,
        allowed_mime_types = array['image/jpeg','image/png','image/webp','application/pdf'];
  end if;
end;
$$;

-- Storage RLS policies (applied when the storage schema is present).
-- Path convention: evidence/{user_id}/{activity_id}/{uuid}-{safe_filename}
-- Owner is determined by matching the first segment after "evidence/" to auth.uid().

do $$
begin
  if exists (
    select 1 from information_schema.tables
    where table_schema = 'storage' and table_name = 'objects'
  ) then
    -- Enable RLS on storage.objects if not already enabled.
    -- (Supabase local stack enables this by default; guard against double-enable.)
    perform 1; -- placeholder; Supabase local enables RLS on storage.objects automatically.

    -- SELECT (download): owner only.
    if not exists (
      select 1 from pg_policies
      where schemaname = 'storage'
        and tablename  = 'objects'
        and policyname = 'Evidence owner can read own files'
    ) then
      execute $policy$
        create policy "Evidence owner can read own files"
        on storage.objects for select
        to authenticated
        using (
          bucket_id = 'participation-evidence'
          and (storage.foldername(name))[1] = 'evidence'
          and (storage.foldername(name))[2] = (select auth.uid()::text)
        )
      $policy$;
    end if;

    -- INSERT (upload): owner only.
    if not exists (
      select 1 from pg_policies
      where schemaname = 'storage'
        and tablename  = 'objects'
        and policyname = 'Evidence owner can upload own files'
    ) then
      execute $policy$
        create policy "Evidence owner can upload own files"
        on storage.objects for insert
        to authenticated
        with check (
          bucket_id = 'participation-evidence'
          and (storage.foldername(name))[1] = 'evidence'
          and (storage.foldername(name))[2] = (select auth.uid()::text)
        )
      $policy$;
    end if;

    -- DELETE: owner only.
    if not exists (
      select 1 from pg_policies
      where schemaname = 'storage'
        and tablename  = 'objects'
        and policyname = 'Evidence owner can delete own files'
    ) then
      execute $policy$
        create policy "Evidence owner can delete own files"
        on storage.objects for delete
        to authenticated
        using (
          bucket_id = 'participation-evidence'
          and (storage.foldername(name))[1] = 'evidence'
          and (storage.foldername(name))[2] = (select auth.uid()::text)
        )
      $policy$;
    end if;

  end if;
end;
$$;
