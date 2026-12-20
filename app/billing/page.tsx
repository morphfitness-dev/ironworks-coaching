import { redirect } from "next/navigation";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import BillingActions from "@/components/BillingActions";
import type { SubscriptionStatus } from "@/lib/types";

const STATUS_LABEL: Record<NonNullable<SubscriptionStatus>, string> = {
  active: "Active",
  trialing: "Trialing",
  past_due: "Past due",
  canceled: "Canceled",
  incomplete: "Incomplete",
  incomplete_expired: "Incomplete (expired)",
  unpaid: "Unpaid",
  paused: "Paused",
};

export default async function BillingPage({
  searchParams,
}: {
  searchParams: Promise<{ checkout?: string }>;
}) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/login");

  const { data: profile } = await supabase
    .from("users_profile")
    .select("full_name, role, subscription_status")
    .eq("id", user.id)
    .single();
  if (!profile || profile.role !== "coach") redirect("/login");

  const { checkout } = await searchParams;
  const subscriptionStatus = profile.subscription_status as SubscriptionStatus;
  const hasAccess = subscriptionStatus === "active" || subscriptionStatus === "trialing";

  return (
    <main className="mx-auto flex min-h-screen max-w-lg flex-col items-center justify-center gap-6 px-4 text-center">
      <h1 className="text-2xl">Ironworks Coaching — Billing</h1>
      <p className="font-body text-off-white/70">
        {hasAccess
          ? "Your subscription is active — you have full access to the coach dashboard."
          : "Subscribe to unlock the coach dashboard (clients, session builders, calendar, and video libraries)."}
      </p>

      {checkout === "success" && !hasAccess && (
        <p className="font-body text-sm text-off-white/50">
          Payment received — this can take a few seconds to confirm. Refresh if this still shows
          after a moment.
        </p>
      )}
      {checkout === "cancelled" && (
        <p className="font-body text-sm text-off-white/50">Checkout was cancelled — no charge was made.</p>
      )}

      <div className="rounded-lg border border-off-white/10 bg-black/20 px-5 py-3 font-body text-sm text-off-white/70">
        Status:{" "}
        <span className={hasAccess ? "text-emerald-300" : "text-iron-orange"}>
          {subscriptionStatus ? STATUS_LABEL[subscriptionStatus] : "Not subscribed"}
        </span>
      </div>

      <BillingActions hasAccess={hasAccess} />

      {hasAccess && (
        <Link href="/coach" className="font-body text-sm text-off-white/50 hover:text-off-white">
          ← Back to coach dashboard
        </Link>
      )}
    </main>
  );
}
