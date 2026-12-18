-- Lets a coach invite a client to a real login: email to send the invite
-- to, and when it was last sent. clients.user_id (added in 002) is already
-- the link to the resulting auth.users row once the client signs in.

alter table public.clients
  add column if not exists email text,
  add column if not exists invited_at timestamptz;
