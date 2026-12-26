// Pure summary helper for breath_bite_completions rows — no database calls
// here, same pattern as lib/usage.ts. Callers fetch rows with their own
// RLS-scoped query and pass them in.

export type BreathBiteCompletionRow = {
  drill_id: string;
  duration_seconds: number;
};

export type BreathBiteSummary = {
  count: number;
  totalMinutes: number;
  /** Sorted by minutes practiced, most first. */
  byDrill: { drillId: string; count: number; minutes: number }[];
};

export function summarizeBreathBites(rows: BreathBiteCompletionRow[]): BreathBiteSummary {
  const totals = new Map<string, { count: number; seconds: number }>();
  for (const row of rows) {
    const current = totals.get(row.drill_id) ?? { count: 0, seconds: 0 };
    current.count += 1;
    current.seconds += row.duration_seconds;
    totals.set(row.drill_id, current);
  }

  const byDrill = Array.from(totals.entries())
    .map(([drillId, t]) => ({ drillId, count: t.count, minutes: t.seconds / 60 }))
    .sort((a, b) => b.minutes - a.minutes);

  const totalSeconds = rows.reduce((sum, row) => sum + row.duration_seconds, 0);
  return { count: rows.length, totalMinutes: totalSeconds / 60, byDrill };
}
