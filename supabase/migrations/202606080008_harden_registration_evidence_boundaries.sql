-- Phase 6/7 hardening after full product audit.
-- Scope: reduce direct-client tampering surface for registration timestamps
-- and bind participation_evidence metadata paths to their owner/activity.
-- Non-scope: new product workflows, official attendance, QR/check-in, scoring.

-- ---------------------------------------------------------------------------
-- 1. Registrations: app/client may update status only; timestamps are trigger-set.
-- ---------------------------------------------------------------------------

revoke update on table public.registrations from authenticated;
revoke update (status, cancelled_at, attended_at)
  on table public.registrations from authenticated;
grant update (status)
  on table public.registrations to authenticated;

create or replace function public.registrations_transition_guard()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.id is distinct from old.id
    or new.user_id is distinct from old.user_id
    or new.activity_id is distinct from old.activity_id
    or new.registered_at is distinct from old.registered_at then
    raise exception 'Registration immutable columns cannot be changed';
  end if;

  if old.status = new.status then
    if new.cancelled_at is distinct from old.cancelled_at
      or new.attended_at is distinct from old.attended_at then
      raise exception 'Registration timestamps are managed by status transitions';
    end if;

    return new;
  end if;

  if old.status = 'registered' and new.status = 'cancelled' then
    new.cancelled_at = now();
    new.attended_at = null;
    return new;
  end if;

  if old.status = 'registered' and new.status = 'attended' then
    new.attended_at = now();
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

    new.cancelled_at = null;
    new.attended_at = null;
    return new;
  end if;

  raise exception 'Invalid registration status transition: % -> %', old.status, new.status;
end;
$$;

comment on function public.registrations_transition_guard() is
  'Enforces Phase 6 student-owned registration status transitions. Timestamp fields are trigger-managed so direct clients cannot tamper cancelled_at/attended_at.';

-- ---------------------------------------------------------------------------
-- 2. Evidence metadata: storage_path must match evidence/{user}/{activity}/file.
-- ---------------------------------------------------------------------------

do $$
begin
  if not exists (
    select 1
    from pg_constraint
    where conname = 'participation_evidence_storage_path_scope_check'
  ) then
    alter table public.participation_evidence
      add constraint participation_evidence_storage_path_scope_check
      check (
        split_part(storage_path, '/', 1) = 'evidence'
        and split_part(storage_path, '/', 2) = user_id::text
        and split_part(storage_path, '/', 3) = activity_id::text
        and split_part(storage_path, '/', 4) <> ''
        and storage_path !~ '(^|/)\.\.(/|$)'
      ) not valid;
  end if;
end;
$$;

comment on constraint participation_evidence_storage_path_scope_check
  on public.participation_evidence is
  'Ensures evidence metadata cannot point reviewers at a storage object outside evidence/{user_id}/{activity_id}/...';
