-- Remove old demo taxonomy rows from the production-visible catalog.
-- Scope: known seed faculties/organizations only. Activity categories stay
-- because they are reusable taxonomy, not fake event/unit data.
--
-- If a seeded organization/faculty is already referenced by a real activity or
-- profile, keep the row but mark it inactive so the public UI and new admin
-- selections can move to real data without breaking foreign keys.

do $$
declare
  seed_faculty_slugs text[] := array[
    'kinh-te',
    'cong-nghe-thong-tin',
    'su-pham',
    'vien-quoc-te'
  ];
  seed_organization_slugs text[] := array[
    'doan-thanh-nien-tdmu',
    'hoi-sinh-vien-tdmu',
    'khoa-cong-nghe-thong-tin',
    'khoa-kinh-te',
    'clb-tinh-nguyen',
    'clb-tieng-anh'
  ];
begin
  update public.activities
  set faculty_id = null
  where faculty_id in (
    select id from public.faculties where slug = any(seed_faculty_slugs)
  );

  update public.profiles
  set faculty_id = null
  where faculty_id in (
    select id from public.faculties where slug = any(seed_faculty_slugs)
  );

  update public.profiles
  set organization_id = null
  where organization_id in (
    select id from public.organizations where slug = any(seed_organization_slugs)
  );

  delete from public.organizations as organizations
  where organizations.slug = any(seed_organization_slugs)
    and not exists (
      select 1
      from public.activities
      where activities.organization_id = organizations.id
    )
    and not exists (
      select 1
      from public.profiles
      where profiles.organization_id = organizations.id
    );

  update public.organizations
  set is_active = false,
      fanpage_url = null,
      avatar_url = null
  where slug = any(seed_organization_slugs);

  delete from public.faculties as faculties
  where faculties.slug = any(seed_faculty_slugs)
    and not exists (
      select 1
      from public.organizations
      where organizations.faculty_id = faculties.id
    )
    and not exists (
      select 1
      from public.activities
      where activities.faculty_id = faculties.id
    )
    and not exists (
      select 1
      from public.profiles
      where profiles.faculty_id = faculties.id
    );

  update public.faculties
  set is_active = false
  where slug = any(seed_faculty_slugs);
end $$;

comment on table public.organizations is
  'Organization taxonomy. Old development seed units are removed when unreferenced and marked inactive when retained for foreign-key safety.';

comment on table public.faculties is
  'Faculty/institute taxonomy. Old development seed rows are removed when unreferenced and marked inactive when retained for foreign-key safety.';
