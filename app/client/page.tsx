import { requireRole } from "@/lib/auth";
import { catInfo, exById, phaseInfo } from "@/lib/data/exercises";
import type { ExerciseRow, ScheduleEntry, TrainingSession } from "@/lib/types";

function fmtDate(s: string) {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d).toLocaleDateString(undefined, {
    weekday: "short",
    month: "short",
    day: "numeric",
  });
}

export default async function ClientDashboard() {
  const { supabase, user, profile } = await requireRole("client");

  const { data: client } = await supabase
    .from("clients")
    .select("id")
    .eq("user_id", user.id)
    .maybeSingle();

  if (!client) {
    return (
      <main className="mx-auto max-w-2xl px-4 py-16 text-center">
        <h1 className="text-2xl">Welcome, {profile.full_name}</h1>
        <p className="mt-4 font-body text-off-white/60">
          Your coach hasn&rsquo;t linked your account to a client profile yet. Once they do,
          your scheduled sessions will show up here.
        </p>
      </main>
    );
  }

  const { data: sessions } = await supabase
    .from("sessions")
    .select("*")
    .eq("client_id", client.id);

  const { data: entries } = await supabase
    .from("schedule")
    .select("*")
    .eq("client_id", client.id)
    .order("date", { ascending: true });

  const sessionsById = new Map((sessions ?? []).map((s) => [s.id, s as TrainingSession]));
  const todayKey = new Date().toISOString().slice(0, 10);
  const upcoming = (entries ?? []).filter((e) => e.date >= todayKey) as ScheduleEntry[];
  const past = ((entries ?? []).filter((e) => e.date < todayKey) as ScheduleEntry[]).reverse();

  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-2xl">Your Programme</h1>
      <p className="mt-1 font-body text-off-white/60">Welcome back, {profile.full_name}.</p>

      <section className="mt-8">
        <h2 className="font-body text-xs uppercase tracking-wide text-off-white/40">
          Upcoming Sessions
        </h2>
        {!upcoming.length ? (
          <p className="mt-3 font-body text-sm text-off-white/50">
            Nothing scheduled yet — check back once your coach sets up your next session.
          </p>
        ) : (
          <div className="mt-3 flex flex-col gap-2">
            {upcoming.map((e) => (
              <ScheduleCard key={e.id} entry={e} session={sessionsById.get(e.session_id)} />
            ))}
          </div>
        )}
      </section>

      {past.length > 0 && (
        <section className="mt-10">
          <h2 className="font-body text-xs uppercase tracking-wide text-off-white/40">
            Past Sessions
          </h2>
          <div className="mt-3 flex flex-col gap-2">
            {past.slice(0, 20).map((e) => (
              <ScheduleCard key={e.id} entry={e} session={sessionsById.get(e.session_id)} past />
            ))}
          </div>
        </section>
      )}
    </main>
  );
}

function ScheduleCard({
  entry,
  session,
  past,
}: {
  entry: ScheduleEntry;
  session: TrainingSession | undefined;
  past?: boolean;
}) {
  return (
    <details className="group rounded-lg border border-off-white/10 bg-black/20 p-4 open:bg-black/30">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3">
        <div>
          <span className="font-heading text-sm">{session?.name ?? "(deleted session)"}</span>
          <span className="ml-2 font-mono text-xs text-off-white/50">{fmtDate(entry.date)}</span>
          {entry.time && <span className="ml-1 font-mono text-xs text-off-white/50">{entry.time}</span>}
        </div>
        {past ? (
          <span
            className={`rounded-full border px-2 py-0.5 font-body text-xs ${
              entry.done
                ? "border-emerald-400/40 text-emerald-300"
                : "border-red-400/40 text-red-300"
            }`}
          >
            {entry.done ? "Completed" : "Missed"}
          </span>
        ) : (
          <span className="font-body text-xs text-off-white/40 group-open:hidden">Details ▾</span>
        )}
      </summary>
      {entry.note && <p className="mt-2 font-body text-sm text-off-white/60">{entry.note}</p>}
      {session && (
        <div className="mt-3 flex flex-col gap-4">
          <SectionRows title="Warm-Up" rows={session.warmup} />
          <SectionRows title="Main Block" rows={session.main} />
          <SectionRows title="Core" rows={session.core} />
          <p className="font-body text-xs text-off-white/40">
            Phase: {phaseInfo(session.phase).label}
          </p>
        </div>
      )}
    </details>
  );
}

function SectionRows({ title, rows }: { title: string; rows: ExerciseRow[] }) {
  if (!rows?.length) return null;
  return (
    <div>
      <h3 className="font-body text-xs uppercase tracking-wide text-off-white/40">{title}</h3>
      <table className="mt-1 w-full border-collapse font-body text-sm">
        <tbody>
          {rows.map((row, i) => {
            const ex = exById(row.exId);
            const ci = catInfo(ex?.cat ?? "");
            return (
              <tr key={i}>
                <td className="border-b border-off-white/5 py-1.5 pr-3">
                  <span
                    className="mr-1.5 inline-block h-2 w-2 rounded-full align-middle"
                    style={{ backgroundColor: ci.color }}
                  />
                  {ex?.name ?? "(deleted exercise)"}
                </td>
                <td className="border-b border-off-white/5 py-1.5 pr-3 font-mono text-off-white/70">
                  {row.sets} × {row.reps}
                </td>
                <td className="border-b border-off-white/5 py-1.5 pr-3 font-mono text-off-white/70">
                  {row.wt}
                </td>
                <td className="border-b border-off-white/5 py-1.5 text-off-white/50">
                  {row.notes}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
