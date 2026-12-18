-- A demo clip URL for a static breath drill id (see lib/data/breathDrills.ts).
-- Mirrors exercise_videos (002_coaching_data.sql) exactly, except the key is
-- text (drill ids like "FB12", "B2") instead of an integer — a separate
-- table and bucket because the breath library is a separate library, not
-- wired into the strength session builder.

create table if not exists public.breath_drill_videos (
  drill_id text primary key,
  video_url text not null,
  storage_path text not null,
  uploaded_at timestamptz not null default now()
);

alter table public.breath_drill_videos enable row level security;

grant select, insert, update, delete on public.breath_drill_videos to authenticated;

create policy "Any signed-in user can view breath drill videos"
  on public.breath_drill_videos
  for select
  using (auth.uid() is not null);

create policy "Coach can manage breath drill videos"
  on public.breath_drill_videos
  for all
  using (
    exists (select 1 from public.users_profile up where up.id = auth.uid() and up.role = 'coach')
  )
  with check (
    exists (select 1 from public.users_profile up where up.id = auth.uid() and up.role = 'coach')
  );

-- ---------------------------------------------------------------------------
-- Storage: a public bucket for breath drill demo clips, separate from
-- exercise-videos.
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('breath-drill-videos', 'breath-drill-videos', true)
on conflict (id) do nothing;

create policy "Coach can upload breath drill videos"
  on storage.objects
  for insert
  with check (
    bucket_id = 'breath-drill-videos'
    and exists (select 1 from public.users_profile up where up.id = auth.uid() and up.role = 'coach')
  );

create policy "Coach can update breath drill videos"
  on storage.objects
  for update
  using (
    bucket_id = 'breath-drill-videos'
    and exists (select 1 from public.users_profile up where up.id = auth.uid() and up.role = 'coach')
  );

create policy "Coach can delete breath drill videos"
  on storage.objects
  for delete
  using (
    bucket_id = 'breath-drill-videos'
    and exists (select 1 from public.users_profile up where up.id = auth.uid() and up.role = 'coach')
  );
