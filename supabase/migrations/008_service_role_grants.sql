-- The service-role client (lib/supabase/admin.ts) still goes through
-- PostgREST for .from() queries — bypassing RLS is not the same as having a
-- table-level GRANT, and migrations so far only ever granted access to
-- `authenticated`. This is the same lesson from migrations 001/002 (RLS
-- policies alone don't grant PostgREST access), just for `service_role`.
-- app/admin/actions.ts's listCoaches() is the first code path that queries a
-- table directly with the service-role client, which is why this surfaced now.
grant usage on schema public to service_role;
grant select, insert, update, delete on public.users_profile to service_role;
grant select, insert, update, delete on public.clients to service_role;
grant select, insert, update, delete on public.sessions to service_role;
grant select, insert, update, delete on public.schedule to service_role;
grant select, insert, update, delete on public.exercise_videos to service_role;
grant select, insert, update, delete on public.breath_drill_videos to service_role;
grant select, insert, update, delete on public.breath_sessions to service_role;
grant select, insert, update, delete on public.hrv_readings to service_role;
