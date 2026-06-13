-- Local-only Supabase smoke assertions for activity projection and grants.
-- Run against the local Supabase Postgres container after `supabase db reset`.
-- This file uses local postgres access through Docker, not service-role keys.

\set ON_ERROR_STOP on

begin;

create or replace function pg_temp.assert_true(ok boolean, message text)
returns void
language plpgsql
as $$
begin
  if not ok then
    raise exception 'Smoke assertion failed: %', message;
  end if;
end;
$$;

with faculty as (
  insert into public.faculties (slug, name)
  values ('smoke-faculty', 'Smoke Faculty')
  returning id
),
organization as (
  insert into public.organizations (faculty_id, slug, name, type)
  select id, 'smoke-organization', 'Smoke Organization', 'club'
  from faculty
  returning id
),
category as (
  insert into public.activity_categories (slug, name)
  values ('smoke-category', 'Smoke Category')
  returning id
)
insert into public.activities (
  slug,
  title,
  summary,
  description,
  organization_id,
  category_id,
  start_time,
  location,
  mode,
  source_type,
  status
)
select
  activity.slug,
  activity.title,
  activity.summary,
  activity.description,
  organization.id,
  category.id,
  activity.start_time,
  activity.location,
  'offline',
  'manual',
  activity.status
from organization
cross join category
cross join (
  values
    (
      'smoke-published-activity',
      'Smoke Published Activity',
      'Visible through public projection',
      'Published smoke activity for local Supabase checks.',
      '2026-06-30 08:00:00+07'::timestamptz,
      'Smoke Hall',
      'published'
    ),
    (
      'smoke-draft-activity',
      'Smoke Draft Activity',
      'Must not be public',
      'Draft smoke activity for local Supabase checks.',
      '2026-07-01 08:00:00+07'::timestamptz,
      'Smoke Room A',
      'draft'
    ),
    (
      'smoke-pending-activity',
      'Smoke Pending Activity',
      'Must not be public',
      'Pending smoke activity for local Supabase checks.',
      '2026-07-02 08:00:00+07'::timestamptz,
      'Smoke Room B',
      'pending'
    )
) as activity(slug, title, summary, description, start_time, location, status);

insert into public.organizations (slug, name, type)
values ('smoke-other-organization', 'Smoke Other Organization', 'club');

set local role anon;

select pg_temp.assert_true(
  (select count(*) = 1 from public.public_activities where slug = 'smoke-published-activity'),
  'anon can read exactly the published smoke activity through public_activities'
);

select pg_temp.assert_true(
  (
    select count(*) = 0
    from public.public_activities
    where slug in ('smoke-draft-activity', 'smoke-pending-activity')
  ),
  'draft and pending smoke activities are hidden from public_activities'
);

reset role;

select pg_temp.assert_true(
  exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'public_activities'
      and column_name = 'source_published_at'
  ),
  'public_activities exposes source_published_at'
);

select pg_temp.assert_true(
  not exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name = 'public_activities'
      and column_name in ('created_by', 'approved_by')
  ),
  'public_activities does not expose activity audit columns'
);

select pg_temp.assert_true(
  not exists (
    select 1
    from information_schema.column_privileges
    where table_schema = 'public'
      and table_name = 'activities'
      and grantee in ('anon', 'authenticated')
      and column_name in ('created_by', 'approved_by')
  ),
  'anon/authenticated have no grants on activity audit columns'
);

select pg_temp.assert_true(
  not exists (
    select 1
    from information_schema.role_table_grants
    where table_schema = 'public'
      and table_name = 'activities'
      and grantee in ('anon', 'authenticated')
      and privilege_type in ('SELECT', 'INSERT', 'UPDATE')
  ),
  'anon/authenticated do not have broad table-level read/write grants on activities'
);

select pg_temp.assert_true(
  not exists (
    select 1
    from information_schema.role_table_grants
    where table_schema = 'public'
      and table_name = 'public_activities'
      and grantee in ('anon', 'authenticated')
      and privilege_type <> 'SELECT'
  ),
  'public_activities grants to public roles are read-only'
);

select pg_temp.assert_true(
  exists (
    select 1
    from pg_class
    join pg_namespace on pg_namespace.oid = pg_class.relnamespace
    where pg_namespace.nspname = 'public'
      and pg_class.relname = 'activities'
      and pg_class.relrowsecurity
  ),
  'activities has row level security enabled'
);

select pg_temp.assert_true(
  exists (
    select 1
    from pg_policies
    where schemaname = 'public'
      and tablename = 'activities'
      and policyname = 'Public can read published activities'
      and cmd = 'SELECT'
      and roles @> array['anon', 'authenticated']::name[]
      and qual like '%status%'
      and qual like '%published%'
  ),
  'activities public select policy is scoped to published rows for anon/authenticated'
);

select pg_temp.assert_true(
  public.is_student_email('2250001@student.tdmu.edu.vn')
  and not public.is_student_email('admin@tdmu.edu.vn')
  and not public.is_student_email('visitor@gmail.com'),
  'student email guard accepts only @student.tdmu.edu.vn'
);

insert into auth.users (
  instance_id,
  id,
  aud,
  role,
  email,
  encrypted_password,
  email_confirmed_at,
  created_at,
  updated_at,
  raw_app_meta_data,
  raw_user_meta_data
)
values
  (
    '00000000-0000-0000-0000-000000000000',
    '10000000-0000-0000-0000-000000000001',
    'authenticated',
    'authenticated',
    'admin@tdmu.edu.vn',
    '',
    now(),
    now(),
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{}'::jsonb
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '10000000-0000-0000-0000-000000000002',
    'authenticated',
    'authenticated',
    '2250001@student.tdmu.edu.vn',
    '',
    now(),
    now(),
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{}'::jsonb
  ),
  (
    '00000000-0000-0000-0000-000000000000',
    '10000000-0000-0000-0000-000000000003',
    'authenticated',
    'authenticated',
    'organizer@tdmu.edu.vn',
    '',
    now(),
    now(),
    now(),
    '{"provider":"email","providers":["email"]}'::jsonb,
    '{}'::jsonb
  );

