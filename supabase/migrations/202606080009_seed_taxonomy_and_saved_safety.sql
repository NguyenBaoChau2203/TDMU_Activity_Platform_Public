-- Product test-readiness cleanup.
-- Scope:
-- - Ensure Phase 5 saved_activities exists for environments that missed the
--   older migration, so the student save button does not fail on schema cache.
-- - Seed baseline taxonomy only (no activity rows) so admins can create real
--   activities by hand.
-- Non-scope: sample activities, crawler, QR/check-in, scoring, exports.

create table if not exists public.saved_activities (
  user_id uuid not null references public.profiles(id) on delete cascade,
  activity_id uuid not null references public.activities(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, activity_id)
);

create index if not exists saved_activities_activity_id_idx
  on public.saved_activities(activity_id);
create index if not exists saved_activities_user_created_at_idx
  on public.saved_activities(user_id, created_at desc);

alter table public.saved_activities enable row level security;

revoke all on table public.saved_activities from anon, authenticated;
grant select (user_id, activity_id, created_at)
  on table public.saved_activities to authenticated;
grant insert (user_id, activity_id)
  on table public.saved_activities to authenticated;
grant delete on table public.saved_activities to authenticated;

drop policy if exists "Users can read own saved activities"
  on public.saved_activities;
drop policy if exists "Users can insert own saved activities"
  on public.saved_activities;
drop policy if exists "Users can delete own saved activities"
  on public.saved_activities;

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

insert into public.faculties (slug, name, is_active)
values
  ('kinh-te', 'Khoa Kinh tế', true),
  ('cong-nghe-thong-tin', 'Khoa Công nghệ thông tin', true),
  ('su-pham', 'Khoa Sư phạm', true),
  ('vien-quoc-te', 'Viện Đào tạo quốc tế', true)
on conflict (slug) do update
set name = excluded.name,
    is_active = excluded.is_active;

insert into public.organizations (slug, name, type, is_active)
values
  ('doan-thanh-nien-tdmu', 'Đoàn Thanh niên TDMU', 'youth_union', true),
  ('hoi-sinh-vien-tdmu', 'Hội Sinh viên TDMU', 'association', true),
  ('khoa-cong-nghe-thong-tin', 'Khoa Công nghệ thông tin', 'faculty', true),
  ('khoa-kinh-te', 'Khoa Kinh tế', 'faculty', true),
  ('clb-tinh-nguyen', 'CLB Tình nguyện', 'club', true),
  ('clb-tieng-anh', 'CLB Tiếng Anh', 'club', true)
on conflict (slug) do update
set name = excluded.name,
    type = excluded.type,
    is_active = excluded.is_active;

update public.organizations
set faculty_id = faculties.id
from public.faculties
where organizations.slug = 'khoa-cong-nghe-thong-tin'
  and faculties.slug = 'cong-nghe-thong-tin';

update public.organizations
set faculty_id = faculties.id
from public.faculties
where organizations.slug = 'khoa-kinh-te'
  and faculties.slug = 'kinh-te';

update public.organizations
set faculty_id = faculties.id
from public.faculties
where organizations.slug = 'clb-tieng-anh'
  and faculties.slug = 'vien-quoc-te';

insert into public.activity_categories (slug, name, is_active)
values
  ('hoi-thao-toa-dam', 'Hội thảo & Tọa đàm', true),
  ('tinh-nguyen', 'Tình nguyện', true),
  ('the-thao-van-nghe', 'Thể thao & Văn nghệ', true),
  ('cuoc-thi-hoc-thuat', 'Cuộc thi & Học thuật', true),
  ('khoi-dong', 'Khởi động', true)
on conflict (slug) do update
set name = excluded.name,
    is_active = excluded.is_active;
