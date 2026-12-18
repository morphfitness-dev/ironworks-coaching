-- Breath work sessions, built to the shape of the coach's "Session Template"
-- sheet: WARM-UP / REPOSITIONING / MAIN / ACCESSORY / CORE BREATH / FINISH
-- blocks (each a list of drill rows with Rounds/Target/Rest/Notes, not
-- Sets/Reps/Weight), plus a weekly Daily Practice table in place of the
-- strength builder's single Weekly Cardio block. Drill identity (name,
-- pillar, minutes, hold flag) is static app data in lib/data/breathDrills.ts
-- — only the row's rounds/target/rest/notes are session-specific.

create table if not exists public.breath_sessions (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients (id) on delete cascade,
  coach_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  name text not null default 'Untitled breath session',
  session_focus text not null default '',
  warmup jsonb not null default '[]'::jsonb,
  repositioning jsonb not null default '[]'::jsonb,
  main jsonb not null default '[]'::jsonb,
  accessory jsonb not null default '[]'::jsonb,
  core_breath jsonb not null default '[]'::jsonb,
  finish jsonb not null default '[]'::jsonb,
  daily_practice jsonb not null default '[]'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.breath_sessions enable row level security;

grant select, insert, update, delete on public.breath_sessions to authenticated;

create policy "Coach can manage own breath sessions"
  on public.breath_sessions
  for all
  using (coach_id = auth.uid())
  with check (coach_id = auth.uid());

create policy "Client can view own breath sessions"
  on public.breath_sessions
  for select
  using (
    exists (
      select 1 from public.clients c
      where c.id = breath_sessions.client_id and c.user_id = auth.uid()
    )
  );

-- ---------------------------------------------------------------------------
-- schedule: let a calendar entry point at either a strength session or a
-- breath session, discriminated by session_type. Existing rows all default
-- to 'strength' with session_id already populated, so this is backward
-- compatible with 002's schema.
-- ---------------------------------------------------------------------------
alter table public.schedule
  add column if not exists session_type text not null default 'strength'
    check (session_type in ('strength', 'breath'));

alter table public.schedule
  alter column session_id drop not null;

alter table public.schedule
  add column if not exists breath_session_id uuid references public.breath_sessions (id) on delete cascade;

alter table public.schedule
  drop constraint if exists schedule_session_type_match;

alter table public.schedule
  add constraint schedule_session_type_match check (
    (session_type = 'strength' and session_id is not null and breath_session_id is null)
    or
    (session_type = 'breath' and breath_session_id is not null and session_id is null)
  );