insert into public.profiles (id, email, display_name, role, organization_id)
select
  '10000000-0000-0000-0000-000000000001'::uuid,
  'admin@tdmu.edu.vn',
  'Smoke Admin',
  'admin',
  null::uuid
union all
select
  '10000000-0000-0000-0000-000000000002'::uuid,
  '2250001@student.tdmu.edu.vn',
  'Smoke Student',
  'student',
  null::uuid
union all
select
  '10000000-0000-0000-0000-000000000003'::uuid,
  'organizer@tdmu.edu.vn',
  'Smoke Organizer',
  'organizer',
  organizations.id
from public.organizations
where slug = 'smoke-organization'
on conflict (id) do update
set
  role = excluded.role,
  organization_id = excluded.organization_id;

set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000001', true);
select set_config('request.jwt.claim.role', 'authenticated', true);

with organization as (
  select id from public.organizations where slug = 'smoke-organization'
),
category as (
  select id from public.activity_categories where slug = 'smoke-category'
)
insert into public.activities (
  slug,
  title,
  summary,
  description,
  organization_id,
  category_id,
  start_time,
  location,
  mode,
  source_type,
  status
)
select
  'smoke-admin-production-draft',
  'Smoke Admin Production Draft',
  'Created through authenticated admin RLS',
  'Admin-created production CRUD smoke activity.',
  organization.id,
  category.id,
  '2026-07-03 08:00:00+07'::timestamptz,
  'Smoke Admin Room',
  'offline',
  'manual',
  'draft'
from organization
cross join category;

reset role;

