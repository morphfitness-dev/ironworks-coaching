-- Logs a client's own Breath Bites practice (components/client/BreathBitesShelf.tsx)
-- so their coach can see it and the admin can track usage over time. Only a
-- drill id, a duration, and a timestamp — nothing about the client's actual
-- in-session performance (no before/after ratings, no stop reasons, nothing
-- the drill pages themselves report beyond duration).

create table if not exists public.breath_bite_completions (
  id uuid primary key default gen_random_uuid(),
  client_id uuid not null references public.clients (id) on delete cascade,
  coach_id uuid not null references auth.users (id) on delete cascade,
  drill_id text not null,
  duration_seconds integer not null check (duration_seconds >= 0 and duration_seconds <= 3600),
  completed_at timestamptz not null default now()
);

alter table public.breath_bite_completions enable row level security;

grant select, insert on public.breath_bite_completions to authenticated;
grant select, insert, update, delete on public.breath_bite_completions to service_role;

-- A client logs only their own practice.
create policy "Client can log own breath bite completions"
  on public.breath_bite_completions
  for insert
  with check (
    exists (
      select 1 from public.clients c
      where c.id = breath_bite_completions.client_id and c.user_id = auth.uid()
    )
  );

create policy "Client can view own breath bite completions"
  on public.breath_bite_completions
  for select
  using (
    exists (
      select 1 from public.clients c
      where c.id = breath_bite_completions.client_id and c.user_id = auth.uid()
    )
  );

-- A coach sees (read-only) their own clients' practice — this is what makes
-- it visible on the coach's client-detail page.
create policy "Coach can view clients' breath bite completions"
  on public.breath_bite_completions
  for select
  using (coach_id = auth.uid());

-- The admin reads everything through the service-role client (app/admin/*),
-- which bypasses RLS entirely but still needed the explicit grant above —
-- same lesson as migration 008.
