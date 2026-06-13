-- Phase 7 product-scope cleanup: remove reference-point support from evidence
-- review so students only see review status, not any point-like signal.
-- Non-scope remains unchanged: no QR/check-in, official attendance,
-- official training-point scoring, exports, or service-role runtime.

create or replace function public.touch_participation_evidence_reviewed_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  if old.review_status is distinct from new.review_status then
    new.reviewed_at = now();
  end if;

  return new;
end;
$$;

alter table public.participation_evidence
  drop column if exists reference_training_points;

grant select (review_status, reviewed_at)
  on table public.participation_evidence to authenticated;
grant update (review_status)
  on table public.participation_evidence to authenticated;

comment on function public.touch_participation_evidence_reviewed_at() is
  'Maintains reviewed_at when Phase 7 evidence review status changes. Reference-point support was removed from product scope.';
