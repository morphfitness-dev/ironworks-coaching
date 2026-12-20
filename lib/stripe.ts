import "server-only";
import Stripe from "stripe";

/**
 * Server-only Stripe client. Guarded by `server-only` the same way
 * lib/supabase/admin.ts is — the secret key must never reach the browser.
 */
export function createStripeClient() {
  const key = process.env.STRIPE_SECRET_KEY;
  if (!key) {
    throw new Error(
      "STRIPE_SECRET_KEY is not set. Add it in your deployment's environment variables " +
        "(Stripe Dashboard → Developers → API keys → Secret key). This key is server-only; " +
        "it is never sent to the browser."
    );
  }
  return new Stripe(key);
}

export function getStripePriceId(): string {
  const id = process.env.STRIPE_PRICE_ID;
  if (!id) {
    throw new Error(
      "STRIPE_PRICE_ID is not set. Create a recurring Price for the coach subscription " +
        "plan in the Stripe Dashboard (Product catalog → your product → pricing), then add " +
        "its id (starts with 'price_') as this environment variable."
    );
  }
  return id;
}

export function getStripeWebhookSecret(): string {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) {
    throw new Error(
      "STRIPE_WEBHOOK_SECRET is not set. Add it in your deployment's environment variables " +
        "(Stripe Dashboard → Developers → Webhooks → your endpoint → Signing secret)."
    );
  }
  return secret;
}
