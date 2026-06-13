-- Support production assisted-import records and public fanpage directory metadata.
-- Scope: public-safe organization fanpage fields and admin-only source import persistence.

alter table public.organizations
  add column if not exists fanpage_url text,
  add column if not exists avatar_url text;

alter table public.organizations
  drop constraint if exists organizations_fanpage_url_check,
  add constraint organizations_fanpage_url_check check (
    fanpage_url is null or fanpage_url ~* '^https?://'
  );

alter table public.organizations
  drop constraint if exists organizations_avatar_url_check,
  add constraint organizations_avatar_url_check check (
    avatar_url is null or avatar_url ~* '^(https?://|/)'
  );

grant select (
  id,
  slug,
  name,
  type,
  faculty_id,
  fanpage_url,
  avatar_url,
  is_active
) on table public.organizations to anon, authenticated;

grant insert (
  activity_id,
  source_url,
  source_type,
  raw_text,
  parsed_data,
  status,
  review_notes,
  reviewed_at
) on table public.source_imports to authenticated;

grant select (
  id,
  activity_id,
  source_url,
  source_type,
  raw_text,
  parsed_data,
  status,
  review_notes,
  created_at,
  reviewed_at
) on table public.source_imports to authenticated;

comment on column public.organizations.fanpage_url is
  'Public fanpage URL shown in the student-facing fanpage directory.';

comment on column public.organizations.avatar_url is
  'Public avatar image URL/path for the student-facing fanpage directory.';
