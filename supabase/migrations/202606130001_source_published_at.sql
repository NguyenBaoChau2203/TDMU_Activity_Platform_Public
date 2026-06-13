-- Spec 010: Source Published At Sorting.
-- Adds optional source_published_at timestamptz to activities.
-- Admin enters this field manually when importing from an external source (e.g. fanpage).
-- Public feed will sort by source_published_at desc nulls last, then created_at desc.
-- Non-scope: no crawler, no Facebook API, no auto-sync, no AI.

alter table public.activities
  add column if not exists source_published_at timestamptz;

comment on column public.activities.source_published_at is
  'Optional: date/time the activity was originally published at its source (e.g. fanpage post date). Admin-entered manually. Null when unknown. Used for public feed sort order.';

-- Partial index for sorting published activities efficiently with the new column.
create index if not exists activities_source_published_at_idx
  on public.activities (source_published_at desc nulls last)
  where status = 'published';

-- Recreate view to include the new column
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
  updated_at,
  source_published_at
from public.activities
where status = 'published';

-- Re-apply view grants
revoke all on table public.public_activities from anon, authenticated;
grant select on table public.public_activities to anon, authenticated;

-- Add minimal column-level grants on activities
grant select (source_published_at) on table public.activities to anon, authenticated;
grant insert (source_published_at) on table public.activities to authenticated;
grant update (source_published_at) on table public.activities to authenticated;
