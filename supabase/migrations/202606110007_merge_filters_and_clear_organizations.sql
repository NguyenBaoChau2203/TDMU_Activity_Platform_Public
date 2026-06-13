-- Align production taxonomy with the real-data filter set requested for launch.
-- This keeps activity rows intact: category references are moved before old
-- filters are hidden, and organizations are deactivated instead of deleting
-- referenced rows.

do $$
declare
  volunteer_category_id uuid;
  volunteer_team_category_id uuid;
  workshop_category_id uuid;
  career_category_id uuid;
begin
  select id
    into volunteer_category_id
    from public.activity_categories
   where slug = 'tinh-nguyen';

  select id
    into volunteer_team_category_id
    from public.activity_categories
   where slug = 'tinh-nguyen-vien';

  if volunteer_category_id is not null and volunteer_team_category_id is not null then
    update public.activities
       set category_id = volunteer_category_id
     where category_id = volunteer_team_category_id;

    update public.activity_categories
       set is_active = false
     where id = volunteer_team_category_id;
  end if;

  select id
    into workshop_category_id
    from public.activity_categories
   where slug = 'hoi-thao-toa-dam';

  select id
    into career_category_id
    from public.activity_categories
   where slug = 'huong-nghiep';

  if workshop_category_id is not null and career_category_id is not null then
    update public.activities
       set category_id = workshop_category_id
     where category_id = career_category_id;

    update public.activity_categories
       set is_active = false
     where id = career_category_id;
  end if;
end $$;

-- Remove only known starter/demo organization choices from the public filter so
-- the admin can re-enter official real units. Deletion is limited to rows with
-- no dependent activity/profile records; referenced rows are hidden and cleared
-- from fanpage directory fields.
do $$
declare
  starter_organization_slugs text[] := array[
    'clb-tinh-nguyen-tdmu',
    'doan-hoi-sinh-vien-tdmu',
    'doan-thanh-nien-tdmu',
    'hoi-sinh-vien-tdmu',
    'khoa-cong-nghe-thong-tin',
    'khoa-kinh-te',
    'clb-tinh-nguyen',
    'clb-tieng-anh'
  ];
begin
  delete from public.organizations as organization
   where organization.slug = any(starter_organization_slugs)
     and not exists (
       select 1
         from public.activities as activity
        where activity.organization_id = organization.id
     )
     and not exists (
       select 1
         from public.profiles as profile
        where profile.organization_id = organization.id
     );

  update public.organizations
     set is_active = false,
         fanpage_url = null,
         avatar_url = null
   where slug = any(starter_organization_slugs);
end $$;
