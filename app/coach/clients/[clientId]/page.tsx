import Link from "next/link";
import { requireRole } from "@/lib/auth";
import { phaseInfo } from "@/lib/data/exercises";
import { summarizeClientUsage, todayKey, windowStartKey, USAGE_WINDOW_DAYS, type UsageBlock } from "@/lib/usage";
import type { ScheduleEntry } from "@/lib/types";

export default async function ClientOverviewPage({
  params,
}: {
  params: Promise<{ clientId: string }>;
}) {
  const { clientId } = await params;
  const { supabase, user } = await requireRole("coach");

  const { data: client } = await supabase
    .from("clients")
    .select("*")
    .eq("id", clientId)
    .eq("coach_id", user.id)
    .single();

  const { data: sessions } = await supabase
    .from("sessions")
    .select("id, name, phase, warmup, main, core")
    .eq("client_id", clientId)
    .order("created_at", { ascending: false });

  const { data: breathSessions } = await supabase
    .from("breath_sessions")
    .select("id, name, session_focus, warmup, repositioning, main, accessory, core_breath, finish")
    .eq("client_id", clientId)
    .order("created_at", { ascending: false });

  // Same coach_id-scoped server client as everything else on this page —
  // RLS does the isolation, no service role involved.
  const { data: scheduleEntries } = await supabase
    .from("schedule")
    .select("*")
    .eq("client_id", clientId)
    .gte("date", windowStartKey())
    .lte("date", todayKey());

  const { data: hrvReadings } = await supabase
    .from("hrv_readings")
    .select("recorded_at")
    .eq("client_id", clientId)
    .gte("recorded_at", windowStartKey());

  const usage = summarizeClientUsage((scheduleEntries ?? []) as ScheduleEntry[], hrvReadings ?? []);
  const hasStrengthSessions = (sessions?.length ?? 0) > 0;
  const hasBreathSessions = (breathSessions?.length ?? 0) > 0;

  return (
    <div className="flex flex-col gap-6">
      <div className="rounded-lg border border-off-white/10 bg-black/20 p-5">
        <h2 className="font-body text-xs uppercase tracking-wide text-off-white/40">Notes</h2>
        <p className="mt-2 font-body text-sm text-off-white/80">
          {client?.note || <span className="text-off-white/30">No notes on file.</span>}
        </p>
      </div>

      <div className="rounded-lg border border-off-white/10 bg-black/20 p-5">
        <h2 className="font-body text-xs uppercase tracking-wide text-off-white/40">
          Activity (last {USAGE_WINDOW_DAYS} days)
        </h2>
        <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
          <ActivityRow label="Strength" block={usage.strength} assigned={hasStrengthSessions} />
          <ActivityRow label="Breath" block={usage.breath} assigned={hasBreathSessions} />
          <ActivityRow label="Combined" block={usage.combined} assigned={hasStrengthSessions || hasBreathSessions} />
        </div>
        <div className="mt-4 flex flex-wrap gap-x-6 gap-y-1 font-body text-xs text-off-white/50">
          <span>HRV readings: {usage.hrvReadingCount}</span>
          <span>
            Last activity:{" "}
            {usage.lastActivityAt
              ? new Date(usage.lastActivityAt).toLocaleDateString(undefined, {
                  month: "short",
                  day: "numeric",
                })
              : "None yet"}
          </span>
        </div>
      </div>

      <div>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-heading text-lg">Sessions</h2>
          <Link
            href={`/coach/clients/${clientId}/builder`}
            className="rounded bg-iron-orange px-3 py-1.5 font-heading text-sm uppercase tracking-wide text-off-white transition hover:opacity-90"
          >
            + Build a session
          </Link>
        </div>

        {!sessions?.length ? (
          <p className="font-body text-sm text-off-white/50">
            No sessions yet for this client.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {sessions.map((s) => (
              <Link
                key={s.id}
                href={`/coach/clients/${clientId}/builder?session=${s.id}`}
                className="rounded-lg border border-off-white/10 bg-black/20 p-4 transition hover:border-iron-orange/60"
              >
                <h3 className="font-heading text-sm">{s.name}</h3>
                <p className="mt-1 font-mono text-xs text-off-white/40">
                  {phaseInfo(s.phase).label} ·{" "}
                  {(s.warmup?.length ?? 0) + (s.main?.length ?? 0) + (s.core?.length ?? 0)}{" "}
                  exercises
                </p>
              </Link>
            ))}
          </div>
        )}
      </div>

      <div>
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-heading text-lg">Breath Sessions</h2>
          <Link
            href={`/coach/clients/${clientId}/breath-builder`}
            className="rounded bg-iron-orange px-3 py-1.5 font-heading text-sm uppercase tracking-wide text-off-white transition hover:opacity-90"
          >
            + Build a breath session
          </Link>
        </div>

        {!breathSessions?.length ? (
          <p className="font-body text-sm text-off-white/50">
            No breath sessions yet for this client.
          </p>
        ) : (
          <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {breathSessions.map((s) => (
              <Link
                key={s.id}
                href={`/coach/clients/${clientId}/breath-builder?session=${s.id}`}
                className="rounded-lg border border-off-white/10 bg-black/20 p-4 transition hover:border-iron-orange/60"
              >
                <h3 className="font-heading text-sm">{s.name}</h3>
                <p className="mt-1 font-mono text-xs text-off-white/40">
                  {s.session_focus || "—"} ·{" "}
                  {(s.warmup?.length ?? 0) +
                    (s.repositioning?.length ?? 0) +
                    (s.main?.length ?? 0) +
                    (s.accessory?.length ?? 0) +
                    (s.core_breath?.length ?? 0) +
                    (s.finish?.length ?? 0)}{" "}
                  drills
                </p>
              </Link>
            ))}
          </div>
        )}
      </div>

      <div>
        <Link
          href={`/coach/clients/${clientId}/calendar`}
          className="font-body text-sm text-off-white/60 underline decoration-off-white/20 hover:text-iron-orange"
        >
          Go to {client?.name}&rsquo;s calendar →
        </Link>
      </div>
    </div>
  );
}

function ActivityRow({
  label,
  block,
  assigned,
}: {
  label: string;
  block: UsageBlock;
  assigned: boolean;
}) {
  const display = !assigned
    ? "None assigned"
    : block.completionRate === null
    ? "No sessions due"
    : `${Math.round(block.completionRate * 100)}%`;

  return (
    <div className="rounded border border-off-white/10 px-3 py-2">
      <div className="font-body text-xs uppercase tracking-wide text-off-white/40">{label}</div>
      <div className="mt-1 font-mono text-lg text-off-white">{display}</div>
      {assigned && block.completionRate !== null && (
        <div className="mt-0.5 font-body text-[11px] text-off-white/40">
          {block.done} done · {block.missed} missed
          {block.avgComfort !== null && <> · avg comfort {block.avgComfort.toFixed(1)}/5</>}
        </div>
      )}
    </div>
  );
}
