-- Hide broad duplicate public category filters.
-- Keep rows for historical activity references, but remove them from active
-- filters so students see the clearer combined categories.

update public.activity_categories
set is_active = false
where slug in ('hoc-thuat', 'the-thao');

comment on table public.activity_categories is
  'Activity category taxonomy shown in the public filter. Broad duplicate filters are kept for history but hidden when a clearer combined category exists.';
