import { requireRole } from "@/lib/auth";
import { catInfo, exById, phaseInfo } from "@/lib/data/exercises";
import {
  drillById,
  pillarInfo,
  toBreathDrill,
  type BreathDrill,
  type CustomBreathDrillRow,
} from "@/lib/data/breathDrills";
import { BREATH_GUIDE_PATH, guidedBreathDrillsEnabled } from "@/lib/data/breathGuides";
import { breathBitesEnabled } from "@/lib/data/breathBites";
import HrvMonitor from "@/components/HrvMonitor";
import BreathBitesShelf from "@/components/client/BreathBitesShelf";
import BreathSessionPlayerLauncher from "@/components/client/BreathSessionPlayer";
import StrengthSessionPlayerLauncher from "@/components/client/StrengthSessionPlayer";
import {
  BREATH_BLOCKS,
  type BreathRow,
  type BreathSession,
  type ExerciseRow,
  type HrvReading,
  type ScheduleEntry,
  type TrainingSession,
} from "@/lib/types";

const BLOCK_LABELS: Record<(typeof BREATH_BLOCKS)[number], string> = {
  warmup: "Warm-Up",
  repositioning: "Repositioning",
  main: "Main",
  accessory: "Accessory",
  core_breath: "Core Breath",
  finish: "Finish",
};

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
    .select("id, coach_id")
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

  const { data: breathSessions } = await supabase
    .from("breath_sessions")
    .select("*")
    .eq("client_id", client.id);

  const { data: entries } = await supabase
    .from("schedule")
    .select("*")
    .eq("client_id", client.id)
    .order("date", { ascending: true });

  const { data: hrvReadings } = await supabase
    .from("hrv_readings")
    .select("*")
    .eq("client_id", client.id)
    .order("recorded_at", { ascending: false });

  // Any signed-in user can read breath_drill_videos / exercise_videos (both
  // have the same "auth.uid() is not null" select policy) — no RLS
  // widening needed. Converted to plain objects since a Map isn't
  // serializable across the server/client component boundary.
  const { data: drillVideos } = await supabase.from("breath_drill_videos").select("drill_id, video_url");
  const videoByDrillId: Record<string, string> = Object.fromEntries(
    (drillVideos ?? []).map((v) => [v.drill_id, v.video_url])
  );

  const { data: exerciseVideos } = await supabase.from("exercise_videos").select("exercise_id, video_url");
  const videoByExerciseId: Record<number, string> = Object.fromEntries(
    (exerciseVideos ?? []).map((v) => [v.exercise_id, v.video_url])
  );

  // Admin-added drills (supabase/migrations/012_custom_breath_drills.sql) —
  // same read policy as above, merged in wherever a breath session might
  // reference one by id.
  const { data: customDrillRows } = await supabase.from("breath_drills_custom").select("*");
  const customDrills: BreathDrill[] = (customDrillRows ?? []).map((row) =>
    toBreathDrill(row as CustomBreathDrillRow)
  );

  // Off by default — see lib/data/breathGuides.ts. When off, this is an
  // empty object, so every drill resolves exactly as it did before this
  // feature existed.
  const guideUrlByDrillId: Record<string, string> = guidedBreathDrillsEnabled() ? BREATH_GUIDE_PATH : {};

  const sessionsById = new Map((sessions ?? []).map((s) => [s.id, s as TrainingSession]));
  const breathSessionsById = new Map(
    (breathSessions ?? []).map((s) => [s.id, s as BreathSession])
  );
  const todayKey = new Date().toISOString().slice(0, 10);
  const upcoming = (entries ?? []).filter((e) => e.date >= todayKey) as ScheduleEntry[];
  const past = ((entries ?? []).filter((e) => e.date < todayKey) as ScheduleEntry[]).reverse();

  return (
    <main className="mx-auto max-w-3xl px-4 py-10">
      <h1 className="text-2xl">Your Programme</h1>
      <p className="mt-1 font-body text-off-white/60">Welcome back, {profile.full_name}.</p>

      {breathBitesEnabled() && <BreathBitesShelf />}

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
              <ScheduleCard
                key={e.id}
                entry={e}
                session={e.session_type === "strength" ? sessionsById.get(e.session_id ?? "") : undefined}
                breathSession={
                  e.session_type === "breath" ? breathSessionsById.get(e.breath_session_id ?? "") : undefined
                }
                videoByDrillId={videoByDrillId}
                videoByExerciseId={videoByExerciseId}
                customDrills={customDrills}
                guideUrlByDrillId={guideUrlByDrillId}
              />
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
              <ScheduleCard
                key={e.id}
                entry={e}
                session={e.session_type === "strength" ? sessionsById.get(e.session_id ?? "") : undefined}
                breathSession={
                  e.session_type === "breath" ? breathSessionsById.get(e.breath_session_id ?? "") : undefined
                }
                videoByDrillId={videoByDrillId}
                videoByExerciseId={videoByExerciseId}
                customDrills={customDrills}
                guideUrlByDrillId={guideUrlByDrillId}
                past
              />
            ))}
          </div>
        </section>
      )}

      <section className="mt-10">
        <HrvMonitor
          clientId={client.id}
          coachId={client.coach_id}
          capturedBy="client"
          initialReadings={(hrvReadings ?? []) as HrvReading[]}
        />
      </section>
    </main>
  );
}

