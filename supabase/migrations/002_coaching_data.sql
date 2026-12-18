-- Clients, program sessions, the coach's calendar, and per-exercise demo videos.
-- Exercise identity (name/category/plane/group) is static app data in
-- lib/data/exercises.ts — only the uploaded video for an exercise is dynamic,
-- so that's the only exercise-related table here.

-- ---------------------------------------------------------------------------
-- clients: the coach's roster. user_id is nullable because, for now, clients
-- are coach-entered roster rows with no login of their own — it gets filled
-- in once the client-invite flow (a later stage) links a real auth account.
-- ---------------------------------------------------------------------------
create table if not exists public.clients (
  id uuid primary key default gen_random_uuid(),
  coach_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  user_id uuid references auth.users (id) on delete set null,
  name text not null,
  note text not null default '',
  created_at timestamptz not null default now()
);

alter table public.clients enable row level security;

grant select, insert, update, delete on public.clients to authenticated;

create policy "Coach can manage own clients"
  on public.clients
  for all
  using (coach_id = auth.uid())
  with check (coach_id = auth.uid());

create policy "Client can view own client record"
  on public.clients
  for select
  using (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- sessions: a saved programme (warm-up / main / core blocks + weekly cardio)
-- built for one client.
-- ---------------------------------------------------------------------------
create table if not exists public.sessions (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients (id) on delete cascade,
  coach_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  name text not null default 'Untitled session',
  phase text not null default 'hypertrophy' check (phase in ('endurance', 'hypertrophy', 'strength', 'power')),
  warmup jsonb not null default '[]'::jsonb,
  main jsonb not null default '[]'::jsonb,
  core jsonb not null default '[]'::jsonb,
  cardio jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.sessions enable row level security;

grant select, insert, update, delete on public.sessions to authenticated;

create policy "Coach can manage own sessions"
  on public.sessions
  for all
  using (coach_id = auth.uid())
  with check (coach_id = auth.uid());

create policy "Client can view own sessions"
  on public.sessions
  for select
  using (
    exists (
      select 1 from public.clients c
      where c.id = sessions.client_id and c.user_id = auth.uid()
    )
  );

-- ---------------------------------------------------------------------------
-- schedule: calendar entries assigning a saved session to a client on a date.
-- A weekly-repeating schedule is expanded into one row per occurrence at
-- creation time (mirrors how the prototype built its calendar).
-- ---------------------------------------------------------------------------
create table if not exists public.schedule (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients (id) on delete cascade,
  session_id uuid not null references public.sessions (id) on delete cascade,
  coach_id uuid not null references auth.users (id) on delete cascade default auth.uid(),
  date date not null,
  time text not null default '',
  note text not null default '',
  done boolean not null default false,
  created_at timestamptz not null default now()
);

alter table public.schedule enable row level security;

grant select, insert, update, delete on public.schedule to authenticated;

create policy "Coach can manage own schedule"
  on public.schedule
  for all
  using (coach_id = auth.uid())
  with check (coach_id = auth.uid());

create policy "Client can view own schedule"
  on public.schedule
  for select
  using (
    exists (
      select 1 from public.clients c
      where c.id = schedule.client_id and c.user_id = auth.uid()
    )
  );

-- ---------------------------------------------------------------------------
-- exercise_videos: a demo clip URL for a static exercise id (see
-- lib/data/exercises.ts). Sparse — only exercises the coach has filmed have
-- a row here.
-- ---------------------------------------------------------------------------
create table if not exists public.exercise_videos (
  exercise_id integer primary key,
  video_url text not null,
  storage_path text not null,
  uploaded_at timestamptz not null default now()
);

alter table public.exercise_videos enable row level security;

grant select, insert, update, delete on public.exercise_videos to authenticated;

create policy "Any signed-in user can view exercise videos"
  on public.exercise_videos
  for select
  using (auth.uid() is not null);

create policy "Coach can manage exercise videos"
  on public.exercise_videos
  for all
  using (
    exists (select 1 from public.users_profile up where up.id = auth.uid() and up.role = 'coach')
  )
  with check (
    exists (select 1 from public.users_profile up where up.id = auth.uid() and up.role = 'coach')
  );

-- ---------------------------------------------------------------------------
-- Storage: a public bucket for exercise demo clips. Public so clips can be
-- played back from a plain URL; writes are still restricted to coaches.
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('exercise-videos', 'exercise-videos', true)
on conflict (id) do nothing;

create policy "Coach can upload exercise videos"
  on storage.objects
  for insert
  with check (
    bucket_id = 'exercise-videos'
    and exists (select 1 from public.users_profile up where up.id = auth.uid() and up.role = 'coach')
  );

create policy "Coach can update exercise videos"
  on storage.objects
  for update
  using (
    bucket_id = 'exercise-videos'
    and exists (select 1 from public.users_profile up where up.id = auth.uid() and up.role = 'coach')
  );

create policy "Coach can delete exercise videos"
  on storage.objects
  for delete
  using (
    bucket_id = 'exercise-videos'
    and exists (select 1 from public.users_profile up where up.id = auth.uid() and up.role = 'coach')
  );
