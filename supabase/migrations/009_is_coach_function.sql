-- The "Coach can upload/update/delete ... videos" storage.objects policies
-- (002, 003) checked coach status with an inline
-- `exists (select 1 from public.users_profile up where up.id = auth.uid() and up.role = 'coach')`.
-- In practice this failed with "new row violates row-level security policy"
-- even for a confirmed coach with the right auth.uid() — Supabase's Storage
-- service evaluates object policies in a way that doesn't reliably see
-- through users_profile's own RLS/grants the same way a plain PostgREST
-- request does. This `security definer` function was meant to sidestep
-- that (it runs as its owner, bypassing users_profile's RLS for this one
-- well-scoped check) — applied below to the same six policies, but the
-- identical failure persisted even with it, pointing at something deeper
-- in how Storage evaluates these policies that wasn't worth chasing
-- further. Video uploads were redesigned instead (see app/admin/*): only
-- admins upload now, via signed upload URLs generated server-side with the
-- service-role key, which per Supabase's own docs require zero storage.objects
-- RLS permissions — so these six policies below are effectively unused by
-- the app today. Left in place (harmless) in case a coach-permission check
-- like this is useful elsewhere later.
create or replace function public.is_coach()
returns boolean
language sql
security definer
set search_path = public
stable
as $$
  select exists (
    select 1 from public.users_profile up
    where up.id = auth.uid() and up.role = 'coach'
  );
$$;

grant execute on function public.is_coach() to authenticated, anon, service_role;

alter policy "Coach can upload exercise videos" on storage.objects
  with check (bucket_id = 'exercise-videos' and public.is_coach());

alter policy "Coach can update exercise videos" on storage.objects
  using (bucket_id = 'exercise-videos' and public.is_coach());

alter policy "Coach can delete exercise videos" on storage.objects
  using (bucket_id = 'exercise-videos' and public.is_coach());

alter policy "Coach can upload breath drill videos" on storage.objects
  with check (bucket_id = 'breath-drill-videos' and public.is_coach());

alter policy "Coach can update breath drill videos" on storage.objects
  using (bucket_id = 'breath-drill-videos' and public.is_coach());

alter policy "Coach can delete breath drill videos" on storage.objects
  using (bucket_id = 'breath-drill-videos' and public.is_coach());
