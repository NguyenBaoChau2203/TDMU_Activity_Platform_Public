-- Phase 2 foundation for TDMU Activity Platform.
-- Scope: Auth profile foundation, activity publishing data, source tracking, and RLS.
-- Non-scope: crawler, QR check-in, evidence, training-point records, payment, mobile app, complex RBAC.

create extension if not exists pgcrypto with schema extensions;

create table public.faculties (
  id uuid primary key default extensions.gen_random_uuid(),
  slug text not null unique,
  name text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint faculties_slug_format check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$')
);

create table public.organizations (
  id uuid primary key default extensions.gen_random_uuid(),
  faculty_id uuid references public.faculties(id) on delete set null,
  slug text not null unique,
  name text not null,
  type text not null default 'other',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint organizations_slug_format check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  constraint organizations_type_check check (
    type in ('faculty', 'institute', 'club', 'youth_union', 'association', 'other')
  )
);

create table public.activity_categories (
  id uuid primary key default extensions.gen_random_uuid(),
  slug text not null unique,
  name text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint activity_categories_slug_format check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$')
);

create table public.activity_tags (
  id uuid primary key default extensions.gen_random_uuid(),
  slug text not null unique,
  name text not null,
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint activity_tags_slug_format check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$')
);

create or replace function public.is_student_email(email text)
returns boolean
language sql
immutable
set search_path = public
as $$
  select right(lower(coalesce(email, '')), length('@student.tdmu.edu.vn')) = '@student.tdmu.edu.vn';
$$;

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  email text not null unique,
  display_name text,
  student_code text,
  role text not null default 'student',
  faculty_id uuid references public.faculties(id) on delete set null,
  organization_id uuid references public.organizations(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint profiles_email_lowercase check (email = lower(email)),
  constraint profiles_role_check check (role in ('student', 'admin')),
  constraint profiles_student_email_check check (
    role <> 'student' or public.is_student_email(email)
  )
);

create table public.activities (
  id uuid primary key default extensions.gen_random_uuid(),
  slug text not null unique,
  title text not null,
  summary text,
  description text not null,
  organization_id uuid not null references public.organizations(id) on delete restrict,
  category_id uuid not null references public.activity_categories(id) on delete restrict,
  faculty_id uuid references public.faculties(id) on delete set null,
  start_time timestamptz not null,
  end_time timestamptz,
  registration_deadline timestamptz,
  location text,
  mode text not null default 'offline',
  registration_url text,
  source_url text,
  source_type text not null default 'manual',
  poster_url text,
  status text not null default 'draft',
  created_by uuid references public.profiles(id) on delete set null,
  approved_by uuid references public.profiles(id) on delete set null,
  published_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint activities_slug_format check (slug ~ '^[a-z0-9]+(?:-[a-z0-9]+)*$'),
  constraint activities_mode_check check (mode in ('online', 'offline', 'hybrid')),
  constraint activities_status_check check (status in ('draft', 'pending', 'published', 'expired')),
  constraint activities_source_type_check check (source_type in ('manual', 'facebook', 'website', 'google_form', 'other')),
  constraint activities_time_order_check check (end_time is null or end_time >= start_time),
  constraint activities_published_at_check check (status <> 'published' or published_at is not null)
);

create table public.activity_tag_map (
  activity_id uuid not null references public.activities(id) on delete cascade,
  tag_id uuid not null references public.activity_tags(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (activity_id, tag_id)
);

create table public.source_imports (
  id uuid primary key default extensions.gen_random_uuid(),
  activity_id uuid references public.activities(id) on delete set null,
  source_url text,
  source_type text not null default 'manual',
  raw_text text,
  parsed_data jsonb,
  status text not null default 'draft',
  review_notes text,
  created_by uuid references public.profiles(id) on delete set null,
  reviewed_by uuid references public.profiles(id) on delete set null,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz,
  constraint source_imports_source_type_check check (source_type in ('manual', 'facebook', 'website', 'google_form', 'other')),
  constraint source_imports_status_check check (status in ('draft', 'parsed', 'reviewed', 'converted', 'rejected'))
);

create index organizations_faculty_id_idx on public.organizations(faculty_id);
create index profiles_role_idx on public.profiles(role);
create index profiles_faculty_id_idx on public.profiles(faculty_id);
create index activities_status_start_time_idx on public.activities(status, start_time);
create index activities_published_idx on public.activities(start_time) where status = 'published';
create index activities_organization_id_idx on public.activities(organization_id);
create index activities_category_id_idx on public.activities(category_id);
create index activities_faculty_id_idx on public.activities(faculty_id);
create index activity_tag_map_tag_id_idx on public.activity_tag_map(tag_id);
create index source_imports_activity_id_idx on public.source_imports(activity_id);
create index source_imports_status_idx on public.source_imports(status);

create or replace function public.is_admin()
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
      and role = 'admin'
  );
