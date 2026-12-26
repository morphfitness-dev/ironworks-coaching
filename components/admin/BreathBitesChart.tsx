"use client";

import { useMemo, useState } from "react";
import { drillById } from "@/lib/data/breathDrills";
import { BREATH_BITE_IDS } from "@/lib/data/breathBites";

type Row = { drill_id: string; duration_seconds: number; completed_at: string };
type Granularity = "day" | "week" | "month";

// Fixed order — this is both the stacking order and the legend order, and it
// never changes with the data (color follows the entity, not its rank).
// Each hex is validated (see dataviz skill) against this app's dark surface.
const DRILL_COLOR: Record<string, string> = {
  NU: "#338ced",
  HM: "#00a888",
  RB: "#d28e05",
  B2: "#e24d8b",
  B3: "#0aac23",
  MF6: "#9887ef",
};

const GRANULARITIES: { key: Granularity; label: string }[] = [
  { key: "day", label: "Day" },
  { key: "week", label: "Week" },
  { key: "month", label: "Month" },
];

function bucketKey(iso: string, granularity: Granularity): string {
  const d = new Date(iso);
  if (granularity === "month") return d.toISOString().slice(0, 7);
  if (granularity === "day") return d.toISOString().slice(0, 10);
  const dow = (d.getUTCDay() + 6) % 7; // 0=Mon..6=Sun
  const monday = new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate() - dow));
  return monday.toISOString().slice(0, 10);
}

