"use client";

import { useState } from "react";
import { exById } from "@/lib/data/exercises";
import type { TrainingSession } from "@/lib/types";
import SessionPlayer, { type PlayerItem } from "@/components/client/SessionPlayer";

const BLOCK_LABELS = {
  warmup: "Warm-Up",
  main: "Main Block",
  core: "Core",
} as const;

function buildItems(session: TrainingSession, videoByExerciseId: Record<number, string>): PlayerItem[] {
  return (["warmup", "main", "core"] as const).flatMap((block) =>
    (session[block] ?? []).map((row, i) => {
      const ex = exById(row.exId);
      return {
        key: `${block}-${i}`,
        blockLabel: BLOCK_LABELS[block],
        name: ex?.name ?? "(deleted exercise)",
        meta: `${row.sets} sets × ${row.reps} reps${row.wt ? ` · ${row.wt}` : ""}${
          row.rest ? ` · rest ${row.rest}` : ""
        }`,
        notes: row.notes,
        description: "",
        videoUrl: videoByExerciseId[row.exId] ?? null,
      };
    })
  );
}

export default function StrengthSessionPlayerLauncher({
  session,
  videoByExerciseId,
  scheduleEntryId,
}: {
  session: TrainingSession;
  videoByExerciseId: Record<number, string>;
  scheduleEntryId: string;
}) {
  const [open, setOpen] = useState(false);
  const items = buildItems(session, videoByExerciseId);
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
        <SessionPlayer items={items} onClose={() => setOpen(false)} scheduleEntryId={scheduleEntryId} />
      )}
    </>
  );
}
