-- Lets the admin add brand-new breath drills to the library — beyond the 43
-- ported from the original workbook (lib/data/breathDrills.ts's BREATH_DRILLS,
-- which stays exactly as-is and untouched) — without a code change and
-- redeploy for every new one. Mirrors the static BreathDrill shape, minus
-- `level` and `tags`, which nothing in the app actually reads.

create table if not exists public.breath_drills_custom (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  pillar text not null,
  category text not null default '',
  trains text not null default '',
  description text not null default '',
  minutes numeric not null default 0,
  position text not null default 'Seated',
  hold boolean not null default false,
  health_flag_rule text not null default '',
  video_url text,
  storage_path text,
  created_at timestamptz not null default now()
);

alter table public.breath_drills_custom enable row level security;

-- Everyone signed in can read it — the coach's library browse, the breath
-- session builder's drill picker, and the client's guided player all need
-- to resolve these the same way they already resolve the static drills.
-- Only the admin ever writes, through app/admin/library-actions.ts's
-- service-role client (same reason migration 008 had to grant service_role
-- explicit table access: RLS bypass isn't a table-level GRANT) — there's no
-- coach/client write policy here at all, matching how video uploads are
-- already admin-only.
grant select on public.breath_drills_custom to authenticated;
grant select, insert, update, delete on public.breath_drills_custom to service_role;

create policy "Any signed-in user can view custom breath drills"
  on public.breath_drills_custom
  for select
  using (auth.uid() is not null);
