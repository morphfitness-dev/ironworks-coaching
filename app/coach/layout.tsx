import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import CoachNav from "@/components/coach/CoachNav";

export default async function CoachLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await requireRole("coach");

  // Off by default — set REQUIRE_COACH_SUBSCRIPTION=true once you're ready to start
  // charging (e.g. after a free cohort period). With it unset, every coach gets in
  // regardless of subscription_status, so you don't need to touch this file or
  // grandfather anyone by hand to run a free trial first.
  const gateEnabled = process.env.REQUIRE_COACH_SUBSCRIPTION === "true";
  const hasAccess =
    !gateEnabled ||
    profile.subscription_status === "active" ||
    profile.subscription_status === "trialing";
  if (!hasAccess) redirect("/billing");

  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <CoachNav />
      {children}
    </main>
  );
}
