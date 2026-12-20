"use server";

import { headers } from "next/headers";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createStripeClient, getStripePriceId } from "@/lib/stripe";

async function requireCoach() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated.");

  const { data: profile } = await supabase
    .from("users_profile")
    .select("full_name, stripe_customer_id")
    .eq("id", user.id)
    .single();
  if (!profile) throw new Error("Profile not found.");

  return { supabase, user, profile };
}

async function siteOrigin() {
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host");
  const proto = h.get("x-forwarded-proto") ?? "https";
  return `${proto}://${host}`;
}

// Redirects the browser straight to a Stripe-hosted Checkout page. The
// subscription only actually gets marked active once the webhook (not this
// redirect) fires — Stripe is the source of truth, this just starts the flow.
export async function startCheckout() {
  const { user, profile } = await requireCoach();
  const origin = await siteOrigin();
  const stripe = createStripeClient();

  const session = await stripe.checkout.sessions.create({
    mode: "subscription",
    line_items: [{ price: getStripePriceId(), quantity: 1 }],
    customer: profile.stripe_customer_id ?? undefined,
    customer_email: profile.stripe_customer_id ? undefined : user.email ?? undefined,
    client_reference_id: user.id,
    subscription_data: { metadata: { user_id: user.id } },
    success_url: `${origin}/billing?checkout=success`,
    cancel_url: `${origin}/billing?checkout=cancelled`,
  });

  if (!session.url) throw new Error("Could not start checkout.");
  redirect(session.url);
}

// Stripe's own hosted page for a coach to update payment method, see
// invoices, or cancel — nothing about it is built here beyond this link.
export async function openBillingPortal() {
  const { profile } = await requireCoach();
  if (!profile.stripe_customer_id) throw new Error("No billing account yet — subscribe first.");

  const origin = await siteOrigin();
  const stripe = createStripeClient();

  const session = await stripe.billingPortal.sessions.create({
    customer: profile.stripe_customer_id,
    return_url: `${origin}/billing`,
  });

  redirect(session.url);
}