function ScheduleCard({
  entry,
  session,
  breathSession,
  videoByDrillId,
  videoByExerciseId,
  customDrills,
  guideUrlByDrillId,
  past,
}: {
  entry: ScheduleEntry;
  session: TrainingSession | undefined;
  breathSession: BreathSession | undefined;
  videoByDrillId: Record<string, string>;
  videoByExerciseId: Record<number, string>;
  customDrills: BreathDrill[];
  guideUrlByDrillId: Record<string, string>;
  past?: boolean;
}) {
  const name = session?.name ?? breathSession?.name ?? "(deleted session)";
  return (
    <details className="group rounded-lg border border-off-white/10 bg-black/20 p-4 open:bg-black/30">
      <summary className="flex cursor-pointer list-none items-center justify-between gap-3">
        <div>
          <span className="font-heading text-sm">{name}</span>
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
          <div>
            <StrengthSessionPlayerLauncher
              session={session}
              videoByExerciseId={videoByExerciseId}
              scheduleEntryId={entry.id}
            />
          </div>
          <SectionRows title="Warm-Up" rows={session.warmup} />
          <SectionRows title="Main Block" rows={session.main} />
          <SectionRows title="Core" rows={session.core} />
          <p className="font-body text-xs text-off-white/40">
            Phase: {phaseInfo(session.phase).label}
          </p>
        </div>
      )}
      {breathSession && (
        <div className="mt-3 flex flex-col gap-4">
          <div>
            <BreathSessionPlayerLauncher
              session={breathSession}
              videoByDrillId={videoByDrillId}
              scheduleEntryId={entry.id}
              customDrills={customDrills}
              guideUrlByDrillId={guideUrlByDrillId}
            />
          </div>
          {BREATH_BLOCKS.map((block) => (
            <BreathSectionRows
              key={block}
              title={BLOCK_LABELS[block]}
              rows={breathSession[block]}
              customDrills={customDrills}
            />
          ))}
          {breathSession.session_focus && (
            <p className="font-body text-xs text-off-white/40">
              Focus: {breathSession.session_focus}
            </p>
          )}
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

function BreathSectionRows({
  title,
  rows,
  customDrills,
}: {
  title: string;
  rows: BreathRow[];
  customDrills: BreathDrill[];
}) {
  if (!rows?.length) return null;
  return (
    <div>
      <h3 className="font-body text-xs uppercase tracking-wide text-off-white/40">{title}</h3>
      <table className="mt-1 w-full border-collapse font-body text-sm">
        <tbody>
          {rows.map((row, i) => {
            const drill = drillById(row.drillId) ?? customDrills.find((d) => d.id === row.drillId) ?? null;
            const pi = pillarInfo(drill?.pillar ?? "");
            return (
              <tr key={i}>
                <td className="border-b border-off-white/5 py-1.5 pr-3">
                  <span
                    className="mr-1.5 inline-block h-2 w-2 rounded-full align-middle"
                    style={{ backgroundColor: pi.color }}
                  />
                  {drill?.name ?? "(deleted drill)"}
                </td>
                <td className="border-b border-off-white/5 py-1.5 pr-3 font-mono text-off-white/70">
                  {row.rounds} rounds
                </td>
                <td className="border-b border-off-white/5 py-1.5 pr-3 font-mono text-off-white/70">
                  {row.target}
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
