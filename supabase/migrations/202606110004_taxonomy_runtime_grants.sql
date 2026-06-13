-- Fix taxonomy runtime grants for public/admin reads and admin edits.
-- RLS policies already constrain visibility/mutations; these grants provide the
-- minimal table/column privileges needed for PostgREST/SSR clients to reach RLS.

revoke all on table public.faculties from anon, authenticated;
revoke all on table public.organizations from anon, authenticated;
revoke all on table public.activity_categories from anon, authenticated;

grant select (
  id,
  slug,
  name,
  is_active
) on table public.faculties to anon, authenticated;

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
  slug,
  name,
  type,
  fanpage_url,
  avatar_url,
  is_active
) on table public.organizations to authenticated;

grant update (
  slug,
  name,
  type,
  fanpage_url,
  avatar_url,
  is_active
) on table public.organizations to authenticated;

grant select (
  id,
  slug,
  name,
  is_active
) on table public.activity_categories to anon, authenticated;

grant insert (
  slug,
  name,
  is_active
) on table public.activity_categories to authenticated;

grant update (
  slug,
  name,
  is_active
) on table public.activity_categories to authenticated;

comment on table public.faculties is
  'Faculty/institute taxonomy. Public clients can read active rows through RLS; admins manage related organization rows in the current UI.';

comment on table public.organizations is
  'Organization taxonomy. Public clients can read active rows; authenticated admins can create/update through RLS-constrained server actions.';

comment on table public.activity_categories is
  'Activity category taxonomy. Public clients can read active rows; authenticated admins can create/update through RLS-constrained server actions.';
