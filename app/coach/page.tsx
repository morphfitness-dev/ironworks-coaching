import Link from "next/link";
import { requireRole } from "@/lib/auth";

export default async function CoachDashboard() {
  const { supabase, user, profile } = await requireRole("coach");

  const { count: clientCount } = await supabase
    .from("clients")
    .select("id", { count: "exact", head: true })
    .eq("coach_id", user.id);

  const todayKey = new Date().toISOString().slice(0, 10);
  const { count: todayCount } = await supabase
    .from("schedule")
    .select("id", { count: "exact", head: true })
    .eq("coach_id", user.id)
    .eq("date", todayKey);

  return (
    <>
      <h1 className="text-3xl">Coach Dashboard</h1>
      <p className="mt-2 font-body text-off-white/70">Welcome back, {profile.full_name}.</p>

      <div className="mt-8 grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="rounded-lg border border-off-white/10 bg-black/20 p-5">
          <div className="font-mono text-3xl text-iron-orange">{clientCount ?? 0}</div>
          <div className="mt-1 font-body text-sm text-off-white/60">Clients on your roster</div>
        </div>
        <div className="rounded-lg border border-off-white/10 bg-black/20 p-5">
          <div className="font-mono text-3xl text-iron-orange">{todayCount ?? 0}</div>
          <div className="mt-1 font-body text-sm text-off-white/60">Sessions scheduled today</div>
        </div>
      </div>

      <div className="mt-8 flex flex-wrap gap-3">
        <Link
          href="/coach/clients"
          className="rounded bg-iron-orange px-4 py-2 font-heading uppercase tracking-wide text-off-white transition hover:opacity-90"
        >
          Manage Clients
        </Link>
        <Link
          href="/coach/library"
          className="rounded border border-off-white/20 px-4 py-2 font-heading uppercase tracking-wide text-off-white/80 transition hover:border-iron-orange hover:text-iron-orange"
        >
          Strength Library
        </Link>
        <Link
          href="/coach/breath-library"
          className="rounded border border-off-white/20 px-4 py-2 font-heading uppercase tracking-wide text-off-white/80 transition hover:border-iron-orange hover:text-iron-orange"
        >
          Breath Library
        </Link>
      </div>
    </>
  );
}
