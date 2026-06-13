-- Phase 5 saved activities.
-- Scope: authenticated students/admins/organizers can save and unsave published activities for their own profile.
-- Non-scope: registration, QR check-in, evidence, training-point records, notifications, crawler, AI recommendation.

create table public.saved_activities (
  user_id uuid not null references public.profiles(id) on delete cascade,
  activity_id uuid not null references public.activities(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, activity_id)
);

create index saved_activities_activity_id_idx on public.saved_activities(activity_id);
create index saved_activities_user_created_at_idx on public.saved_activities(user_id, created_at desc);

alter table public.saved_activities enable row level security;

revoke all on table public.saved_activities from anon, authenticated;

grant select (user_id, activity_id, created_at) on table public.saved_activities to authenticated;
grant insert (user_id, activity_id) on table public.saved_activities to authenticated;
grant delete on table public.saved_activities to authenticated;

create policy "Users can read own saved activities"
on public.saved_activities for select
to authenticated
using (user_id = (select auth.uid()));

create policy "Users can insert own saved activities"
on public.saved_activities for insert
to authenticated
with check (
  user_id = (select auth.uid())
  and exists (
    select 1
    from public.activities
    where activities.id = saved_activities.activity_id
      and activities.status = 'published'
  )
);

create policy "Users can delete own saved activities"
on public.saved_activities for delete
to authenticated
using (user_id = (select auth.uid()));

comment on table public.saved_activities is
  'Phase 5 saved activities. Rows are private to the authenticated profile owner through RLS; app runtime uses anon/session clients only.';
