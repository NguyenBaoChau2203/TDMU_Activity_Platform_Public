-- Production admin activity CRUD boundary.
-- Uses anon/authenticated Supabase clients with RLS; no service-role runtime path.
-- Organizer support is intentionally organization-scoped and still requires manual profile assignment.

alter table public.profiles
  drop constraint if exists profiles_role_check;

alter table public.profiles
  add constraint profiles_role_check check (role in ('student', 'admin', 'organizer'));

create or replace function public.can_manage_activity(activity_organization_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.profiles
    where id = (select auth.uid())
      and (
        role = 'admin'
        or (
          role = 'organizer'
          and organization_id is not null
          and organization_id = activity_organization_id
        )
      )
  );
$$;

create or replace function public.normalize_activity_publish_state()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if tg_op = 'INSERT' and new.created_by is null then
    new.created_by = auth.uid();
  end if;

  if new.status = 'published' then
    if new.published_at is null then
      new.published_at = now();
    end if;

    if new.approved_by is null then
      new.approved_by = auth.uid();
    end if;
  else
    new.approved_by = null;
    new.published_at = null;
  end if;

  return new;
end;
$$;

drop policy if exists "Admins can manage activities" on public.activities;
drop policy if exists "Activity managers can select activities" on public.activities;
drop policy if exists "Activity managers can insert activities" on public.activities;
drop policy if exists "Activity managers can update activities" on public.activities;
drop policy if exists "Activity managers can delete activities" on public.activities;

create policy "Activity managers can select activities"
on public.activities for select
to authenticated
using ((select public.can_manage_activity(organization_id)));

create policy "Activity managers can insert activities"
on public.activities for insert
to authenticated
with check ((select public.can_manage_activity(organization_id)));

create policy "Activity managers can update activities"
on public.activities for update
to authenticated
using ((select public.can_manage_activity(organization_id)))
with check ((select public.can_manage_activity(organization_id)));

create policy "Activity managers can delete activities"
on public.activities for delete
to authenticated
using ((select public.can_manage_activity(organization_id)));

drop policy if exists "Admins can manage activity tags" on public.activity_tag_map;
drop policy if exists "Activity managers can manage activity tags" on public.activity_tag_map;

create policy "Activity managers can manage activity tags"
on public.activity_tag_map for all
to authenticated
using (
  exists (
    select 1
    from public.activities
    where activities.id = activity_tag_map.activity_id
      and (select public.can_manage_activity(activities.organization_id))
  )
)
with check (
  exists (
    select 1
    from public.activities
    where activities.id = activity_tag_map.activity_id
      and (select public.can_manage_activity(activities.organization_id))
  )
);

comment on function public.can_manage_activity(uuid) is
  'Admin can manage all activities. Organizer can manage only activities for its assigned organization_id. Roles are assigned manually in Supabase, never by public signup.';

comment on table public.activities is
  'Activity records. Public reads use public.public_activities; admin/organizer writes go through authenticated RLS and trigger-managed audit columns.';
