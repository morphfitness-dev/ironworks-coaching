// Pure summary helpers — no database calls in here. Callers fetch rows with
// the existing coach_id-scoped RLS queries and pass them in. Intentionally a
// simplified first pass: one 30-day window, no auth.users access (no "last
// login"), no per-coach breakdown by session type on the admin side yet.

import type { ScheduleEntry } from "@/lib/types";

export const USAGE_WINDOW_DAYS = 30;

/** Only the fields these helpers actually read — callers can select just these. */
export type UsageScheduleRow = Pick<ScheduleEntry, "session_type" | "date" | "done">;

export type UsageBlock = {
  scheduled: number;
  done: number;
  missed: number;
  /** null means nothing was due yet — show "No sessions due", never 0%. */
  completionRate: number | null;
};

export type ClientUsageSummary = {
  strength: UsageBlock;
  breath: UsageBlock;
  combined: UsageBlock;
  hrvReadingCount: number;
  /** Most recent done-session date or HRV reading date, UTC "YYYY-MM-DD". No
   * real timestamp exists for "done" yet, so this is date-level, not exact. */
  lastActivityAt: string | null;
};

/** Today's date as a UTC "YYYY-MM-DD" key, matching how `schedule.date` is stored. */
export function todayKey(): string {
  return new Date().toISOString().slice(0, 10);
}

export function windowStartKey(days = USAGE_WINDOW_DAYS): string {
  const d = new Date();
  d.setUTCDate(d.getUTCDate() - days);
  return d.toISOString().slice(0, 10);
}

function summarizeBlock(entries: UsageScheduleRow[], today: string): UsageBlock {
  const scheduled = entries.length;
  const done = entries.filter((e) => e.done).length;
  const missed = entries.filter((e) => !e.done && e.date < today).length;
  const denom = done + missed;
  return { scheduled, done, missed, completionRate: denom > 0 ? done / denom : null };
}

/**
 * `entries` should already be filtered to one client and the usage window
 * (e.g. `date >= windowStartKey() and date <= todayKey()`).
 */
export function summarizeClientUsage(
  entries: UsageScheduleRow[],
  hrvReadings: { recorded_at: string }[],
  today: string = todayKey()
): ClientUsageSummary {
  const strengthEntries = entries.filter((e) => e.session_type === "strength");
  const breathEntries = entries.filter((e) => e.session_type === "breath");

  const doneDates = entries.filter((e) => e.done).map((e) => e.date);
  const hrvDates = hrvReadings.map((r) => r.recorded_at.slice(0, 10));
  const lastActivityAt = [...doneDates, ...hrvDates].sort().pop() ?? null;

  return {
    strength: summarizeBlock(strengthEntries, today),
    breath: summarizeBlock(breathEntries, today),
    combined: summarizeBlock(entries, today),
    hrvReadingCount: hrvReadings.length,
    lastActivityAt,
  };
}

/** Coarser rollup for the admin view — combined strength+breath only, no HRV
 * or per-client breakdown. `entries` should span every client of one coach. */
export function summarizeCoachUsage(entries: UsageScheduleRow[], today: string = todayKey()) {
  return summarizeBlock(entries, today);
}
