"use client";

import { useState } from "react";
import { drillById, type BreathDrill } from "@/lib/data/breathDrills";
import { BREATH_BLOCKS, type BreathBlock, type BreathSession } from "@/lib/types";
import SessionPlayer, { type PlayerItem } from "@/components/client/SessionPlayer";

const BLOCK_LABELS: Record<BreathBlock, string> = {
  warmup: "Warm-Up",
  repositioning: "Repositioning",
  main: "Main",
  accessory: "Accessory",
  core_breath: "Core Breath",
  finish: "Finish",
};

function buildItems(
  session: BreathSession,
  videoByDrillId: Record<string, string>,
  customDrills: BreathDrill[],
  guideUrlByDrillId: Record<string, string>
): PlayerItem[] {
  return BREATH_BLOCKS.flatMap((block) =>
    (session[block] ?? []).map((row, i) => {
      const drill = drillById(row.drillId) ?? customDrills.find((d) => d.id === row.drillId) ?? null;
      return {
        key: `${block}-${i}`,
        blockLabel: BLOCK_LABELS[block],
        name: drill?.name ?? "(deleted drill)",
        meta: `${row.rounds} rounds · ${row.target} · rest ${row.rest}`,
        notes: row.notes,
        description: drill?.description ?? "",
        videoUrl: videoByDrillId[row.drillId] ?? null,
        guideUrl: guideUrlByDrillId[row.drillId] ?? null,
      };
    })
  );
}

export default function BreathSessionPlayerLauncher({
  session,
  videoByDrillId,
  scheduleEntryId,
  customDrills = [],
  guideUrlByDrillId = {},
}: {
  session: BreathSession;
  videoByDrillId: Record<string, string>;
  scheduleEntryId: string;
  customDrills?: BreathDrill[];
  guideUrlByDrillId?: Record<string, string>;
}) {
  const [open, setOpen] = useState(false);
  const items = buildItems(session, videoByDrillId, customDrills, guideUrlByDrillId);
  if (!items.length) return null;

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="rounded bg-iron-orange px-3 py-1.5 font-heading text-xs uppercase tracking-wide text-off-white transition hover:opacity-90"
      >
        ▶ Play session
      </button>
      {open && (
        <SessionPlayer
          items={items}
          onClose={() => setOpen(false)}
          safetyNote="Stop and breathe normally if you feel dizzy, lightheaded, faint or unwell."
          scheduleEntryId={scheduleEntryId}
        />
      )}
    </>
  );
}
