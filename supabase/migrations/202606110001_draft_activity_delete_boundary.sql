-- Restrict activity deletes to safe draft rows only.
-- A draft can be deleted only while it has no student-facing records attached.

create or replace function public.can_delete_draft_activity(
  target_activity_id uuid,
  target_organization_id uuid,
  target_status text
)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select target_status = 'draft'
    and (select public.can_manage_activity(target_organization_id))
    and not exists (
      select 1
      from public.saved_activities
      where saved_activities.activity_id = target_activity_id
    )
    and not exists (
      select 1
      from public.registrations
      where registrations.activity_id = target_activity_id
    )
    and not exists (
      select 1
      from public.participation_evidence
      where participation_evidence.activity_id = target_activity_id
    );
$$;

drop policy if exists "Activity managers can delete activities" on public.activities;
drop policy if exists "Activity managers can delete draft activities" on public.activities;

create policy "Activity managers can delete draft activities"
on public.activities for delete
to authenticated
using ((select public.can_delete_draft_activity(id, organization_id, status)));

comment on function public.can_delete_draft_activity(uuid, uuid, text) is
  'Allows admin/organizer deletion only for draft activities without saved, registration, or participation evidence rows.';
