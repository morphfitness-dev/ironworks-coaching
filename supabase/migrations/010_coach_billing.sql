-- Coach subscription billing (coach pays to use the platform). One row per
-- coach already exists in users_profile; these columns track their Stripe
-- state. null stripe_customer_id/subscription_status means "never
-- subscribed" — the /coach layout gate treats anything other than
-- 'active'/'trialing' as not having access, redirecting to /billing.
--
-- IMPORTANT, read before enabling the gate: any coach account that already
-- existed before this migration (including the original, pre-admin-system
-- coach account) will have subscription_status = null and get redirected to
-- /billing the next time they load any /coach page, same as a brand-new
-- unpaid coach. If you don't want that, grandfather existing coaches first:
--
--   update public.users_profile set subscription_status = 'active'
--   where role = 'coach' and subscription_status is null;

alter table public.users_profile
  add column if not exists stripe_customer_id text,
  add column if not exists stripe_subscription_id text,
  add column if not exists subscription_status text;