$$;

create or replace function public.touch_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create or replace function public.normalize_activity_publish_state()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if new.status = 'published' and new.published_at is null then
    new.published_at = now();
  end if;

  if new.status <> 'published' then
    new.approved_by = null;
    new.published_at = null;
  end if;

  return new;
end;
$$;

create or replace function public.handle_new_auth_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if public.is_student_email(new.email) then
    insert into public.profiles (id, email, display_name, role)
    values (
      new.id,
      lower(new.email),
      coalesce(new.raw_user_meta_data->>'display_name', split_part(lower(new.email), '@', 1)),
      'student'
    )
    on conflict (id) do nothing;
  end if;

  return new;
end;
$$;

create trigger faculties_touch_updated_at
before update on public.faculties
for each row execute function public.touch_updated_at();

create trigger organizations_touch_updated_at
before update on public.organizations
for each row execute function public.touch_updated_at();

create trigger activity_categories_touch_updated_at
before update on public.activity_categories
for each row execute function public.touch_updated_at();

create trigger activity_tags_touch_updated_at
before update on public.activity_tags
for each row execute function public.touch_updated_at();

create trigger profiles_touch_updated_at
before update on public.profiles
for each row execute function public.touch_updated_at();

create trigger activities_touch_updated_at
before update on public.activities
for each row execute function public.touch_updated_at();

create trigger activities_normalize_publish_state
before insert or update on public.activities
for each row execute function public.normalize_activity_publish_state();

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
after insert on auth.users
for each row execute function public.handle_new_auth_user();

alter table public.faculties enable row level security;
alter table public.organizations enable row level security;
alter table public.activity_categories enable row level security;
alter table public.activity_tags enable row level security;
alter table public.profiles enable row level security;
alter table public.activities enable row level security;
alter table public.activity_tag_map enable row level security;
alter table public.source_imports enable row level security;

create policy "Public can read active faculties"
on public.faculties for select
using (is_active);

create policy "Admins can manage faculties"
on public.faculties for all
using ((select public.is_admin()))
with check ((select public.is_admin()));

create policy "Public can read active organizations"
on public.organizations for select
using (is_active);

create policy "Admins can manage organizations"
on public.organizations for all
using ((select public.is_admin()))
with check ((select public.is_admin()));

create policy "Public can read active categories"
on public.activity_categories for select
using (is_active);

create policy "Admins can manage categories"
on public.activity_categories for all
using ((select public.is_admin()))
with check ((select public.is_admin()));

create policy "Public can read active tags"
on public.activity_tags for select
using (is_active);

create policy "Admins can manage tags"
on public.activity_tags for all
using ((select public.is_admin()))
with check ((select public.is_admin()));

create policy "Users can read own profile"
on public.profiles for select
using (id = (select auth.uid()));

create policy "Admins can manage profiles"
on public.profiles for all
using ((select public.is_admin()))
with check ((select public.is_admin()));

create policy "Public can read published activities"
on public.activities for select
using (status = 'published');

create policy "Admins can manage activities"
on public.activities for all
using ((select public.is_admin()))
with check ((select public.is_admin()));

create policy "Public can read tags for published activities"
on public.activity_tag_map for select
using (
  exists (
    select 1
    from public.activities
    where activities.id = activity_tag_map.activity_id
      and activities.status = 'published'
  )
);

create policy "Admins can manage activity tags"
on public.activity_tag_map for all
using ((select public.is_admin()))
with check ((select public.is_admin()));

create policy "Admins can manage source imports"
on public.source_imports for all
using ((select public.is_admin()))
with check ((select public.is_admin()));

comment on table public.profiles is
  'Auth-linked profiles. Public signup creates student profiles only for @student.tdmu.edu.vn. Admin profiles are assigned manually by trusted SQL/service-role workflows.';

comment on table public.source_imports is
  'Private source/import tracking. Raw pasted content may contain personal data and is admin-only.';
