-- Refresh public activity category filters for the real taxonomy pass.
-- Scope: correct labels requested by admin, keep existing category IDs where possible,
-- and add the Mini game category. No activity rows are created.

insert into public.activity_categories (slug, name, is_active)
values ('khoi-dong', 'Khối đông', true)
on conflict (slug) do update
set name = excluded.name,
    is_active = excluded.is_active;

update public.activity_categories
set slug = 'tinh-nguyen-vien',
    name = 'Tình nguyện viên',
    is_active = true
where slug = 'van-hoa'
  and not exists (
    select 1
    from public.activity_categories
    where slug = 'tinh-nguyen-vien'
  );

insert into public.activity_categories (slug, name, is_active)
values ('tinh-nguyen-vien', 'Tình nguyện viên', true)
on conflict (slug) do update
set name = excluded.name,
    is_active = excluded.is_active;

-- If a separate old van-hoa row still exists because tinh-nguyen-vien was
-- already present, hide the old row to avoid duplicate visible filters.
update public.activity_categories
set is_active = false
where slug = 'van-hoa';

insert into public.activity_categories (slug, name, is_active)
values ('mini-game', 'Mini game', true)
on conflict (slug) do update
set name = excluded.name,
    is_active = excluded.is_active;

comment on table public.activity_categories is
  'Activity category taxonomy shown in the public filter. Updated with Khối đông, Tình nguyện viên, and Mini game for the real-data catalog.';
