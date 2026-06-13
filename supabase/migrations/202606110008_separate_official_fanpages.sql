-- Separate official fanpage directory data from organization filter taxonomy.
-- A filter unit can remain "Viện Kỹ thuật Công nghệ" while the public
-- directory can list multiple related pages such as "Tuổi trẻ Viện Kỹ thuật
-- Công nghệ" without polluting the activity organization filter.

create table if not exists public.official_fanpages (
  id uuid primary key default extensions.gen_random_uuid(),
  organization_id uuid references public.organizations(id) on delete set null,
  slug text not null unique,
  name text not null,
  type text not null default 'other',
  fanpage_url text not null,
  avatar_url text,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint official_fanpages_slug_format check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  constraint official_fanpages_type_check check (
    type in ('faculty', 'institute', 'club', 'youth_union', 'association', 'other')
  ),
  constraint official_fanpages_url_check check (fanpage_url ~* '^https?://'),
  constraint official_fanpages_avatar_url_check check (
    avatar_url is null
    or avatar_url ~* '^https?://'
    or avatar_url like '/%'
  )
);

drop trigger if exists official_fanpages_touch_updated_at on public.official_fanpages;

create trigger official_fanpages_touch_updated_at
before update on public.official_fanpages
for each row execute function public.touch_updated_at();

alter table public.official_fanpages enable row level security;

drop policy if exists "Public can read active official fanpages"
  on public.official_fanpages;
drop policy if exists "Admins can manage official fanpages"
  on public.official_fanpages;

create policy "Public can read active official fanpages"
on public.official_fanpages for select
using (is_active);

create policy "Admins can manage official fanpages"
on public.official_fanpages for all
using ((select public.is_admin()))
with check ((select public.is_admin()));

revoke all on table public.official_fanpages from anon, authenticated;

grant select (
  id,
  organization_id,
  slug,
  name,
  type,
  fanpage_url,
  avatar_url,
  is_active
) on table public.official_fanpages to anon, authenticated;

grant insert (
  organization_id,
  slug,
  name,
  type,
  fanpage_url,
  avatar_url,
  is_active
) on table public.official_fanpages to authenticated;

grant update (
  organization_id,
  slug,
  name,
  type,
  fanpage_url,
  avatar_url,
  is_active
) on table public.official_fanpages to authenticated;

-- One-time compatibility import for any fanpage links previously stored on
-- organization taxonomy rows. Safe when there are no rows.
insert into public.official_fanpages (
  organization_id,
  slug,
  name,
  type,
  fanpage_url,
  avatar_url,
  is_active
)
select
  id,
  slug,
  name,
  type,
  fanpage_url,
  avatar_url,
  is_active
from public.organizations
where fanpage_url is not null
  and btrim(fanpage_url) <> ''
on conflict (slug) do update
set organization_id = excluded.organization_id,
    name = excluded.name,
    type = excluded.type,
    fanpage_url = excluded.fanpage_url,
    avatar_url = excluded.avatar_url,
    is_active = excluded.is_active;

comment on table public.official_fanpages is
  'Official public fanpage directory. Separate from activity organization filters so one filter unit can have multiple related pages.';