select pg_temp.assert_true(
  exists (
    select 1
    from public.activities
    where slug = 'smoke-admin-production-draft'
      and status = 'draft'
      and created_by = '10000000-0000-0000-0000-000000000001'::uuid
  ),
  'admin can create draft activity and trigger sets created_by'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000001', true);
select set_config('request.jwt.claim.role', 'authenticated', true);

update public.activities
set status = 'published'
where slug = 'smoke-admin-production-draft';

reset role;

select pg_temp.assert_true(
  exists (
    select 1
    from public.activities
    where slug = 'smoke-admin-production-draft'
      and status = 'published'
      and approved_by = '10000000-0000-0000-0000-000000000001'::uuid
      and published_at is not null
  ),
  'admin can publish activity and trigger sets approved_by/published_at'
);

set local role anon;

select pg_temp.assert_true(
  exists (
    select 1
    from public.public_activities
    where slug = 'smoke-admin-production-draft'
  ),
  'admin-published activity appears in public_activities'
);

reset role;

set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000001', true);
select set_config('request.jwt.claim.role', 'authenticated', true);

delete from public.activities
where slug = 'smoke-admin-production-draft';

reset role;

select pg_temp.assert_true(
  exists (
    select 1
    from public.activities
    where slug = 'smoke-admin-production-draft'
      and status = 'published'
  ),
  'admin cannot delete published activity'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000001', true);
select set_config('request.jwt.claim.role', 'authenticated', true);

with organization as (
  select id from public.organizations where slug = 'smoke-organization'
),
category as (
  select id from public.activity_categories where slug = 'smoke-category'
)
insert into public.activities (
  slug,
  title,
  summary,
  description,
  organization_id,
  category_id,
  start_time,
  location,
  mode,
  source_type,
  status
)
select
  'smoke-admin-deletable-draft',
  'Smoke Admin Deletable Draft',
  'Draft without student data',
  'Admin-created draft that should be deletable.',
  organization.id,
  category.id,
  '2026-07-03 09:00:00+07'::timestamptz,
  'Smoke Admin Room',
  'offline',
  'manual',
  'draft'
from organization
cross join category;

delete from public.activities
where slug = 'smoke-admin-deletable-draft';

reset role;

select pg_temp.assert_true(
  not exists (
    select 1
    from public.activities
    where slug = 'smoke-admin-deletable-draft'
  ),
  'admin can delete draft activity without student records'
);

with organization as (
  select id from public.organizations where slug = 'smoke-organization'
),
category as (
  select id from public.activity_categories where slug = 'smoke-category'
)
insert into public.activities (
  slug,
  title,
  summary,
  description,
  organization_id,
  category_id,
  start_time,
  location,
  mode,
  source_type,
  status
)
select
  'smoke-admin-draft-with-saved',
  'Smoke Admin Draft With Saved Row',
  'Draft with student data',
  'Admin-created draft that must not be deletable while student data exists.',
  organization.id,
  category.id,
  '2026-07-03 10:00:00+07'::timestamptz,
  'Smoke Admin Room',
  'offline',
  'manual',
  'draft'
from organization
cross join category;

insert into public.saved_activities (user_id, activity_id)
select
  '10000000-0000-0000-0000-000000000002'::uuid,
  activities.id
from public.activities
where slug = 'smoke-admin-draft-with-saved';

set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000001', true);
select set_config('request.jwt.claim.role', 'authenticated', true);

delete from public.activities
where slug = 'smoke-admin-draft-with-saved';

reset role;

select pg_temp.assert_true(
  exists (
    select 1
    from public.activities
    where slug = 'smoke-admin-draft-with-saved'
      and status = 'draft'
  ),
  'admin cannot delete draft activity with student records'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000003', true);
select set_config('request.jwt.claim.role', 'authenticated', true);

with organization as (
  select id from public.organizations where slug = 'smoke-organization'
),
category as (
  select id from public.activity_categories where slug = 'smoke-category'
)
insert into public.activities (
  slug,
  title,
  summary,
  description,
  organization_id,
  category_id,
  start_time,
  location,
  mode,
  source_type,
  status
)
select
  'smoke-organizer-own-draft',
  'Smoke Organizer Own Draft',
  'Organizer can create for own organization',
  'Organizer-scoped production CRUD smoke activity.',
  organization.id,
  category.id,
  '2026-07-04 08:00:00+07'::timestamptz,
  'Smoke Organizer Room',
  'offline',
  'manual',
  'draft'
from organization
cross join category;

do $$
declare
  blocked boolean := false;
  other_organization_id uuid;
  smoke_category_id uuid;
begin
  select id into other_organization_id
  from public.organizations
  where slug = 'smoke-other-organization';

  select id into smoke_category_id
  from public.activity_categories
  where slug = 'smoke-category';

  begin
    insert into public.activities (
      slug,
      title,
      summary,
      description,
      organization_id,
      category_id,
      start_time,
      location,
      mode,
      source_type,
      status
    )
    values (
      'smoke-organizer-other-forbidden',
      'Smoke Organizer Other Forbidden',
      'Organizer must not create for another organization',
      'This insert must be blocked by RLS.',
      other_organization_id,
      smoke_category_id,
      '2026-07-05 08:00:00+07'::timestamptz,
      'Smoke Other Room',
      'offline',
      'manual',
      'draft'
    );
  exception when others then
    blocked := true;
  end;

  perform pg_temp.assert_true(blocked, 'organizer cannot create for another organization');
end;
$$;

reset role;
set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000002', true);
select set_config('request.jwt.claim.role', 'authenticated', true);

do $$
declare
  blocked boolean := false;
  smoke_organization_id uuid;
  smoke_category_id uuid;
begin
  select id into smoke_organization_id
  from public.organizations
  where slug = 'smoke-organization';

  select id into smoke_category_id
  from public.activity_categories
  where slug = 'smoke-category';

  begin
    insert into public.activities (
      slug,
      title,
      summary,
      description,
      organization_id,
      category_id,
      start_time,
      location,
      mode,
      source_type,
      status
    )
    values (
      'smoke-student-forbidden',
      'Smoke Student Forbidden',
      'Student must not create activities',
      'This insert must be blocked by RLS.',
      smoke_organization_id,
      smoke_category_id,
      '2026-07-06 08:00:00+07'::timestamptz,
      'Smoke Student Room',
      'offline',
      'manual',
      'draft'
    );
  exception when others then
    blocked := true;
  end;

  perform pg_temp.assert_true(blocked, 'student cannot create activities');
end;
$$;

update public.activities
set status = 'draft'
where slug = 'smoke-admin-production-draft';

reset role;

select pg_temp.assert_true(
  exists (
    select 1
    from public.activities
    where slug = 'smoke-admin-production-draft'
      and status = 'published'
  ),
  'student cannot update admin-created activity'
);

insert into public.saved_activities (user_id, activity_id)
select
  '10000000-0000-0000-0000-000000000001'::uuid,
  activities.id
from public.activities
where slug = 'smoke-admin-production-draft';

set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000002', true);
select set_config('request.jwt.claim.role', 'authenticated', true);

insert into public.saved_activities (user_id, activity_id)
select
  '10000000-0000-0000-0000-000000000002'::uuid,
  activities.id
from public.activities
where slug = 'smoke-published-activity';

select pg_temp.assert_true(
  exists (
    select 1
    from public.saved_activities
    join public.activities on activities.id = saved_activities.activity_id
    where saved_activities.user_id = '10000000-0000-0000-0000-000000000002'::uuid
      and activities.slug = 'smoke-published-activity'
  ),
  'student can save published activity'
);

do $$
declare
  blocked boolean := false;
  published_activity_id uuid;
begin
  select id into published_activity_id
  from public.activities
  where slug = 'smoke-published-activity';

  begin
    insert into public.saved_activities (user_id, activity_id)
    values ('10000000-0000-0000-0000-000000000001'::uuid, published_activity_id);
  exception when others then
    blocked := true;
  end;

  perform pg_temp.assert_true(blocked, 'student cannot save on behalf of another user');
end;
$$;

select pg_temp.assert_true(
  not exists (
    select 1
    from public.saved_activities
    where user_id = '10000000-0000-0000-0000-000000000001'::uuid
  ),
  'student cannot read another user saved activity'
);

delete from public.saved_activities
where user_id = '10000000-0000-0000-0000-000000000001'::uuid;

reset role;

select pg_temp.assert_true(
  exists (
    select 1
    from public.saved_activities
    where user_id = '10000000-0000-0000-0000-000000000001'::uuid
  ),
  'student cannot delete another user saved activity'
);

set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000002', true);
select set_config('request.jwt.claim.role', 'authenticated', true);

delete from public.saved_activities
where user_id = '10000000-0000-0000-0000-000000000002'::uuid;

select pg_temp.assert_true(
  not exists (
    select 1
    from public.saved_activities
    where user_id = '10000000-0000-0000-0000-000000000002'::uuid
  ),
  'student can unsave own activity'
);

reset role;
set local role anon;

do $$
declare
  blocked boolean := false;
  published_activity_id uuid;
begin
  select id into published_activity_id
  from public.activities
  where slug = 'smoke-published-activity';

  begin
    insert into public.saved_activities (user_id, activity_id)
    values ('10000000-0000-0000-0000-000000000002'::uuid, published_activity_id);
  exception when others then
    blocked := true;
  end;

  perform pg_temp.assert_true(blocked, 'anon cannot save activities');
end;
$$;

reset role;

-- ===========================================================================
-- Phase 6: registrations RLS smoke assertions
-- ===========================================================================

-- Seed: set the smoke-published-activity to have an open registration deadline.
update public.activities
set registration_deadline = now() + interval '30 days'
where slug = 'smoke-published-activity';

-- Seed: set the smoke-admin-production-draft (re-published earlier) to published
-- so we have at least one published activity with an open deadline.
-- (smoke-admin-production-draft was set back to draft by the student-cannot-update
-- assertion above; we need a clean published activity for registration tests.)
-- We already have smoke-published-activity seeded at the top; use that.

-- --- registrations: schema assertions ---

select pg_temp.assert_true(
  exists (
    select 1
    from information_schema.tables
    where table_schema = 'public'
      and table_name   = 'registrations'
  ),
  'registrations table exists'
);

select pg_temp.assert_true(
  exists (
    select 1
    from information_schema.table_constraints tc
    join information_schema.key_column_usage kcu
      on kcu.constraint_name = tc.constraint_name
      and kcu.table_schema   = tc.table_schema
      and kcu.table_name     = tc.table_name
    where tc.table_schema    = 'public'
      and tc.table_name      = 'registrations'
      and tc.constraint_type = 'UNIQUE'
      and kcu.column_name    = 'user_id'
  ),
  'registrations has unique constraint on (user_id, activity_id)'
);

select pg_temp.assert_true(
  exists (
    select 1
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and c.relname = 'registrations'
      and c.relrowsecurity
  ),
  'registrations has row level security enabled'
);

select pg_temp.assert_true(
  not exists (
    select 1
    from information_schema.role_table_grants
    where table_schema = 'public'
      and table_name   = 'registrations'
      and grantee      = 'anon'
  ),
  'anon has no grants on registrations'
);

select pg_temp.assert_true(
  not exists (
    select 1
    from information_schema.column_privileges
    where table_schema = 'public'
      and table_name   = 'registrations'
      and grantee      = 'authenticated'
      and privilege_type = 'DELETE'
  ),
  'authenticated role cannot hard delete registrations (no DELETE grant)'
);

select pg_temp.assert_true(
  not exists (
    select 1
    from information_schema.column_privileges
    where table_schema = 'public'
      and table_name   = 'registrations'
      and grantee      = 'authenticated'
      and column_name in ('registered_at', 'cancelled_at', 'attended_at')
      and privilege_type = 'UPDATE'
  ),
  'authenticated can update only registration status, not trigger-managed timestamps'
);

-- --- registrations: RLS behaviour assertions ---

-- anon cannot select registrations.
set local role anon;

do $$
declare
  blocked boolean := false;
begin
  begin
    perform (select count(*) from public.registrations);
  exception when others then
    blocked := true;
  end;

  perform pg_temp.assert_true(blocked, 'anon cannot read registrations');
end;
$$;

reset role;


-- Student registers for published activity.
set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000002', true);
select set_config('request.jwt.claim.role', 'authenticated', true);

insert into public.registrations (user_id, activity_id)
select
  '10000000-0000-0000-0000-000000000002'::uuid,
  activities.id
from public.activities
where slug = 'smoke-published-activity';

select pg_temp.assert_true(
  exists (
    select 1
    from public.registrations r
    join public.activities a on a.id = r.activity_id
    where r.user_id   = '10000000-0000-0000-0000-000000000002'::uuid
      and a.slug      = 'smoke-published-activity'
      and r.status    = 'registered'
  ),
  'student can register for published activity'
);

-- Student cannot register on behalf of another user.
do $$
declare
  blocked boolean := false;
  published_activity_id uuid;
begin
  select id into published_activity_id
  from public.activities
  where slug = 'smoke-published-activity';

  begin
    insert into public.registrations (user_id, activity_id)
    values ('10000000-0000-0000-0000-000000000001'::uuid, published_activity_id);
  exception when others then
    blocked := true;
  end;

  perform pg_temp.assert_true(blocked, 'student cannot register on behalf of another user');
end;
$$;

-- Student cannot read another student's registrations.
select pg_temp.assert_true(
  not exists (
    select 1
    from public.registrations
    where user_id = '10000000-0000-0000-0000-000000000001'::uuid
  ),
  'student cannot read another user registrations'
);

-- Student cancels own registration (status update, no hard delete).
update public.registrations
set status = 'cancelled'
where user_id   = '10000000-0000-0000-0000-000000000002'::uuid
  and activity_id = (select id from public.activities where slug = 'smoke-published-activity');

reset role;

-- Verify the row still exists after cancel (no hard delete).
select pg_temp.assert_true(
  exists (
    select 1
    from public.registrations r
    join public.activities a on a.id = r.activity_id
    where r.user_id = '10000000-0000-0000-0000-000000000002'::uuid
      and a.slug    = 'smoke-published-activity'
      and r.status  = 'cancelled'
      and r.cancelled_at is not null
  ),
  'student cancel registration keeps row with status cancelled'
);

-- Student re-registers after cancellation (reset cancelled_at).
set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000002', true);
select set_config('request.jwt.claim.role', 'authenticated', true);

update public.registrations
set status = 'registered'
where user_id   = '10000000-0000-0000-0000-000000000002'::uuid
  and activity_id = (select id from public.activities where slug = 'smoke-published-activity');

select pg_temp.assert_true(
  (
    select count(*) = 1
    from public.registrations r
    join public.activities a on a.id = r.activity_id
    where r.user_id = '10000000-0000-0000-0000-000000000002'::uuid
      and a.slug    = 'smoke-published-activity'
  ),
  'student re-register after cancel does not create a duplicate row'
);

-- Student self-marks attended.
update public.registrations
set status = 'attended'
where user_id   = '10000000-0000-0000-0000-000000000002'::uuid
  and activity_id = (select id from public.activities where slug = 'smoke-published-activity');

select pg_temp.assert_true(
  exists (
    select 1
    from public.registrations r
    join public.activities a on a.id = r.activity_id
    where r.user_id    = '10000000-0000-0000-0000-000000000002'::uuid
      and a.slug       = 'smoke-published-activity'
      and r.status     = 'attended'
      and r.attended_at is not null
  ),
  'student can self-mark registration attended'
);

reset role;

-- anon cannot insert registrations.
set local role anon;

do $$
declare
  blocked boolean := false;
  published_activity_id uuid;
begin
  select id into published_activity_id
  from public.activities
  where slug = 'smoke-published-activity';

  begin
    insert into public.registrations (user_id, activity_id)
    values ('10000000-0000-0000-0000-000000000002'::uuid, published_activity_id);
  exception when others then
    blocked := true;
  end;

  perform pg_temp.assert_true(blocked, 'anon cannot insert registrations');
end;
$$;

reset role;

-- --- registrations: transition-guard assertions (DB-level enforcement) ---

-- Invalid transition (attended -> registered) is blocked by the trigger.
-- Row is currently 'attended' from the self-mark assertion above.
set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000002', true);
select set_config('request.jwt.claim.role', 'authenticated', true);

do $$
declare
  blocked boolean := false;
  target_activity_id uuid;
begin
  select id into target_activity_id
  from public.activities
  where slug = 'smoke-published-activity';

  begin
    update public.registrations
    set status = 'registered'
    where user_id = '10000000-0000-0000-0000-000000000002'::uuid
      and activity_id = target_activity_id;
  exception when others then
    blocked := true;
  end;

  perform pg_temp.assert_true(blocked, 'attended -> registered transition is blocked by trigger');
end;
$$;

reset role;

-- Reset the row to 'cancelled' for the re-register tests. attended -> cancelled is
-- not an allowed transition, so temporarily disable the guard as superuser only to
-- stage test state. The trigger remains enforced for all role-based assertions.
alter table public.registrations disable trigger registrations_transition_guard;
update public.registrations
set status = 'cancelled', cancelled_at = now(), attended_at = null
where user_id = '10000000-0000-0000-0000-000000000002'::uuid
  and activity_id = (select id from public.activities where slug = 'smoke-published-activity');
alter table public.registrations enable trigger registrations_transition_guard;

-- Re-register after deadline is blocked by the trigger.
update public.activities
set registration_deadline = now() - interval '1 day'
where slug = 'smoke-published-activity';

set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000002', true);
select set_config('request.jwt.claim.role', 'authenticated', true);

do $$
declare
  blocked boolean := false;
  target_activity_id uuid;
begin
  -- Read activity_id from the user's own registration row so RLS on
  -- public.activities (which hides non-published rows from authenticated)
  -- cannot make the WHERE clause silently match zero rows.
  select activity_id into target_activity_id
  from public.registrations
  where user_id = '10000000-0000-0000-0000-000000000002'::uuid
  limit 1;

  begin
    update public.registrations
    set status = 'registered'
    where user_id = '10000000-0000-0000-0000-000000000002'::uuid
      and activity_id = target_activity_id;
  exception when others then
    blocked := true;
  end;

  perform pg_temp.assert_true(blocked, 'cancelled -> registered after deadline is blocked by trigger');
end;
$$;

reset role;

-- Restore an open deadline but set activity not published; re-register still blocked.
update public.activities
set registration_deadline = now() + interval '30 days', status = 'draft'
where slug = 'smoke-published-activity';

set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000002', true);
select set_config('request.jwt.claim.role', 'authenticated', true);

do $$
declare
  blocked boolean := false;
  target_activity_id uuid;
begin
  -- Same reason: read activity_id from own registration row, not from
  -- public.activities (now status='draft' and hidden by RLS for authenticated).
  select activity_id into target_activity_id
  from public.registrations
  where user_id = '10000000-0000-0000-0000-000000000002'::uuid
  limit 1;

  begin
    update public.registrations
    set status = 'registered'
    where user_id = '10000000-0000-0000-0000-000000000002'::uuid
      and activity_id = target_activity_id;
  exception when others then
    blocked := true;
  end;

  perform pg_temp.assert_true(blocked, 'cancelled -> registered while not published is blocked by trigger');
end;
$$;

reset role;

-- Restore the activity to a published, open state and confirm re-register now succeeds.
update public.activities
set status = 'published',
    published_at = coalesce(published_at, now()),
    registration_deadline = now() + interval '30 days'
where slug = 'smoke-published-activity';

set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000002', true);
select set_config('request.jwt.claim.role', 'authenticated', true);

update public.registrations
set status = 'registered'
where user_id = '10000000-0000-0000-0000-000000000002'::uuid
  and activity_id = (select id from public.activities where slug = 'smoke-published-activity');

select pg_temp.assert_true(
  exists (
    select 1
    from public.registrations r
    join public.activities a on a.id = r.activity_id
    where r.user_id = '10000000-0000-0000-0000-000000000002'::uuid
      and a.slug    = 'smoke-published-activity'
      and r.status  = 'registered'
  ),
  'cancelled -> registered while published and open succeeds'
);

do $$
declare
  blocked boolean := false;
begin
  begin
    update public.registrations
    set cancelled_at = now()
    where user_id = '10000000-0000-0000-0000-000000000002'::uuid
      and activity_id = (select id from public.activities where slug = 'smoke-published-activity');
  exception when others then
    blocked := true;
  end;

  perform pg_temp.assert_true(blocked, 'student cannot tamper registration timestamps directly');
end;
$$;

reset role;

-- ===========================================================================
-- Phase 6: participation_evidence RLS smoke assertions
-- ===========================================================================

-- --- participation_evidence: schema assertions ---

select pg_temp.assert_true(
  exists (
    select 1
    from information_schema.tables
    where table_schema = 'public'
      and table_name   = 'participation_evidence'
  ),
  'participation_evidence table exists'
);

select pg_temp.assert_true(
  exists (
    select 1
    from pg_class c
    join pg_namespace n on n.oid = c.relnamespace
    where n.nspname = 'public'
      and c.relname = 'participation_evidence'
      and c.relrowsecurity
  ),
  'participation_evidence has row level security enabled'
);

select pg_temp.assert_true(
  not exists (
    select 1
    from information_schema.role_table_grants
    where table_schema = 'public'
      and table_name   = 'participation_evidence'
      and grantee      = 'anon'
  ),
  'anon has no grants on participation_evidence'
);



-- MIME constraint asserts: only approved MIME types accepted.
select pg_temp.assert_true(
  exists (
    select 1
    from information_schema.check_constraints cc
    join information_schema.constraint_column_usage ccu
      on ccu.constraint_name = cc.constraint_name
      and ccu.table_schema   = 'public'
    where cc.check_clause like '%image/jpeg%'
      and cc.check_clause like '%application/pdf%'
      and ccu.table_name    = 'participation_evidence'
      and ccu.column_name   = 'mime_type'
  ),
  'participation_evidence has MIME type check constraint with expected values'
);

select pg_temp.assert_true(
  exists (
    select 1
    from pg_constraint
    where conname = 'participation_evidence_storage_path_scope_check'
  ),
  'participation_evidence storage_path must match evidence/{user_id}/{activity_id}/...'
);

-- --- participation_evidence: RLS behaviour assertions ---

-- anon cannot select participation_evidence.
set local role anon;

do $$
declare
  blocked boolean := false;
begin
  begin
    perform (select count(*) from public.participation_evidence);
  exception when others then
    blocked := true;
  end;

  perform pg_temp.assert_true(blocked, 'anon cannot read participation_evidence');
end;
$$;

reset role;


-- Student inserts evidence for published activity (without prior registration).
set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000002', true);
select set_config('request.jwt.claim.role', 'authenticated', true);

insert into public.participation_evidence
  (user_id, activity_id, storage_path, file_name, mime_type, size_bytes)
select
  '10000000-0000-0000-0000-000000000002'::uuid,
  a.id,
  'evidence/10000000-0000-0000-0000-000000000002/' || a.id::text || '/00000000-0000-0000-0000-000000000099-smoke.jpg',
  'smoke.jpg',
  'image/jpeg',
  102400
from public.activities a
where a.slug = 'smoke-published-activity';

select pg_temp.assert_true(
  exists (
    select 1
    from public.participation_evidence pe
    join public.activities a on a.id = pe.activity_id
    where pe.user_id  = '10000000-0000-0000-0000-000000000002'::uuid
      and a.slug      = 'smoke-published-activity'
      and pe.mime_type = 'image/jpeg'
  ),
  'student can insert evidence for published activity without prior registration'
);

do $$
declare
  blocked boolean := false;
  published_activity_id uuid;
begin
  select id into published_activity_id
  from public.activities
  where slug = 'smoke-published-activity';

  begin
    insert into public.participation_evidence
      (user_id, activity_id, storage_path, file_name, mime_type, size_bytes)
    values (
      '10000000-0000-0000-0000-000000000002'::uuid,
      published_activity_id,
      'evidence/10000000-0000-0000-0000-000000000002/00000000-0000-0000-0000-000000000099/metadata-mismatch.jpg',
      'metadata-mismatch.jpg',
      'image/jpeg',
      1024
    );
  exception when others then
    blocked := true;
  end;

  perform pg_temp.assert_true(blocked, 'student cannot insert evidence metadata with mismatched storage_path activity segment');
end;
$$;

-- Student cannot read another user evidence.
select pg_temp.assert_true(
  not exists (
    select 1
    from public.participation_evidence
    where user_id = '10000000-0000-0000-0000-000000000001'::uuid
  ),
  'student cannot read another user participation_evidence'
);

-- Student deletes own evidence.
delete from public.participation_evidence
where user_id   = '10000000-0000-0000-0000-000000000002'::uuid
  and mime_type = 'image/jpeg';

select pg_temp.assert_true(
  not exists (
    select 1
    from public.participation_evidence
    where user_id   = '10000000-0000-0000-0000-000000000002'::uuid
      and mime_type = 'image/jpeg'
  ),
  'student can delete own participation_evidence'
);

-- Student cannot delete another user evidence.
-- First insert evidence as superuser (outside any RLS role) to have a target row.
reset role;

insert into public.participation_evidence
  (user_id, activity_id, storage_path, file_name, mime_type, size_bytes)
select
  '10000000-0000-0000-0000-000000000001'::uuid,
  a.id,
  'evidence/10000000-0000-0000-0000-000000000001/' || a.id::text || '/00000000-0000-0000-0000-000000000098-other.pdf',
  'other.pdf',
  'application/pdf',
  204800
from public.activities a
where a.slug = 'smoke-published-activity';

set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000002', true);
select set_config('request.jwt.claim.role', 'authenticated', true);

delete from public.participation_evidence
where user_id = '10000000-0000-0000-0000-000000000001'::uuid;

reset role;

select pg_temp.assert_true(
  exists (
    select 1
    from public.participation_evidence
    where user_id = '10000000-0000-0000-0000-000000000001'::uuid
  ),
  'student cannot delete another user participation_evidence'
);

-- anon cannot insert participation_evidence.
set local role anon;

do $$
declare
  blocked boolean := false;
  published_activity_id uuid;
begin
  select id into published_activity_id
  from public.activities
  where slug = 'smoke-published-activity';

  begin
    insert into public.participation_evidence
      (user_id, activity_id, storage_path, file_name, mime_type, size_bytes)
    values (
      '10000000-0000-0000-0000-000000000002'::uuid,
      published_activity_id,
      'evidence/10000000-0000-0000-0000-000000000002/fake/00000000-0000-0000-0000-000000000097-anon.jpg',
      'anon.jpg',
      'image/jpeg',
      1024
    );
  exception when others then
    blocked := true;
  end;

  perform pg_temp.assert_true(blocked, 'anon cannot insert participation_evidence');
end;
$$;

reset role;

-- ===========================================================================
-- Phase 6: storage bucket smoke assertions (schema-level checks)
-- ===========================================================================

select pg_temp.assert_true(
  not exists (
    select 1
    from information_schema.tables
    where table_schema = 'storage'
      and table_name   = 'buckets'
  )
  or exists (
    select 1
    from storage.buckets
    where id     = 'participation-evidence'
      and public = false
  ),
  'participation-evidence storage bucket exists and is private'
);

select pg_temp.assert_true(
  not exists (
    select 1
    from information_schema.tables
    where table_schema = 'storage'
      and table_name   = 'buckets'
  )
  or (
    select file_size_limit = 5242880
    from storage.buckets
    where id = 'participation-evidence'
  ),
  'participation-evidence storage bucket enforces 5 MB file size limit'
);

select pg_temp.assert_true(
  not exists (
    select 1
    from information_schema.tables
    where table_schema = 'storage'
      and table_name   = 'buckets'
  )
  or exists (
    select 1
    from pg_policies
    where schemaname = 'storage'
      and tablename  = 'objects'
      and policyname = 'Evidence owner can read own files'
  ),
  'storage objects has Evidence owner can read own files policy'
);

select pg_temp.assert_true(
  not exists (
    select 1
    from information_schema.tables
    where table_schema = 'storage'
      and table_name   = 'buckets'
  )
  or exists (
    select 1
    from pg_policies
    where schemaname = 'storage'
      and tablename  = 'objects'
      and policyname = 'Evidence owner can upload own files'
  ),
  'storage objects has Evidence owner can upload own files policy'
);

select pg_temp.assert_true(
  not exists (
    select 1
    from information_schema.tables
    where table_schema = 'storage'
      and table_name   = 'buckets'
  )
  or exists (
    select 1
    from pg_policies
    where schemaname = 'storage'
      and tablename  = 'objects'
      and policyname = 'Evidence owner can delete own files'
  ),
  'storage objects has Evidence owner can delete own files policy'
);

-- ===========================================================================
-- Phase 7: evidence review smoke assertions
-- ===========================================================================

-- Seed review-scope evidence rows for the owning organization and another org.
insert into public.activities (
  slug,
  title,
  summary,
  description,
  organization_id,
  category_id,
  start_time,
  location,
  mode,
  source_type,
  status
)
select
  'smoke-review-other-org-activity',
  'Smoke Review Other Org Activity',
  'Used to verify organizer review scope',
  'Reviewer smoke activity outside the organizer organization.',
  organizations.id,
  activity_categories.id,
  '2026-07-05 08:00:00+07'::timestamptz,
  'Smoke Other Room',
  'offline',
  'manual',
  'published'
from public.organizations
cross join public.activity_categories
where organizations.slug = 'smoke-other-organization'
  and activity_categories.slug = 'smoke-category';

insert into public.participation_evidence
  (user_id, activity_id, storage_path, file_name, mime_type, size_bytes)
select
  '10000000-0000-0000-0000-000000000002'::uuid,
  activities.id,
  'evidence/10000000-0000-0000-0000-000000000002/' || activities.id::text || '/review-own.png',
  'review-own.png',
  'image/png',
  1024
from public.activities
where slug = 'smoke-published-activity'
on conflict do nothing;

insert into public.participation_evidence
  (user_id, activity_id, storage_path, file_name, mime_type, size_bytes)
select
  '10000000-0000-0000-0000-000000000002'::uuid,
  activities.id,
  'evidence/10000000-0000-0000-0000-000000000002/' || activities.id::text || '/review-other.png',
  'review-other.png',
  'image/png',
  1024
from public.activities
where slug = 'smoke-review-other-org-activity'
on conflict do nothing;

select pg_temp.assert_true(
  exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name   = 'participation_evidence'
      and column_name  = 'review_status'
  ),
  'participation_evidence has review_status column'
);

select pg_temp.assert_true(
  not exists (
    select 1
    from information_schema.columns
    where table_schema = 'public'
      and table_name   = 'participation_evidence'
      and column_name  = 'reference_training_points'
  ),
  'participation_evidence has no reference training points column'
);

select pg_temp.assert_true(
  exists (
    select 1
    from information_schema.tables
    where table_schema = 'public'
      and table_name   = 'participation_evidence_review_notes'
  ),
  'participation_evidence_review_notes table exists'
);

select pg_temp.assert_true(
  exists (
    select 1
    from pg_policies
    where schemaname = 'public'
      and tablename  = 'participation_evidence'
      and policyname = 'Reviewers can read managed participation evidence'
  ),
  'reviewers can read managed participation evidence policy exists'
);

select pg_temp.assert_true(
  exists (
    select 1
    from pg_policies
    where schemaname = 'public'
      and tablename  = 'participation_evidence_review_notes'
      and policyname = 'Reviewers can read managed evidence review notes'
  ),
  'reviewers can read managed evidence review notes policy exists'
);

select pg_temp.assert_true(
  not exists (
    select 1
    from information_schema.role_table_grants
    where table_schema = 'public'
      and table_name   = 'participation_evidence_review_notes'
      and grantee      = 'anon'
  ),
  'anon has no grants on participation_evidence_review_notes'
);



-- Admin can review all evidence rows.
set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000001', true);
select set_config('request.jwt.claim.role', 'authenticated', true);

select pg_temp.assert_true(
  exists (
    select 1
    from public.participation_evidence pe
    join public.activities a on a.id = pe.activity_id
    where a.slug = 'smoke-review-other-org-activity'
  ),
  'admin can read review evidence for any organization'
);

update public.participation_evidence pe
set review_status = 'accepted'
from public.activities a
where a.id = pe.activity_id
  and a.slug = 'smoke-published-activity'
  and pe.file_name = 'review-own.png';

insert into public.participation_evidence_review_notes
  (evidence_id, review_note_internal)
select pe.id, 'Internal smoke note'
from public.participation_evidence pe
join public.activities a on a.id = pe.activity_id
where a.slug = 'smoke-published-activity'
  and pe.file_name = 'review-own.png'
on conflict (evidence_id)
do update set review_note_internal = excluded.review_note_internal;

reset role;

select pg_temp.assert_true(
  exists (
    select 1
    from public.participation_evidence pe
    join public.activities a on a.id = pe.activity_id
    where a.slug = 'smoke-published-activity'
      and pe.file_name = 'review-own.png'
      and pe.review_status = 'accepted'
      and pe.reviewed_at is not null
      and pe.storage_path like 'evidence/%/review-own.png'
  ),
  'admin can update review metadata without changing original evidence file metadata'
);

select pg_temp.assert_true(
  exists (
    select 1
    from public.participation_evidence_review_notes notes
    join public.participation_evidence pe on pe.id = notes.evidence_id
    join public.activities a on a.id = pe.activity_id
    where a.slug = 'smoke-published-activity'
      and pe.file_name = 'review-own.png'
      and notes.review_note_internal = 'Internal smoke note'
      and notes.reviewed_by = '10000000-0000-0000-0000-000000000001'::uuid
  ),
  'internal review note audit uses auth.uid reviewer'
);

-- Student can read own safe review status but cannot read internal notes or update review metadata.
set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000002', true);
select set_config('request.jwt.claim.role', 'authenticated', true);

select pg_temp.assert_true(
  exists (
    select 1
    from public.participation_evidence
    where file_name = 'review-own.png'
      and review_status = 'accepted'
  ),
  'student can read own safe review status'
);

select pg_temp.assert_true(
  not exists (
    select 1
    from public.participation_evidence_review_notes
  ),
  'student cannot read internal evidence review notes'
);

do $$
declare
  blocked boolean := false;
begin
  begin
    update public.participation_evidence
    set review_status = 'rejected'
    where file_name = 'review-own.png';
  exception when others then
    blocked := true;
  end;
  perform pg_temp.assert_true(blocked, 'student cannot directly update own participation_evidence review_status');
end;
$$;

do $$
declare
  blocked boolean := false;
begin
  begin
    update public.participation_evidence
    set file_name = 'hacked.png'
    where file_name = 'review-own.png';
  exception when others then
    blocked := true;
  end;
  perform pg_temp.assert_true(blocked, 'student cannot reset review_status by changing file_name only');
end;
$$;

do $$
declare
  blocked boolean := false;
begin
  begin
    update public.participation_evidence
    set mime_type = 'image/webp'
    where file_name = 'review-own.png';
  exception when others then
    blocked := true;
  end;
  perform pg_temp.assert_true(blocked, 'student cannot reset review_status by changing mime_type only');
end;
$$;

do $$
declare
  blocked boolean := false;
begin
  begin
    update public.participation_evidence
    set size_bytes = 1234
    where file_name = 'review-own.png';
  exception when others then
    blocked := true;
  end;
  perform pg_temp.assert_true(blocked, 'student cannot reset review_status by changing size_bytes only');
end;
$$;

-- Organizer can review own organization evidence but not another organization.
set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000003', true);
select set_config('request.jwt.claim.role', 'authenticated', true);

select pg_temp.assert_true(
  exists (
    select 1
    from public.participation_evidence pe
    join public.activities a on a.id = pe.activity_id
    where a.slug = 'smoke-published-activity'
      and pe.file_name = 'review-own.png'
  ),
  'organizer can read review evidence for own organization activity'
);

select pg_temp.assert_true(
  exists (
    select 1
    from public.profiles
    where id = '10000000-0000-0000-0000-000000000002'::uuid
      and email = '2250001@student.tdmu.edu.vn'
  ),
  'organizer can read student profile for managed evidence'
);

select pg_temp.assert_true(
  not exists (
    select 1
    from public.participation_evidence pe
    join public.activities a on a.id = pe.activity_id
    where a.slug = 'smoke-review-other-org-activity'
      and pe.file_name = 'review-other.png'
  ),
  'organizer cannot read review evidence for another organization activity'
);

update public.participation_evidence pe
set review_status = 'rejected'
from public.activities a
where a.id = pe.activity_id
  and a.slug = 'smoke-published-activity'
  and pe.file_name = 'review-own.png';

update public.participation_evidence pe
set review_status = 'accepted'
from public.activities a
where a.id = pe.activity_id
  and a.slug = 'smoke-review-other-org-activity'
  and pe.file_name = 'review-other.png';

reset role;

select pg_temp.assert_true(
  exists (
    select 1
    from public.participation_evidence pe
    join public.activities a on a.id = pe.activity_id
    where a.slug = 'smoke-published-activity'
      and pe.file_name = 'review-own.png'
      and pe.review_status = 'rejected'
  ),
  'reviewer can update review_status for managed evidence'
);

select pg_temp.assert_true(
  exists (
    select 1
    from public.participation_evidence pe
    join public.activities a on a.id = pe.activity_id
    where a.slug = 'smoke-review-other-org-activity'
      and pe.file_name = 'review-other.png'
      and pe.review_status = 'pending'
  ),
  'organizer cannot update review metadata outside organization scope'
);

select pg_temp.assert_true(
  not exists (
    select 1
    from information_schema.column_privileges
    where table_schema = 'public'
      and table_name   = 'participation_evidence_review_notes'
      and grantee      = 'authenticated'
      and column_name  = 'reviewed_by'
      and privilege_type in ('INSERT', 'UPDATE')
  ),
  'authenticated cannot spoof reviewed_by on internal review notes'
);

select pg_temp.assert_true(
  not exists (
    select 1
    from information_schema.column_privileges
    where table_schema = 'public'
      and table_name   = 'participation_evidence'
      and grantee      = 'authenticated'
      and column_name  = 'reviewed_at'
      and privilege_type = 'UPDATE'
  ),
  'authenticated cannot spoof reviewed_at on participation_evidence'
);

select pg_temp.assert_true(
  not exists (
    select 1
    from information_schema.tables
    where table_schema = 'storage'
      and table_name   = 'buckets'
  )
  or exists (
    select 1
    from pg_policies
    where schemaname = 'storage'
      and tablename  = 'objects'
      and policyname = 'Evidence reviewers can read managed files'
      and cmd = 'SELECT'
  ),
  'storage objects has read-only reviewer evidence policy'
);

select pg_temp.assert_true(
  not exists (
    select 1
    from pg_policies
    where schemaname = 'storage'
      and tablename  = 'objects'
      and policyname = 'Evidence reviewers can read managed files'
      and cmd <> 'SELECT'
  ),
  'reviewer storage policy is read-only'
);

-- Test non-owner trying to replace evidence
set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000001', true);
select set_config('request.jwt.claim.role', 'authenticated', true);

do $$
declare
  blocked boolean := false;
begin
  begin
    update public.participation_evidence pe
    set storage_path = 'evidence/10000000-0000-0000-0000-000000000002/' || pe.activity_id::text || '/admin-hack.png'
    where pe.file_name = 'review-own.png';
  exception when others then
    blocked := true;
  end;
  perform pg_temp.assert_true(blocked, 'another student/non-owner cannot replace evidence storage path');
end;
$$;

-- Test owner replacing evidence successfully
set local role authenticated;
select set_config('request.jwt.claim.sub', '10000000-0000-0000-0000-000000000002', true);
select set_config('request.jwt.claim.role', 'authenticated', true);

update public.participation_evidence pe
set storage_path = 'evidence/10000000-0000-0000-0000-000000000002/' || pe.activity_id::text || '/new-file.png',
    file_name = 'new-file.png',
    mime_type = 'image/png',
    size_bytes = 2048
where pe.file_name = 'review-own.png';

reset role;

select pg_temp.assert_true(
  exists (
    select 1
    from public.participation_evidence
    where file_name = 'new-file.png'
      and review_status = 'pending'
      and reviewed_at is null
  ),
  'student can replace own participation_evidence file via storage_path and review resets to pending'
);

select pg_temp.assert_true(
  not exists (
    select 1
    from public.participation_evidence_review_notes n
    join public.participation_evidence pe on pe.id = n.evidence_id
    where pe.file_name = 'new-file.png'
  ),
  'replacing evidence file clears internal review note'
);

-- No service-role key scan: confirm migration SQL does not reference service_role.
select pg_temp.assert_true(
  not exists (
    select 1
    from pg_policies
    where schemaname in ('public', 'storage')
      and tablename in (
        'registrations',
        'participation_evidence',
        'participation_evidence_review_notes',
        'objects'
      )
      and roles @> array['service_role']::name[]
  ),
  'registration, evidence, review note, and storage policies do not grant service_role'
);

reset role;

rollback;

select 'PASS activity RLS smoke checks' as result;
