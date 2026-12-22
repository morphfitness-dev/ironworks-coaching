"use client";

import { Fragment, useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { PILLARS, BREATH_DRILLS, pillarInfo, type BreathDrill } from "@/lib/data/breathDrills";
import { deleteBreathSession, saveBreathSession } from "@/app/coach/actions";
import {
  blankDailyPractice,
  BREATH_BLOCKS,
  type BreathBlock,
  type BreathRow,
  type BreathSession,
  type DailyPracticeRow,
} from "@/lib/types";

type Draft = {
  id: string | null;
  name: string;
  session_focus: string;
  warmup: BreathRow[];
  repositioning: BreathRow[];
  main: BreathRow[];
  accessory: BreathRow[];
  core_breath: BreathRow[];
  finish: BreathRow[];
  daily_practice: DailyPracticeRow[];
};

const BLOCK_LABELS: Record<BreathBlock, string> = {
  warmup: "Warm-Up",
  repositioning: "Repositioning",
  main: "Main",
  accessory: "Accessory",
  core_breath: "Core Breath",
  finish: "Finish",
};

function toDraft(s: BreathSession): Draft {
  return {
    id: s.id,
    name: s.name,
    session_focus: s.session_focus,
    warmup: s.warmup,
    repositioning: s.repositioning,
    main: s.main,
    accessory: s.accessory,
    core_breath: s.core_breath,
    finish: s.finish,
    daily_practice: s.daily_practice,
  };
}

function blankDraft(): Draft {
  return {
    id: null,
    name: "",
    session_focus: "",
    warmup: [],
    repositioning: [],
    main: [],
    accessory: [],
    core_breath: [],
    finish: [],
    daily_practice: blankDailyPractice(),
  };
}

function blockCount(d: Draft) {
  return (
    d.warmup.length +
    d.repositioning.length +
    d.main.length +
    d.accessory.length +
    d.core_breath.length +
    d.finish.length
  );
}

export default function BreathSessionBuilder({
  clientId,
  sessions,
  initialSessionId,
  customDrills = [],
}: {
  clientId: string;
  sessions: BreathSession[];
  initialSessionId: string | null;
  customDrills?: BreathDrill[];
}) {
  const router = useRouter();
  const allDrills = useMemo(() => [...BREATH_DRILLS, ...customDrills], [customDrills]);
  const initial = sessions.find((s) => s.id === initialSessionId) ?? null;
  const [draft, setDraft] = useState<Draft | null>(initial ? toDraft(initial) : null);
  const [isPending, startTransition] = useTransition();
  const [status, setStatus] = useState<string | null>(null);
  const [pickerTarget, setPickerTarget] = useState<BreathBlock | null>(null);

  function openSession(s: BreathSession) {
    setDraft(toDraft(s));
    setStatus(null);
  }

  function handleSave() {
    if (!draft) return;
    setStatus(null);
    startTransition(async () => {
      try {
        const id = await saveBreathSession({
          id: draft.id,
          clientId,
          name: draft.name,
          sessionFocus: draft.session_focus,
          warmup: draft.warmup,
          repositioning: draft.repositioning,
          main: draft.main,
          accessory: draft.accessory,
          core_breath: draft.core_breath,
          finish: draft.finish,
          dailyPractice: draft.daily_practice,
        });
        setDraft((d) => (d ? { ...d, id } : d));
        setStatus("Session saved.");
        router.refresh();
      } catch (e) {
        setStatus(e instanceof Error ? e.message : "Could not save session.");
      }
    });
  }

  function handleDelete() {
    if (!draft?.id) return;
    startTransition(async () => {
      await deleteBreathSession(draft.id!, clientId);
      setDraft(null);
      router.refresh();
    });
  }

  function addRow(block: BreathBlock, drillId: string) {
    const row: BreathRow = {
      slot: "",
      drillId,
      rounds: "1",
      target: "As per video",
      rest: "0",
      notes: "",
    };
    setDraft((d) => (d ? { ...d, [block]: [...d[block], row] } : d));
  }

  function updateRow(block: BreathBlock, index: number, field: keyof BreathRow, value: string) {
    setDraft((d) => {
      if (!d) return d;
      const rows = d[block].map((r, i) => (i === index ? { ...r, [field]: value } : r));
      return { ...d, [block]: rows };
    });
  }

  function removeRow(block: BreathBlock, index: number) {
    setDraft((d) => (d ? { ...d, [block]: d[block].filter((_, i) => i !== index) } : d));
  }

  function updateDailyPractice(index: number, field: keyof DailyPracticeRow, value: string) {
    setDraft((d) => {
      if (!d) return d;
      const rows = d.daily_practice.map((r, i) => (i === index ? { ...r, [field]: value } : r));
      return { ...d, daily_practice: rows };
    });
  }

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[260px_1fr] lg:items-start">
      <div className="rounded-lg border border-off-white/10 bg-black/20 p-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-heading text-sm">Breath Sessions</h2>
          <button
            onClick={() => {
              setDraft(blankDraft());
              setStatus(null);
            }}
            className="rounded border border-off-white/20 px-2.5 py-1 font-body text-xs text-off-white/80 hover:border-iron-orange hover:text-iron-orange"
          >
            + New
          </button>
        </div>
        {!sessions.length ? (
          <p className="font-body text-xs text-off-white/40">No breath sessions yet.</p>
        ) : (
          <div className="flex flex-col gap-2">
            {sessions.map((s) => (
              <button
                key={s.id}
                onClick={() => openSession(s)}
                className={`rounded border px-3 py-2 text-left transition ${
                  draft?.id === s.id
                    ? "border-iron-orange bg-iron-orange/10"
                    : "border-off-white/10 hover:border-off-white/30"
                }`}
              >
                <div className="font-heading text-sm">{s.name || "Untitled breath session"}</div>
                <div className="mt-0.5 font-mono text-[11px] text-off-white/40">
                  {s.session_focus || "—"} ·{" "}
                  {s.warmup.length +
                    s.repositioning.length +
                    s.main.length +
                    s.accessory.length +
                    s.core_breath.length +
                    s.finish.length}{" "}
                  drills
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      <div>
        {!draft ? (
          <div className="rounded-lg border border-off-white/10 bg-black/20 p-8 text-center">
            <p className="font-body text-sm text-off-white/50">
              Select a breath session on the left, or start a new one.
            </p>
          </div>
        ) : (
          <div className="rounded-lg border border-off-white/10 bg-black/20 p-5">
            <div className="flex flex-wrap items-center gap-3">
              <input
                type="text"
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                placeholder="Session name (e.g. Downregulate & awareness)"
                className="min-w-[220px] flex-1 rounded border border-off-white/20 bg-graphite px-3 py-2 font-body text-off-white outline-none focus:border-iron-orange"
              />
              <input
                type="text"
                value={draft.session_focus}
                onChange={(e) => setDraft({ ...draft, session_focus: e.target.value })}
                placeholder="Session focus"
                className="min-w-[180px] flex-1 rounded border border-off-white/20 bg-graphite px-3 py-2 font-body text-off-white outline-none focus:border-iron-orange"
              />
            </div>

            {BREATH_BLOCKS.map((block) => (
              <BuilderBlock
                key={block}
                title={BLOCK_LABELS[block]}
                block={block}
                rows={draft[block]}
                allDrills={allDrills}
                onAdd={() => setPickerTarget(block)}
                onUpdate={updateRow}
                onRemove={removeRow}
              />
            ))}

            <h3 className="mt-6 font-body text-xs uppercase tracking-wide text-off-white/40">
              Daily Practice
            </h3>
            <div className="-mx-5 overflow-x-auto px-5">
              <table className="w-full min-w-[520px] border-collapse font-body text-sm">
                <thead>
                  <tr className="text-left text-xs uppercase tracking-wide text-off-white/40">
                    <th className="w-14 border-b border-off-white/10 px-2 py-1.5">Day</th>
                    <th className="border-b border-off-white/10 px-2 py-1.5">Practice</th>
                    <th className="w-24 border-b border-off-white/10 px-2 py-1.5">Drill ID</th>
                    <th className="w-20 border-b border-off-white/10 px-2 py-1.5">Minutes</th>
                    <th className="w-20 border-b border-off-white/10 px-2 py-1.5">Intensity</th>
                  </tr>
                </thead>
                <tbody>
                  {draft.daily_practice.map((row, i) => (
                    <tr key={row.day}>
                      <td className="whitespace-nowrap border-b border-off-white/10 px-2 py-1.5 font-mono text-off-white/60">
                        {row.day}
                      </td>
                      <td className="border-b border-off-white/10 px-2 py-1.5">
                        <input
                          value={row.practice}
                          onChange={(e) => updateDailyPractice(i, "practice", e.target.value)}
                          className="w-full rounded border border-off-white/20 bg-graphite px-1.5 py-1 text-off-white"
                        />
                      </td>
                      <td className="border-b border-off-white/10 px-2 py-1.5">
                        <input
                          value={row.drillId}
                          onChange={(e) => updateDailyPractice(i, "drillId", e.target.value)}
                          className="w-20 rounded border border-off-white/20 bg-graphite px-1.5 py-1 font-mono text-off-white"
                        />
                      </td>
                      <td className="border-b border-off-white/10 px-2 py-1.5">
                        <input
                          value={row.minutes}
                          onChange={(e) => updateDailyPractice(i, "minutes", e.target.value)}
                          className="w-16 rounded border border-off-white/20 bg-graphite px-1.5 py-1 font-mono text-off-white"
                        />
                      </td>
                      <td className="border-b border-off-white/10 px-2 py-1.5">
                        <input
                          value={row.intensity}
                          onChange={(e) => updateDailyPractice(i, "intensity", e.target.value)}
                          className="w-16 rounded border border-off-white/20 bg-graphite px-1.5 py-1 font-mono text-off-white"
                        />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>

            {status && <p className="mt-4 font-body text-sm text-off-white/70">{status}</p>}

            <div className="mt-6 flex justify-end gap-2">
              <button
                onClick={() => {
                  setDraft(null);
                  setStatus(null);
                }}
                className="rounded border border-off-white/20 px-3 py-1.5 font-body text-sm text-off-white/80"
              >
                Discard
              </button>
              {draft.id && (
                <button
                  onClick={handleDelete}
                  disabled={isPending}
                  className="rounded border border-iron-orange/40 px-3 py-1.5 font-body text-sm text-iron-orange disabled:opacity-40"
                >
                  Delete
                </button>
              )}
              <button
                onClick={handleSave}
                disabled={isPending}
                className="rounded bg-iron-orange px-4 py-1.5 font-heading text-sm uppercase tracking-wide text-off-white disabled:opacity-50"
              >
                {isPending ? "Saving..." : "Save session"}
              </button>
            </div>
          </div>
        )}
      </div>

      {pickerTarget && (
        <DrillPicker
          allDrills={allDrills}
          onClose={() => setPickerTarget(null)}
          onPick={(drillId) => {
            addRow(pickerTarget, drillId);
            setPickerTarget(null);
          }}
        />
      )}
    </div>
  );
}

function BuilderBlock({
  title,
  block,
  rows,
  allDrills,
  onAdd,
  onUpdate,
  onRemove,
}: {
  title: string;
  block: BreathBlock;
  rows: BreathRow[];
  allDrills: BreathDrill[];
  onAdd: () => void;
  onUpdate: (block: BreathBlock, index: number, field: keyof BreathRow, value: string) => void;
  onRemove: (block: BreathBlock, index: number) => void;
}) {
  return (
    <div className="mt-5">
      <h3 className="font-body text-xs uppercase tracking-wide text-off-white/40">{title}</h3>
      {!rows.length ? (
        <p className="mt-2 font-body text-sm text-off-white/40">No drills added yet.</p>
      ) : (
        <div className="-mx-5 mt-2 overflow-x-auto px-5">
          <table className="w-full min-w-[820px] border-collapse font-body text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wide text-off-white/40">
                <th className="w-32 border-b border-off-white/10 px-2 py-1.5">Slot</th>
                <th className="w-52 border-b border-off-white/10 px-2 py-1.5">Drill</th>
                <th className="w-14 border-b border-off-white/10 px-2 py-1.5">Rounds</th>
                <th className="w-36 border-b border-off-white/10 px-2 py-1.5">Target</th>
                <th className="w-16 border-b border-off-white/10 px-2 py-1.5">Rest (s)</th>
                <th className="w-32 border-b border-off-white/10 px-2 py-1.5">Notes</th>
                <th className="border-b border-off-white/10 px-2 py-1.5" />
              </tr>
            </thead>
            <tbody>
              {rows.map((row, i) => {
                const drill = allDrills.find((d) => d.id === row.drillId) ?? null;
                const pi = pillarInfo(drill?.pillar ?? "");
                return (
                  <Fragment key={i}>
                    <tr>
                      <td className="border-b border-off-white/10 px-2 py-1.5">
                        <input
                          value={row.slot}
                          onChange={(e) => onUpdate(block, i, "slot", e.target.value)}
                          placeholder="e.g. Breath pattern 1"
                          className="w-28 rounded border border-off-white/20 bg-graphite px-1.5 py-1 text-off-white"
                        />
                      </td>
                      <td className="border-b border-off-white/10 px-2 py-1.5">
                        <div className="font-body">
                          <span
                            className="mr-1.5 inline-block h-2 w-2 rounded-full align-middle"
                            style={{ backgroundColor: pi.color }}
                          />
                          {drill ? drill.name : "(deleted drill)"}
                        </div>
                        <div className="font-mono text-[11px] text-off-white/40">
                          {drill ? `${pi.label} · ${drill.minutes} min cat.` : ""}
                        </div>
                      </td>
                      <td className="border-b border-off-white/10 px-2 py-1.5">
                        <input
                          value={row.rounds}
                          onChange={(e) => onUpdate(block, i, "rounds", e.target.value)}
                          className="w-12 rounded border border-off-white/20 bg-graphite px-1.5 py-1 font-mono text-off-white"
                        />
                      </td>
                      <td className="border-b border-off-white/10 px-2 py-1.5">
                        <input
                          value={row.target}
                          onChange={(e) => onUpdate(block, i, "target", e.target.value)}
                          className="w-32 rounded border border-off-white/20 bg-graphite px-1.5 py-1 text-off-white"
                        />
                      </td>
                      <td className="border-b border-off-white/10 px-2 py-1.5">
                        <input
                          value={row.rest}
                          onChange={(e) => onUpdate(block, i, "rest", e.target.value)}
                          className="w-16 rounded border border-off-white/20 bg-graphite px-1.5 py-1 font-mono text-off-white"
                        />
                      </td>
                      <td className="border-b border-off-white/10 px-2 py-1.5">
                        <input
                          value={row.notes}
                          onChange={(e) => onUpdate(block, i, "notes", e.target.value)}
                          className="w-28 rounded border border-off-white/20 bg-graphite px-1.5 py-1 text-off-white"
                        />
                      </td>
                      <td className="border-b border-off-white/10 px-2 py-1.5">
                        <button
                          onClick={() => onRemove(block, i)}
                          className="text-off-white/40 hover:text-iron-orange"
                          aria-label="Remove drill"
                        >
                          ✕
                        </button>
                      </td>
                    </tr>
                  </Fragment>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
      <button
        onClick={onAdd}
        className="mt-2 rounded border border-off-white/20 px-3 py-1.5 font-body text-xs text-off-white/80 hover:border-iron-orange hover:text-iron-orange"
      >
        + Add drill
      </button>
    </div>
  );
}

function DrillPicker({
  allDrills,
  onClose,
  onPick,
}: {
  allDrills: BreathDrill[];
  onClose: () => void;
  onPick: (drillId: string) => void;
}) {
  const [pillar, setPillar] = useState(PILLARS[0].key);
  const options = allDrills.filter((d) => d.pillar === pillar);
  const [drillId, setDrillId] = useState<string | null>(options[0]?.id ?? null);

  function handlePillarChange(key: string) {
    setPillar(key);
    const first = allDrills.find((d) => d.pillar === key);
    setDrillId(first?.id ?? null);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={onClose}>
      <div
        className="w-full max-w-md rounded-xl border border-off-white/10 bg-graphite p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="font-heading text-lg">Choose a breath drill</h2>
        <label className="mt-4 block font-body text-xs text-off-white/60">Pillar</label>
        <select
          value={pillar}
          onChange={(e) => handlePillarChange(e.target.value)}
          className="mt-1 w-full rounded border border-off-white/20 bg-graphite px-3 py-2 font-body text-off-white"
        >
          {PILLARS.map((p) => (
            <option key={p.key} value={p.key}>
              {p.label}
            </option>
          ))}
        </select>
        <label className="mt-4 block font-body text-xs text-off-white/60">Drill</label>
        <select
          value={drillId ?? ""}
          onChange={(e) => setDrillId(e.target.value)}
          className="mt-1 w-full rounded border border-off-white/20 bg-graphite px-3 py-2 font-body text-off-white"
        >
          {options.map((d) => (
            <option key={d.id} value={d.id}>
              {d.name} ({d.minutes} min)
            </option>
          ))}
        </select>
        <div className="mt-5 flex justify-end gap-2">
          <button
            onClick={onClose}
            className="rounded border border-off-white/20 px-3 py-1.5 font-body text-sm text-off-white/80"
          >
            Cancel
          </button>
          <button
            onClick={() => drillId && onPick(drillId)}
            className="rounded bg-iron-orange px-3 py-1.5 font-heading text-sm uppercase tracking-wide text-off-white"
          >
            Add to session
          </button>
        </div>
      </div>
    </div>
  );
}
