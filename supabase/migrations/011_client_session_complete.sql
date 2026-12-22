-- Lets a client mark their own scheduled session done from the session
-- player, recording when and an optional 1-5 comfort rating. No free text,
-- no health details, no device/IP info — just a timestamp and a small int.

alter table public.schedule
  add column if not exists done_at timestamptz,
  add column if not exists comfort smallint;

alter table public.schedule
  drop constraint if exists schedule_comfort_range;
alter table public.schedule
  add constraint schedule_comfort_range check (comfort is null or (comfort between 1 and 5));

-- RLS alone only restricts which ROWS a client can touch, not which
-- COLUMNS — this policy makes the row available for update; the trigger
-- below is what actually stops a client from changing anything besides
-- done/done_at/comfort on it (e.g. the coach's note, the date, session_id).
create policy "Client can complete own schedule entries"
  on public.schedule
  for update
  using (
    exists (
      select 1 from public.clients c
      where c.id = schedule.client_id and c.user_id = auth.uid()
    )
  )
  with check (
    exists (
      select 1 from public.clients c
      where c.id = schedule.client_id and c.user_id = auth.uid()
    )
  );

create or replace function public.guard_client_schedule_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  -- The row's own coach keeps full, unrestricted write access, exactly as
  -- today — this guard only applies to anyone else (i.e. the client).
  if auth.uid() = new.coach_id then
    return new;
  end if;
  if new.client_id is distinct from old.client_id
     or new.coach_id is distinct from old.coach_id
     or new.session_id is distinct from old.session_id
     or new.session_type is distinct from old.session_type
     or new.breath_session_id is distinct from old.breath_session_id
     or new.date is distinct from old.date
     or new.time is distinct from old.time
     or new.note is distinct from old.note then
    raise exception 'Clients may only update done, done_at, and comfort.';
  end if;
  return new;
end;
$$;

drop trigger if exists guard_client_schedule_update on public.schedule;
create trigger guard_client_schedule_update
  before update on public.schedule
  for each row execute function public.guard_client_schedule_update();
