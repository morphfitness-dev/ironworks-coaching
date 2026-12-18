-- HRV readings captured from a Bluetooth chest strap (Polar H10/H9, Wahoo
-- TICKR, etc.) via the Web Bluetooth API. Stores the computed RMSSD — not
-- raw RR intervals — since RMSSD (over a known duration) is the
-- comparable, trackable number; the math is in lib/hrv.ts, client-side.
--
-- A reading can be captured by the coach (in person, on their own device)
-- or by the client themselves (on their own supported device) — captured_by
-- just records which. Either way, coach_id is always the client's actual
-- assigned coach, verified server-side by RLS, not trusted from the client.

create table if not exists public.hrv_readings (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients (id) on delete cascade,
  coach_id uuid not null references auth.users (id) on delete cascade,
  captured_by text not null check (captured_by in ('coach', 'client')),
  rmssd_ms numeric not null,
  mean_rr_ms numeric not null,
  mean_hr_bpm numeric not null,
  duration_seconds integer not null,
  sample_count integer not null,
  device_name text,
  recorded_at timestamptz not null default now()
);

alter table public.hrv_readings enable row level security;

grant select, insert, update, delete on public.hrv_readings to authenticated;

create policy "Coach can manage own clients' hrv readings"
  on public.hrv_readings
  for all
  using (coach_id = auth.uid())
  with check (coach_id = auth.uid());

create policy "Client can view own hrv readings"
  on public.hrv_readings
  for select
  using (
    exists (
      select 1 from public.clients c
      where c.id = hrv_readings.client_id and c.user_id = auth.uid()
    )
  );

-- A client may log their own reading, but only against their own client_id
-- and only with the coach_id that client actually belongs to — this is what
-- stops a client from writing a row under a different coach's account.
create policy "Client can insert own hrv readings"
  on public.hrv_readings
  for insert
  with check (
    captured_by = 'client'
    and exists (
      select 1 from public.clients c
      where c.id = hrv_readings.client_id
        and c.user_id = auth.uid()
        and c.coach_id = hrv_readings.coach_id
    )
  );
