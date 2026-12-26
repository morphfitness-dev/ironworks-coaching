# Ironworks Coaching

Scaffold for the Ironworks Coaching web app.

## Tech Stack

- **Framework:** Next.js (App Router, TypeScript)
- **Styling:** Tailwind CSS
- **Database + Auth:** Supabase (`@supabase/ssr`)

## Getting Started

### 1. Install dependencies

```bash
npm install
```

### 2. Configure environment variables

```bash
cp .env.example .env.local
```

Fill in `.env.local` with your Supabase project's values (Project Settings → API):

- `NEXT_PUBLIC_SUPABASE_URL`
- `NEXT_PUBLIC_SUPABASE_ANON_KEY`
- `SUPABASE_SERVICE_ROLE_KEY` (server-only, never exposed to the client — **required**: the
  client invite flow uses it, via the Admin API, to create a client's auth account)

Then, for the coach subscription billing layer (see "Stripe billing setup" below for how to
get each of these from your Stripe dashboard):

- `STRIPE_SECRET_KEY` (server-only)
- `STRIPE_PRICE_ID` — the recurring Price coaches are charged
- `STRIPE_WEBHOOK_SECRET` — verifies that webhook requests really came from Stripe

Optionally, to turn on the interactive guided breath drills (see the Features section
below):

- `ENABLE_GUIDED_BREATH_DRILLS` — leave unset (or `false`) to change nothing; set to
  `"true"` to use them in place of a plain video for the 21 drills that have one. No
  database involved either way — flipping it back off fully reverts the behavior.
- `ENABLE_BREATH_BITES` — leave unset (or `false`) to hide the self-serve "Breath Bites"
  shelf on the client dashboard; set to `"true"` to show it. Independent of the flag
  above and of everything else in the app — no database involved either way.

### 3. Run the database migrations

In the Supabase SQL editor, run, in order:

1. `supabase/migrations/001_users_profile.sql` — creates `users_profile`, its RLS policy,
   and a trigger that auto-populates a profile row whenever a new `auth.users` row is
   created.
2. `supabase/migrations/002_coaching_data.sql` — creates `clients`, `sessions`, `schedule`,
   and `exercise_videos`, their RLS policies, and the public `exercise-videos` storage
   bucket used for demo clip uploads.
3. `supabase/migrations/003_breath_drill_videos.sql` — creates `breath_drill_videos`, its
   RLS policies, and the public `breath-drill-videos` storage bucket for the breath library.
4. `supabase/migrations/004_breath_sessions.sql` — creates `breath_sessions` (and its RLS
   policies), and alters `schedule` to add `session_type` + `breath_session_id` so a
   calendar entry can point at either a strength session or a breath session.
5. `supabase/migrations/005_hrv_readings.sql` — creates `hrv_readings` and its RLS
   policies (coach manages their clients' readings; a client may insert/view only their
   own, and only under their actual assigned coach).
6. `supabase/migrations/006_client_invites.sql` — adds nullable `email` and `invited_at`
   columns to `clients`, used by the invite flow.
7. `supabase/migrations/007_admin_role.sql` — widens `users_profile.role` to allow
   `'admin'` alongside `'coach'`/`'client'`.
8. `supabase/migrations/008_service_role_grants.sql` — grants the `service_role`
   Postgres role table access (same reason as the `authenticated` grants below: RLS
   bypass isn't a table-level `GRANT`). Needed for `/admin`'s coach list.
9. `supabase/migrations/009_is_coach_function.sql` — adds a `security definer`
   `is_coach()` helper and points the video-upload storage policies at it. Not actually
   relied on by the app anymore (see the Strength Library feature note below for why),
   but harmless to run and kept in case a similar coach-permission check is useful later.
10. `supabase/migrations/010_coach_billing.sql` — adds `stripe_customer_id`,
    `stripe_subscription_id`, and `subscription_status` to `users_profile`. **Run this
    one regardless of your billing timeline** — `requireRole()` (used by every
    role-protected page) selects `subscription_status`, so the app breaks for everyone
    if this column doesn't exist yet. It's purely additive and safe to run any time.
11. `supabase/migrations/011_client_session_complete.sql` — adds `done_at` and `comfort`
    (a 1-5 int, nullable) to `schedule`, plus a new RLS policy letting a client update only
    their *own* schedule row, and a `BEFORE UPDATE` trigger that blocks a client from
    changing anything on that row besides `done`/`done_at`/`comfort` (RLS alone can't
    restrict which *columns* are writable, only which rows). The coach's existing
    unrestricted write access to `schedule` is unchanged.
12. `supabase/migrations/012_custom_breath_drills.sql` — creates `breath_drills_custom`,
    for admin-added breath drills beyond the static 43 in
    `lib/data/breathDrills.ts` (which this never touches). Read-only for everyone signed
    in; only the admin writes to it, through the service-role client, same as video
    uploads.
13. `supabase/migrations/013_breath_bite_completions.sql` — creates
    `breath_bite_completions` (drill id, duration, timestamp — nothing else) so a
    client's own Breath Bites practice (see Features below) is visible to their coach
    and trackable by the admin. A client can only insert/view their own rows; a coach
    can view (read-only) their own clients' rows; the admin reads everything through
    the service-role client.

### Stripe billing setup

Coaches pay a recurring subscription to use the platform; access to `/coach` *can* be
gated on having an active (or trialing) subscription, enforced in
`app/coach/layout.tsx`, which reads `subscription_status` from `users_profile` (kept in
sync by a webhook, not by the browser redirect after checkout — Stripe is the source of
truth).

**The gate is off by default.** Set `REQUIRE_COACH_SUBSCRIPTION=true` as an environment
variable only once you're ready to actually require payment — with it unset, every coach
gets into `/coach` regardless of `subscription_status`, so you can run a free cohort
first without touching any code or manually grandfathering anyone. `/billing` itself
still works either way, so coaches can subscribe voluntarily before the gate is on if
you want real Stripe data flowing in while you test.

1. **Create a Product + Price** in the Stripe dashboard (Product catalog → Add product) —
   a single recurring price (e.g. monthly). Copy its Price id (starts with `price_`) into
   `STRIPE_PRICE_ID`.
2. **Get your secret key**: Developers → API keys → Secret key → `STRIPE_SECRET_KEY`. Use
   a test-mode key while developing; switch to the live key only once you're ready to
   charge real cards.
3. **Add a webhook endpoint**: Developers → Webhooks → Add endpoint, URL
   `https://your-deployed-url/api/stripe/webhook`, events: `checkout.session.completed`,
   `customer.subscription.updated`, `customer.subscription.deleted`. Copy its **Signing
   secret** into `STRIPE_WEBHOOK_SECRET`.
4. **Enable the Customer Portal** (Settings → Billing → Customer portal) — this is the
   Stripe-hosted page a coach uses to update their card or cancel; `/billing`'s "Manage
   billing" button just opens it, nothing custom is built for it here.
5. Run migration 010 above (see its note — do this regardless of timeline).
6. **When you're ready to require payment**: add `REQUIRE_COACH_SUBSCRIPTION=true` to
   your environment variables and redeploy. Until then, leave it unset.
7. Redeploy with the Stripe env vars set, then test the full loop: sign in as a
   coach with no subscription → (if the gate is on) redirected to `/billing` → Subscribe
   → complete Stripe's test checkout (card `4242 4242 4242 4242`, any future date/CVC) →
   redirected back →
   within a few seconds `/coach` should be reachable (the webhook needs a moment to land).

All migrations grant table access to the `authenticated` role explicitly. RLS policies
only control which *rows* a role can see — PostgREST also needs that table-level grant, or
every request returns 401 regardless of how correct the policies are. If you ran an earlier
version of these migrations and are seeing 401s on `users_profile`, `clients`, `sessions`,
`schedule`, `exercise_videos`, or `breath_drill_videos`, run this once in the SQL editor to
patch it:

```sql
grant usage on schema public to authenticated;
grant select, insert, update, delete on public.users_profile to authenticated;
grant select, insert, update, delete on public.clients to authenticated;
grant select, insert, update, delete on public.sessions to authenticated;
grant select, insert, update, delete on public.schedule to authenticated;
grant select, insert, update, delete on public.exercise_videos to authenticated;
grant select, insert, update, delete on public.breath_drill_videos to authenticated;
```

### 4. Create accounts

There is no public sign-up page.

- **The first admin account** has to be created by hand, once: create the user directly
  in the Supabase dashboard (Authentication → Users → Add User) with metadata
  `{ "full_name": "...", "role": "admin" }`, or create it as any role and then run
  `update public.users_profile set role = 'admin' where id = '<their user id>';` in the
  SQL editor. From then on, that admin creates every other account from `/admin`.
- **Coach accounts** are created by an admin at `/admin` (**+ Add coach**) — this
  generates a random password and shows it once, right there in the UI, for the admin to
  send the coach themselves (text, email, in person — whatever's reliable). No email is
  sent by the app. Coaches sign in at `/login` with that email and password, same as the
  original coach account.
- **Client accounts** are created the same way: a coach adds the client on
  `/coach/clients`, clicks **+ Create login**, enters their email, and gets a generated
  password to relay to the client themselves. Clients also sign in at `/login`.
- Either an admin or a coach can **reset a password** at any time (a "Reset password"
  action on the coach/client card) — this generates a new one and immediately invalidates
  the old one; the new password is shown once, the same way.
- This deliberately avoids depending on outbound email at all for sign-in, after running
  into repeated deliverability issues (SMTP/DNS setup, email templates) with the earlier
  passwordless-code approach. A dormant OTP-code flow still exists at `/client-login` /
  `components/ClientCodeLoginForm.tsx` if you want to revisit it later, but nothing in the
  app links to it anymore.

### 5. Run the app

```bash
npm run dev
```

Visit http://localhost:3000. Logged-out users are sent to `/login`. After login, admins
land on `/admin`, coaches land on `/coach`, and clients land on `/client`; middleware
enforces that a user can only reach the area matching their role.

## Deployment

This repo is just the app — the Next.js project root is the repo root, so no base/root
directory override is needed on any host.

**Vercel (recommended):** Add New → Project → Import this repo. It auto-detects Next.js.
Add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`,
`SUPABASE_SERVICE_ROLE_KEY`, `STRIPE_SECRET_KEY`, `STRIPE_PRICE_ID`, and
`STRIPE_WEBHOOK_SECRET` under Environment Variables, then deploy.

**Netlify:** Add new site → Import an existing project → connect this repo. The
`netlify.toml` here handles the build command and Next.js runtime plugin automatically.
Add the same six environment variables, then deploy.

All are required in production, not just locally — `SUPABASE_SERVICE_ROLE_KEY` is
used server-side by the client invite flow, the admin coach-creation flow, and the
`/admin` coach list; the Stripe vars are used by `/billing` and the webhook route. If
any is missing, those pages fail with a generic "server-side exception" error (check
your host's function/runtime logs to see the real cause — it'll say which env var isn't
set).

## Features

- **Admin** (`/admin`) — a third account layer above coaches: create a coach account
  (generates a password shown once for the admin to relay, same as a client login — see
  "Create accounts" above) and deactivate / reactivate one later (blocks sign-in via
  Supabase's own ban mechanism, not just an app-level flag). Admins don't see other
  coaches' clients, sessions, or data — every other table stays scoped to `coach_id`
  exactly as before; this only manages *accounts*. Admins also manage both video
  libraries — see below.
- **Coach billing** (`/billing`) — coaches pay a recurring subscription to use the
  platform via Stripe Checkout. `/coach` access *can* be gated on an active/trialing
  subscription (`app/coach/layout.tsx`), enforced server-side, not just hidden in the UI
  — but only when `REQUIRE_COACH_SUBSCRIPTION=true` is set; it's off by default, so you
  can run a free cohort before requiring payment. A Stripe webhook
  (`/api/stripe/webhook`) is the source of truth for subscription status, kept on
  `users_profile`; the post-checkout redirect itself never marks anyone subscribed. The
  admin's coach list shows each coach's billing status and links out to their Stripe
  customer record. See "Stripe billing setup" above for the one-time dashboard
  configuration this needs.
- **Strength Library** (`/coach/library` to browse; `/admin/library` to upload) — the
  127-exercise taxonomy (warm-up, lower body, push, pull, core, accessory, cardio),
  filterable by category, shared across every coach. Only the admin uploads/replaces demo
  clips; coaches get a read-only browse-and-preview view. Uploads go through a signed
  upload URL (`app/admin/library-actions.ts`, using the service-role client) straight from
  the browser to Supabase Storage — not a coach-session storage write, which is
  deliberate: coach-scoped `storage.objects` RLS policies for this turned out to be
  unreliable in practice (see migration `009`'s comment for what was tried and why it was
  abandoned), and a signed upload URL needs no storage RLS permissions at all.
- **Breath Library** (`/coach/breath-library` to browse; `/admin/breath-library` to
  upload) — a separate breath-work taxonomy (Assessment, Biomechanics, Biochemistry,
  Neurophysiology, Movement Freedom, Breath Bites pillars), starting from the 43 drills
  ported from the coach's breath-work workbook. Same browse/upload split and
  signed-upload-URL mechanism as the strength library, with a safety badge on breath-hold
  drills. The admin can also add brand-new drills from this page ("+ Add drill") — name,
  pillar, category, position, minutes, description, and an optional demo clip (can be
  added later instead); these live in `breath_drills_custom` (migration `012`), not in
  `lib/data/breathDrills.ts`'s static list, so adding one needs no code change or
  redeploy. A custom drill shows up immediately in the breath session builder's drill
  picker and the client's guided player, exactly like the built-in 43 — only a custom
  drill can be deleted outright ("Delete drill" in its modal); the static ones can't be
  removed from here.
- **Clients** (`/coach/clients`) — add/delete roster entries with notes (injuries, goals,
  restrictions); each client has their own Overview, Session Builder, Breath Builder, and
  Calendar.
- **Session Builder** (`/coach/clients/[id]/builder`) — build a strength programme per
  client: warm-up / main / core exercise blocks (sets, reps, weight, notes, rest) plus a
  weekly cardio block, targeted at a training phase (endurance/hypertrophy/strength/power).
- **Breath Builder** (`/coach/clients/[id]/breath-builder`) — build a breath-work session
  per client, matching the coach's Session Template: Warm-Up / Repositioning / Main /
  Accessory / Core Breath / Finish blocks (each a list of drills with rounds, target,
  rest, notes — pulled from the Breath Library) plus a 7-day Daily Practice table.
- **Calendar** (`/coach/clients/[id]/calendar`) — schedule either a strength or breath
  session on a date, with an optional weekly repeat (up to 26 weeks out); mark sessions
  complete; a month grid shows upcoming/done/missed sessions of both types together. A
  session the client completed themselves (via the guided player's post-session check)
  shows its 1-5 comfort rating alongside "Done," both in the Today list and as a tooltip
  on the month grid — a coach-marked "done" with no rating looks the same as before.
- **Client login creation** (`/coach/clients`, **+ Create login**) — a coach creates a
  client's login with a generated password to relay themselves; the client then signs in
  at `/login`. See "Create accounts" above.
- **Client dashboard** (`/client`) — a read-only view of the signed-in client's own
  upcoming and past sessions, strength and breath alike. Shows an empty state until the
  coach creates that client's login.
- **Guided session player** (a "▶ Play session" button on any session in `/client`) —
  full-screen, auto-advancing video playback through a session's drills/exercises in
  block order, like a guided class. One persistent `<video>` element (swapping `src`
  between items, not remounting) so autoplay permission from the first tap carries
  through the whole session; falls back to a "Tap to play" button if the browser still
  blocks it (common for the very first video). A drill/exercise with no uploaded video
  shows its description for 8 seconds, then moves on automatically. "Auto-play next" can
  be switched off to require a manual tap between each one. Shared between strength and
  breath sessions (`components/client/SessionPlayer.tsx`), with a thin builder per
  session type. No client-side screening flag exists for breath-hold drills — see
  `components/coach/BreathLibraryBrowser.tsx`'s safety badge for the only place that's
  surfaced today (a coach-facing warning, not an automatic gate).
- **Guided breath drills** (21 of the breath library's drills, behind `ENABLE_GUIDED_BREATH_DRILLS`
  — off by default) — in place of a plain video, these play as an interactive, self-paced
  guide: a "breathing orb" animation timed by synthesised audio cues, optional before/after
  check-ins, and a built-in safety flow if the client stops early. Each is one static HTML
  file (`public/breath-guides/*.html`, ported from a pre-alpha build of this app — no server
  code of ours runs for them) shown in an iframe inside the session player, opened with
  `?assignmentId=<schedule entry id>` so the page recognizes it's embedded (hides its own
  back link, shows its own "Save & finish"). Because these are multi-minute, self-paced
  practices rather than a short clip, the player never auto-advances past one — it waits for
  the page's own completion message (`window.postMessage({tbc: true, ...})`, a convention
  the drill files define) and then shows a manual "Continue" button. The id → file mapping
  lives in `lib/data/breathGuides.ts`; turning the flag off (or deleting the files) fully
  reverts every drill to its previous video/no-video behavior — no migration, no stored
  data, nothing in the database is involved either way.
- **Breath Bites** (`/client`, behind `ENABLE_BREATH_BITES` — off by default) — a shelf of
  6 short, self-serve breathing drills (Nose Unblocking, Humming Exhale, Recovery
  Breathing, Physiological Sigh, Box Breathing, Left-Nostril Breathing) a client can
  launch any time on their own, with no coach scheduling involved — meant to give the
  client some independence between sessions, not to replace what the coach assigns.
  Ported from the same pre-alpha build as the guided drills above, each is a small
  self-contained static page (`public/breath-bites/*.html`; Left-Nostril Breathing
  reuses the MF6 guide file already in `public/breath-guides/`) shown the same
  iframe-plus-postMessage way, via `components/client/BreathBitesShelf.tsx`. Unlike the
  guided drills, these have no "embedded" mode to detect — they always show their own
  Save/Finish button regardless of how they're opened. Independent of
  `ENABLE_GUIDED_BREATH_DRILLS` — turning this flag off just removes the shelf;
  nothing to clean up either way. Each completion (drill id, duration, timestamp —
  nothing about how the client actually did, no ratings) is logged via
  `logBreathBite()` in `app/client/actions.ts` and saved in the background the
  moment the drill reports finishing, so closing out never blocks on it. From
  there:
  - The client's own coach sees a rollup (count, total minutes, a per-drill
    breakdown) on that client's detail page (`/coach/clients/[id]`) — see the
    Coach Breath Bites visibility note below.
  - The admin sees usage across every coach and client on `/admin/breath-bites`
    — total minutes, total practices, the most-practiced drill, and a stacked
    bar chart of minutes per drill over time, togglable between day/week/month
    buckets (week is the default — enough signal without being noisy at a
    small cohort's volume). Built by hand in SVG, no charting library.
- **Coach Breath Bites visibility** (`/coach/clients/[id]`) — a card showing that
  client's own self-serve practice over the last 30 days (`USAGE_WINDOW_DAYS`): total
  practices, total minutes, and a per-drill breakdown. Reads `breath_bite_completions`
  the same coach-scoped way as everything else on that page — no service role
  involved, RLS restricts it to that coach's own clients automatically.
- **Post-session check** (end of the guided player) — after the last drill/exercise, the
  client rates how comfortable the session felt (1 easy – 5 hard) and taps "Save and
  finish," which marks that schedule entry done (feeding the same `done`/`done_at` the
  coach's calendar and the Activity/usage summaries already read — so a client actually
  finishing a session now shows up there, not just a coach manually checking it off) and
  records the rating. "Close without saving" exits without marking anything done. A
  failed save shows a plain error and keeps the rating on screen so nothing is lost. Only
  `done`, `done_at`, and `comfort` are writable by the client — a `BEFORE UPDATE` trigger
  (migration `011`) blocks any other column, since the RLS policy alone only restricts
  *which row*, not which columns on it. No free text, health details, IP address, or
  device info is ever stored — just the rating and a timestamp
  (`app/client/actions.ts`'s `completeSession`). The client's own ratings also roll up
  into an average-comfort figure on the coach's client-detail Activity card
  (`lib/usage.ts`'s `UsageBlock.avgComfort`) — rows without a rating (anything a coach
  marked done by hand) are simply excluded from that average, not counted as a 0.
- **Heart Rate Variability** (coach: `/coach/clients/[id]/hrv`; client: a section on
  `/client`) — connects to a Bluetooth heart rate monitor via the Web Bluetooth API,
  records a short resting session, and computes **RMSSD** (root mean square of successive
  differences) — the standard time-domain HRV metric — from real beat-to-beat RR
  intervals, not averaged BPM. Two hard limitations worth knowing:
  - **Device**: needs a strap that actually broadcasts RR intervals over Bluetooth (Polar
    H10/H9, Wahoo TICKR). Most wrist-based optical heart rate monitors don't expose RR
    intervals, or are too noisy to trust — there's no formula that makes BPM-only data
    into accurate HRV, so this deliberately doesn't try.
  - **Browser**: Web Bluetooth only works in Chromium-based browsers (Chrome/Edge) on
    desktop or Android. It does not work in Safari, and Apple blocks it entirely on iOS —
    the page detects this and shows a plain message instead of failing silently.
  - Readings are saved to `hrv_readings` and shown as a trend (sparkline + history table);
    either the coach (in person) or the client (on their own supported device) can capture
    one, each tagged by who captured it.

## Project Structure

```
/app                               App Router routes
  /login                           Password sign-in for every role (coach, client, admin)
  /client-login                    Dormant OTP-code sign-in — unused, no longer linked
  /admin                           Admin area (role-protected): create/deactivate coaches,
                                    reset coach passwords, upload videos for both libraries
    library-actions.ts             Signed-upload-URL server actions (service-role client)
    /breath-bites                  Platform-wide Breath Bites usage chart (service-role client)
  /coach                           Coach area (role-protected)
    /library                       Strength video library (read-only browse/preview)
    /breath-library                Breath drill video library (read-only browse/preview)
    /clients                       Client roster + login creation/password reset
    /clients/[clientId]            Client overview / builder / breath-builder / calendar / hrv
    actions.ts                     Server actions (all coach mutations)
  /client                          Client's read-only dashboard incl. HRV (role-protected)
  /billing                         Coach-facing Stripe Checkout/Portal page (not gated —
                                    reachable even without an active subscription)
  /api/stripe/webhook               Stripe webhook route handler (subscription status sync)
/components                        Shared + coach UI components
/components/HrvMonitor.tsx         Shared Bluetooth HRV capture UI (coach + client)
/components/ClientCodeLoginForm.tsx  Dormant OTP-code sign-in UI, only /client-login uses it
/components/PasswordDisplay.tsx    Copyable one-time password display (coach + admin)
/components/BillingActions.tsx     Subscribe / Manage billing buttons (calls Stripe actions)
/components/client/SessionPlayer.tsx          Shared full-screen guided-session video player
/components/client/BreathSessionPlayer.tsx    Builds player items from a breath session
/components/client/StrengthSessionPlayer.tsx  Builds player items from a strength session
/components/client/BreathBitesShelf.tsx       Self-serve Breath Bites shelf + its own small player
/components/admin/BreathBitesChart.tsx        Day/week/month stacked-bar usage chart (hand-rolled SVG)
/public/breath-guides/*.html        Interactive guided-drill pages (ENABLE_GUIDED_BREATH_DRILLS)
/public/breath-bites/*.html         Self-serve Breath Bites pages (ENABLE_BREATH_BITES)
/lib/password.ts                   Generates the one-time passwords shown to coach/admin
/lib/data/exercises.ts             Static strength exercise/category/phase taxonomy
/lib/data/breathDrills.ts          Static breath drill/pillar taxonomy
/lib/data/breathGuides.ts          Drill id → guided-page path map + the feature-flag check
/lib/data/breathBites.ts           Breath Bite id → page path map + the feature-flag check
/lib/breathBiteStats.ts            Pure rollup helper for breath_bite_completions rows
/lib/hrv.ts                        BLE heart-rate parsing + RMSSD calculation
/lib/supabase                      Browser, server, and middleware Supabase clients
/lib/supabase/admin.ts             Service-role client (server-only; client account creation)
/lib/stripe.ts                     Server-only Stripe client + env var validation
/lib/auth.ts                       Shared role-guard helper for server components
/lib/types.ts                      Shared TypeScript types
/supabase/migrations               SQL migrations
middleware.ts                      Role-based route protection
```

## Design

Dark, athletic aesthetic: graphite background (`#111417`), iron-orange accent
(`#E4572E`), off-white text (`#F3F1EB`). Headings use Oswald (uppercase), body copy uses
Inter, and numeric data (sets/reps/weights) uses JetBrains Mono.
