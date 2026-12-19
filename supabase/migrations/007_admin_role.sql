-- Add an 'admin' role: a third layer above coaches that can create and
-- deactivate coach accounts. Admins don't own clients/sessions/etc. directly
-- (coach_id keeps scoping those to the coach who owns them) — all admin
-- actions go through the service-role admin client in app/admin/actions.ts,
-- which bypasses RLS, so no new row-level policies are needed here.
alter table public.users_profile drop constraint users_profile_role_check;
alter table public.users_profile
  add constraint users_profile_role_check check (role in ('coach', 'client', 'admin'));
