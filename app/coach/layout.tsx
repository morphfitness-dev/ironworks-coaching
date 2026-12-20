import { redirect } from "next/navigation";
import { requireRole } from "@/lib/auth";
import CoachNav from "@/components/coach/CoachNav";

export default async function CoachLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await requireRole("coach");

  const hasAccess = profile.subscription_status === "active" || profile.subscription_status === "trialing";
  if (!hasAccess) redirect("/billing");

  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <CoachNav />
      {children}
    </main>
  );
}
