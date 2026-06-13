-- Public activity projection for Phase 2 runtime foundation.
-- Exposes only published activity fields safe for anonymous feed reads.
-- Keeps audit UUIDs such as created_by and approved_by off the public surface.

create or replace view public.public_activities
with (security_barrier = true, security_invoker = true)
as
select
  id,
  slug,
  title,
  summary,
  description,
  organization_id,
  category_id,
  faculty_id,
  start_time,
  end_time,
  registration_deadline,
  location,
  mode,
  registration_url,
  source_url,
  source_type,
  poster_url,
  status,
  published_at,
  created_at,
  updated_at
from public.activities
where status = 'published';

revoke all on table public.public_activities from anon, authenticated;
grant select on table public.public_activities to anon, authenticated;

revoke all on table public.activities from anon;
revoke all on table public.activities from authenticated;

grant select (
  id,
  slug,
  title,
  summary,
  description,
  organization_id,
  category_id,
  faculty_id,
  start_time,
  end_time,
  registration_deadline,
  location,
  mode,
  registration_url,
  source_url,
  source_type,
  poster_url,
  status,
  published_at,
  created_at,
  updated_at
) on table public.activities to anon, authenticated;

grant insert (
  id,
  slug,
  title,
  summary,
  description,
  organization_id,
  category_id,
  faculty_id,
  start_time,
  end_time,
  registration_deadline,
  location,
  mode,
  registration_url,
  source_url,
  source_type,
  poster_url,
  status,
  published_at
) on table public.activities to authenticated;

grant update (
  slug,
  title,
  summary,
  description,
  organization_id,
  category_id,
  faculty_id,
  start_time,
  end_time,
  registration_deadline,
  location,
  mode,
  registration_url,
  source_url,
  source_type,
  poster_url,
  status,
  published_at
) on table public.activities to authenticated;

grant delete on table public.activities to authenticated;

drop policy if exists "Public can read published activities" on public.activities;
create policy "Public can read published activities"
on public.activities for select
to anon, authenticated
using (status = 'published');

comment on view public.public_activities is
  'Published activity projection for public feeds. Excludes activity audit UUIDs such as created_by and approved_by.';