function nextBucket(key: string, granularity: Granularity): string {
  if (granularity === "month") {
    const [y, m] = key.split("-").map(Number);
    const d = new Date(Date.UTC(y, m - 1 + 1, 1));
    return d.toISOString().slice(0, 7);
  }
  const d = new Date(`${key}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + (granularity === "week" ? 7 : 1));
  return d.toISOString().slice(0, 10);
}

function bucketLabel(key: string, granularity: Granularity): string {
  if (granularity === "month") {
    const [y, m] = key.split("-").map(Number);
    // Full year, not "2-digit" — "Oct 26" would read as the 26th, not 2026.
    return new Date(Date.UTC(y, m - 1, 1)).toLocaleDateString(undefined, {
      month: "short",
      year: "numeric",
      timeZone: "UTC",
    });
  }
  return new Date(`${key}T00:00:00Z`).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
    timeZone: "UTC",
  });
}

type Bucket = { key: string; label: string; minutesByDrill: Record<string, number> };

function buildBuckets(rows: Row[], granularity: Granularity): Bucket[] {
  if (!rows.length) return [];

  const totals = new Map<string, Record<string, number>>();
  for (const row of rows) {
    const key = bucketKey(row.completed_at, granularity);
    const entry = totals.get(key) ?? {};
    entry[row.drill_id] = (entry[row.drill_id] ?? 0) + row.duration_seconds / 60;
    totals.set(key, entry);
  }

  const sortedKeys = Array.from(totals.keys()).sort();
  const firstKey = sortedKeys[0];
  const lastKey = sortedKeys[sortedKeys.length - 1];

  const buckets: Bucket[] = [];
  let cursor = firstKey;
  // Filling every bucket in range (not just ones with data) so a gap in
  // practice reads as a real gap, not a skipped period.
  while (cursor <= lastKey) {
    buckets.push({ key: cursor, label: bucketLabel(cursor, granularity), minutesByDrill: totals.get(cursor) ?? {} });
    cursor = nextBucket(cursor, granularity);
  }
  return buckets;
}

const BAR_MAX_WIDTH = 24;
const BAR_GAP = 6;
const SEGMENT_GAP = 2;
const CHART_HEIGHT = 240;

export default function BreathBitesChart({ rows }: { rows: Row[] }) {
  const [granularity, setGranularity] = useState<Granularity>("week");
  const [hoverIdx, setHoverIdx] = useState<number | null>(null);

  const buckets = useMemo(() => buildBuckets(rows, granularity), [rows, granularity]);

  const totalMinutes = rows.reduce((sum, r) => sum + r.duration_seconds / 60, 0);
  const totalCount = rows.length;

  const byDrillAllTime = useMemo(() => {
    const totals = new Map<string, number>();
    for (const row of rows) {
      totals.set(row.drill_id, (totals.get(row.drill_id) ?? 0) + row.duration_seconds / 60);
    }
    return totals;
  }, [rows]);
  const topDrillId = Array.from(byDrillAllTime.entries()).sort((a, b) => b[1] - a[1])[0]?.[0] ?? null;

  if (!rows.length) {
    return (
      <p className="font-body text-sm text-off-white/50">
        No Breath Bites practice logged yet in this window.
      </p>
    );
  }

  const maxStack = Math.max(1, ...buckets.map((b) => Object.values(b.minutesByDrill).reduce((a, c) => a + c, 0)));
  // Floor keeps a short series spaced across a full-width chart instead of
  // bunching on the left; once there are enough buckets to need it, width
  // grows past the floor and the wrapper's overflow-x-auto takes over.
  const plotWidth = Math.max(buckets.length * (BAR_MAX_WIDTH + BAR_GAP), 860);
  const slotWidth = plotWidth / buckets.length;
  const barWidth = Math.min(BAR_MAX_WIDTH, slotWidth - BAR_GAP);

  function yFor(minutes: number) {
    return (minutes / maxStack) * (CHART_HEIGHT - 24);
  }

  return (
    <div className="flex flex-col gap-5">
      <div className="flex flex-wrap gap-4">
        <StatTile label="Total minutes" value={totalMinutes.toFixed(0)} />
        <StatTile label="Total practices" value={String(totalCount)} />
        <StatTile label="Most practiced" value={topDrillId ? drillById(topDrillId)?.name ?? topDrillId : "—"} />
      </div>

      <div className="flex gap-1">
        {GRANULARITIES.map((g) => (
          <button
            key={g.key}
            onClick={() => setGranularity(g.key)}
            className={`rounded border px-3 py-1.5 font-body text-xs uppercase tracking-wide transition ${
              granularity === g.key
                ? "border-iron-orange text-iron-orange"
                : "border-off-white/20 text-off-white/60 hover:text-off-white"
            }`}
          >
            {g.label}
          </button>
        ))}
      </div>

      <div className="relative overflow-x-auto rounded-lg border border-off-white/10 bg-black/20 p-4">
        <svg width={plotWidth} height={CHART_HEIGHT + 24} className="overflow-visible">
          {/* baseline */}
          <line
            x1={0}
            y1={CHART_HEIGHT}
            x2={plotWidth}
            y2={CHART_HEIGHT}
            stroke="#3a3f45"
            strokeWidth={1}
          />
          {buckets.map((b, i) => {
            const slotX = i * slotWidth;
            const barX = slotX + (slotWidth - barWidth) / 2;
            let yCursor = CHART_HEIGHT;
            const segments = BREATH_BITE_IDS.map((drillId) => {
              const minutes = b.minutesByDrill[drillId] ?? 0;
              if (minutes <= 0) return null;
              const h = Math.max(0, yFor(minutes) - SEGMENT_GAP);
              const top = yCursor - h;
              yCursor = top - SEGMENT_GAP;
              return { drillId, top, height: h };
            }).filter((s): s is { drillId: string; top: number; height: number } => !!s);
            const topSegment = segments[segments.length - 1];

            return (
              <g key={b.key}>
                {segments.map((s) => {
                  const isTop = s === topSegment;
                  return isTop ? (
                    <path
                      key={s.drillId}
                      d={roundedTopRectPath(barX, s.top, barWidth, s.height, 4)}
                      fill={DRILL_COLOR[s.drillId]}
                    />
                  ) : (
                    <rect
                      key={s.drillId}
                      x={barX}
                      y={s.top}
                      width={barWidth}
                      height={s.height}
                      fill={DRILL_COLOR[s.drillId]}
                    />
                  );
                })}
                {/* full-slot invisible hit target, bigger than the painted bar */}
                <rect
                  x={slotX}
                  y={0}
                  width={slotWidth}
                  height={CHART_HEIGHT}
                  fill="transparent"
                  tabIndex={0}
                  role="img"
                  aria-label={`${b.label}: ${Object.entries(b.minutesByDrill)
                    .map(([id, m]) => `${drillById(id)?.name ?? id} ${m.toFixed(0)} min`)
                    .join(", ") || "no practice"}`}
                  onMouseEnter={() => setHoverIdx(i)}
                  onMouseLeave={() => setHoverIdx((cur) => (cur === i ? null : cur))}
                  onFocus={() => setHoverIdx(i)}
                  onBlur={() => setHoverIdx((cur) => (cur === i ? null : cur))}
                  className="cursor-pointer outline-none"
                />
                {(i === 0 || i === buckets.length - 1 || i % Math.ceil(buckets.length / 6) === 0) && (
                  <text
                    x={slotX + slotWidth / 2}
                    y={CHART_HEIGHT + 16}
                    textAnchor="middle"
                    className="font-mono text-[10px]"
                    fill="#8a93a3"
                  >
                    {b.label}
                  </text>
                )}
              </g>
            );
          })}
        </svg>

        {hoverIdx !== null && (
          <Tooltip bucket={buckets[hoverIdx]} />
        )}
      </div>

      <div className="flex flex-wrap gap-x-4 gap-y-2">
        {BREATH_BITE_IDS.map((id) => (
          <div key={id} className="flex items-center gap-1.5">
            <span
              className="h-2.5 w-2.5 rounded-sm"
              style={{ backgroundColor: DRILL_COLOR[id] }}
            />
            <span className="font-body text-xs text-off-white/70">{drillById(id)?.name ?? id}</span>
          </div>
        ))}
      </div>
    </div>
  );
}

function Tooltip({ bucket }: { bucket: Bucket }) {
  const entries = BREATH_BITE_IDS.map((id) => ({
    id,
    minutes: bucket.minutesByDrill[id] ?? 0,
  }));
  const total = entries.reduce((sum, e) => sum + e.minutes, 0);

  return (
    <div className="pointer-events-none absolute left-4 top-4 rounded-lg border border-off-white/15 bg-graphite px-3 py-2 shadow-lg">
      <div className="font-body text-xs text-off-white/50">{bucket.label}</div>
      <div className="mt-1 flex flex-col gap-0.5">
        {entries.map((e) => (
          <div key={e.id} className="flex items-center gap-2 font-body text-xs">
            <span
              className="h-2 w-2 flex-shrink-0 rounded-sm"
              style={{ backgroundColor: DRILL_COLOR[e.id] }}
            />
            <span className="font-mono text-off-white">{e.minutes.toFixed(0)} min</span>
            <span className="text-off-white/60">{drillById(e.id)?.name ?? e.id}</span>
          </div>
        ))}
      </div>
      <div className="mt-1.5 border-t border-off-white/10 pt-1 font-mono text-xs text-off-white/80">
        Total: {total.toFixed(0)} min
      </div>
    </div>
  );
}

function StatTile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded border border-off-white/10 px-3 py-2">
      <div className="font-body text-xs uppercase tracking-wide text-off-white/40">{label}</div>
      <div className="mt-1 font-mono text-lg text-off-white">{value}</div>
    </div>
  );
}

function roundedTopRectPath(x: number, y: number, width: number, height: number, radius: number) {
  const r = Math.min(radius, width / 2, Math.max(height, 0));
  if (height <= 0) return "";
  return `M${x},${y + height} L${x},${y + r} Q${x},${y} ${x + r},${y} L${x + width - r},${y} Q${
    x + width
  },${y} ${x + width},${y + r} L${x + width},${y + height} Z`;
}
