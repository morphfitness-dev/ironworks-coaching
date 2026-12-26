import { requireRole } from "@/lib/auth";
import { createAdminClient } from "@/lib/supabase/admin";
import BreathBitesChart from "@/components/admin/BreathBitesChart";

// How far back to pull raw rows — the chart buckets and filters client-side
// from there, so this just bounds how much ever gets fetched at once.
const WINDOW_DAYS = 180;

export default async function AdminBreathBitesPage() {
  await requireRole("admin");
  const admin = createAdminClient();

  const windowStartAt = new Date(Date.now() - WINDOW_DAYS * 24 * 60 * 60 * 1000).toISOString();
  const { data: rows } = await admin
    .from("breath_bite_completions")
    .select("drill_id, duration_seconds, completed_at")
    .gte("completed_at", windowStartAt)
    .order("completed_at", { ascending: true });

  return (
    <>
      <h1 className="text-2xl">Breath Bites Usage</h1>
      <p className="mt-1 font-body text-sm text-off-white/60">
        Every client&rsquo;s self-serve practice, across every coach, over the last {WINDOW_DAYS}{" "}
        days.
      </p>
      <div className="mt-6">
        <BreathBitesChart rows={rows ?? []} />
      </div>
    </>
  );
}
