"use client";

import { Fragment, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  CATEGORIES,
  EXERCISES,
  PHASES,
  catInfo,
  exById,
  phaseInfo,
} from "@/lib/data/exercises";
import { deleteSession, saveSession } from "@/app/coach/actions";
import { blankCardio, type CardioFields, type ExerciseRow, type PhaseKey, type TrainingSession } from "@/lib/types";

type Draft = {
  id: string | null;
  name: string;
  phase: PhaseKey;
  warmup: ExerciseRow[];
  main: ExerciseRow[];
  core: ExerciseRow[];
  cardio: CardioFields;
};

type Section = "warmup" | "main" | "core";

function toDraft(s: TrainingSession): Draft {
  return {
    id: s.id,
    name: s.name,
    phase: s.phase,
    warmup: s.warmup,
    main: s.main,
    core: s.core,
    cardio: s.cardio,
  };
}

function blankDraft(): Draft {
  return { id: null, name: "", phase: "hypertrophy", warmup: [], main: [], core: [], cardio: blankCardio() };
}

export default function SessionBuilder({
  clientId,
  sessions,
  initialSessionId,
}: {
  clientId: string;
  sessions: TrainingSession[];
  initialSessionId: string | null;
}) {
  const router = useRouter();
  const initial = sessions.find((s) => s.id === initialSessionId) ?? null;
  const [draft, setDraft] = useState<Draft | null>(initial ? toDraft(initial) : null);
  const [isPending, startTransition] = useTransition();
  const [status, setStatus] = useState<string | null>(null);
  const [pickerTarget, setPickerTarget] = useState<Section | null>(null);

  function openSession(s: TrainingSession) {
    setDraft(toDraft(s));
    setStatus(null);
  }

  function handleSave() {
    if (!draft) return;
    setStatus(null);
    startTransition(async () => {
      try {
        const id = await saveSession({
          id: draft.id,
          clientId,
          name: draft.name,
          phase: draft.phase,
          warmup: draft.warmup,
          main: draft.main,
          core: draft.core,
          cardio: draft.cardio,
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
      await deleteSession(draft.id!, clientId);
      setDraft(null);
      router.refresh();
    });
  }

  function addRow(section: Section, exId: number) {
    const p = phaseInfo(draft!.phase);
    const row: ExerciseRow =
      section === "warmup"
        ? { exId, sets: "1", reps: "8-10", wt: "", notes: "", rest: p.rest }
        : { exId, sets: p.sets, reps: p.reps, wt: "", notes: "", rest: p.rest };
    setDraft((d) => (d ? { ...d, [section]: [...d[section], row] } : d));
  }

  function updateRow(section: Section, index: number, field: keyof ExerciseRow, value: string) {
    setDraft((d) => {
      if (!d) return d;
      const rows = d[section].map((r, i) => (i === index ? { ...r, [field]: value } : r));
      return { ...d, [section]: rows };
    });
  }

  function removeRow(section: Section, index: number) {
    setDraft((d) => (d ? { ...d, [section]: d[section].filter((_, i) => i !== index) } : d));
  }

  return (
    <div className="grid grid-cols-1 gap-5 lg:grid-cols-[260px_1fr] lg:items-start">
      <div className="rounded-lg border border-off-white/10 bg-black/20 p-4">
        <div className="mb-3 flex items-center justify-between">
          <h2 className="font-heading text-sm">Sessions</h2>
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
          <p className="font-body text-xs text-off-white/40">No sessions yet.</p>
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
                <div className="font-heading text-sm">{s.name || "Untitled session"}</div>
                <div className="mt-0.5 font-mono text-[11px] text-off-white/40">
                  {phaseInfo(s.phase).label} ·{" "}
                  {s.warmup.length + s.main.length + s.core.length} exercises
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
              Select a session on the left, or start a new one.
            </p>
          </div>
        ) : (
          <div className="rounded-lg border border-off-white/10 bg-black/20 p-5">
            <div className="flex flex-wrap items-center gap-3">
              <input
                type="text"
                value={draft.name}
                onChange={(e) => setDraft({ ...draft, name: e.target.value })}
                placeholder="Session name (e.g. Session 1 – Push/Pull)"
                className="min-w-[220px] flex-1 rounded border border-off-white/20 bg-graphite px-3 py-2 font-body text-off-white outline-none focus:border-iron-orange"
              />
              <select
                value={draft.phase}
                onChange={(e) => setDraft({ ...draft, phase: e.target.value as PhaseKey })}
                className="rounded border border-off-white/20 bg-graphite px-3 py-2 font-body text-off-white"
              >
                {PHASES.map((p) => (
                  <option key={p.key} value={p.key}>
                    {p.label}
                  </option>
                ))}
              </select>
            </div>
            <p className="mt-2 font-body text-xs text-off-white/40">
              Target for this phase: {phaseInfo(draft.phase).sets} sets ×{" "}
              {phaseInfo(draft.phase).reps} reps, rest {phaseInfo(draft.phase).rest} — starting
              point for new rows, edit any row to fit the client.
            </p>

            <BuilderSection
              title="Warm-Up"
              section="warmup"
              rows={draft.warmup}
              withRest={false}
              onAdd={() => setPickerTarget("warmup")}
              onUpdate={updateRow}
              onRemove={removeRow}
              restFor={phaseInfo(draft.phase).rest}
            />
            <BuilderSection
              title="Main Block"
              section="main"
              rows={draft.main}
              withRest
              onAdd={() => setPickerTarget("main")}
              onUpdate={updateRow}
              onRemove={removeRow}
              restFor={phaseInfo(draft.phase).rest}
            />
            <BuilderSection
              title="Core"
              section="core"
              rows={draft.core}
              withRest
              onAdd={() => setPickerTarget("core")}
              onUpdate={updateRow}
              onRemove={removeRow}
              restFor={phaseInfo(draft.phase).rest}
            />

            <h3 className="mt-6 font-body text-xs uppercase tracking-wide text-off-white/40">
              Weekly Cardio
            </h3>
            <div className="mt-2 grid grid-cols-2 gap-3 sm:grid-cols-3">
              {(
                [
                  ["mode", "Mode"],
                  ["day", "Day"],
                  ["type", "Type"],
                  ["duration", "Duration"],
                  ["ratio", "Work:Rest Ratio"],
                  ["intensity", "Intensity"],
                ] as const
              ).map(([key, label]) => (
                <div key={key}>
                  <label className="mb-1 block font-body text-xs text-off-white/50">{label}</label>
                  <input
                    type="text"
                    value={draft.cardio[key]}
                    onChange={(e) =>
                      setDraft({ ...draft, cardio: { ...draft.cardio, [key]: e.target.value } })
                    }
                    className="w-full rounded border border-off-white/20 bg-graphite px-2 py-1.5 font-body text-sm text-off-white outline-none focus:border-iron-orange"
                  />
                </div>
              ))}
            </div>

            {status && (
              <p className="mt-4 font-body text-sm text-off-white/70">{status}</p>
            )}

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
        <ExercisePicker
          target={pickerTarget}
          onClose={() => setPickerTarget(null)}
          onPick={(exId) => {
            addRow(pickerTarget, exId);
            setPickerTarget(null);
          }}
        />
      )}
    </div>
  );
}

function BuilderSection({
  title,
  section,
  rows,
  withRest,
  restFor,
  onAdd,
  onUpdate,
  onRemove,
}: {
  title: string;
  section: Section;
  rows: ExerciseRow[];
  withRest: boolean;
  restFor: string;
  onAdd: () => void;
  onUpdate: (section: Section, index: number, field: keyof ExerciseRow, value: string) => void;
  onRemove: (section: Section, index: number) => void;
}) {
  return (
    <div className="mt-5">
      <h3 className="font-body text-xs uppercase tracking-wide text-off-white/40">{title}</h3>
      {!rows.length ? (
        <p className="mt-2 font-body text-sm text-off-white/40">No exercises added yet.</p>
      ) : (
        <div className="-mx-5 mt-2 overflow-x-auto px-5">
          <table className="w-full min-w-[720px] border-collapse font-body text-sm">
            <thead>
              <tr className="text-left text-xs uppercase tracking-wide text-off-white/40">
                <th className="w-28 border-b border-off-white/10 px-2 py-1.5">Category</th>
                <th className="w-48 border-b border-off-white/10 px-2 py-1.5">Exercise</th>
                <th className="w-14 border-b border-off-white/10 px-2 py-1.5">Sets</th>
                <th className="w-16 border-b border-off-white/10 px-2 py-1.5">Reps</th>
                <th className="w-16 border-b border-off-white/10 px-2 py-1.5">WT</th>
                <th className="w-32 border-b border-off-white/10 px-2 py-1.5">Notes</th>
                <th className="border-b border-off-white/10 px-2 py-1.5" />
              </tr>
            </thead>
            <tbody>
              {rows.map((row, i) => {
                const ex = exById(row.exId);
                const ci = catInfo(ex?.cat ?? "");
                return (
                  <Fragment key={i}>
                    <tr>
                      <td className="whitespace-nowrap border-b border-off-white/10 px-2 py-1.5">
                        <span
                          className="mr-1.5 inline-block h-2 w-2 rounded-full align-middle"
                          style={{ backgroundColor: ci.color }}
                        />
                        {ci.label}
                      </td>
                      <td className="border-b border-off-white/10 px-2 py-1.5">
                        <div className="font-body">{ex ? ex.name : "(deleted exercise)"}</div>
                        <div className="font-mono text-[11px] text-off-white/40">
                          {ex?.plane}
                        </div>
                      </td>
                      <td className="border-b border-off-white/10 px-2 py-1.5">
                        <input
                          value={row.sets}
                          onChange={(e) => onUpdate(section, i, "sets", e.target.value)}
                          className="w-12 rounded border border-off-white/20 bg-graphite px-1.5 py-1 font-mono text-off-white"
                        />
                      </td>
                      <td className="border-b border-off-white/10 px-2 py-1.5">
                        <input
                          value={row.reps}
                          onChange={(e) => onUpdate(section, i, "reps", e.target.value)}
                          className="w-14 rounded border border-off-white/20 bg-graphite px-1.5 py-1 font-mono text-off-white"
                        />
                      </td>
                      <td className="border-b border-off-white/10 px-2 py-1.5">
                        <input
                          value={row.wt}
                          onChange={(e) => onUpdate(section, i, "wt", e.target.value)}
                          className="w-14 rounded border border-off-white/20 bg-graphite px-1.5 py-1 font-mono text-off-white"
                        />
                      </td>
                      <td className="border-b border-off-white/10 px-2 py-1.5">
                        <input
                          value={row.notes}
                          onChange={(e) => onUpdate(section, i, "notes", e.target.value)}
                          className="w-28 rounded border border-off-white/20 bg-graphite px-1.5 py-1 text-off-white"
                        />
                      </td>
                      <td className="border-b border-off-white/10 px-2 py-1.5">
                        <button
                          onClick={() => onRemove(section, i)}
                          className="text-off-white/40 hover:text-iron-orange"
                          aria-label="Remove exercise"
                        >
                          ✕
                        </button>
                      </td>
                    </tr>
                    {withRest && i < rows.length - 1 && (
                      <tr>
                        <td />
                        <td colSpan={6} className="px-2 pb-2 font-body text-xs italic text-off-white/40">
                          Rest: {row.rest || restFor}
                        </td>
                      </tr>
                    )}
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
        + Add exercise
      </button>
    </div>
  );
}

function ExercisePicker({
  target,
  onClose,
  onPick,
}: {
  target: Section;
  onClose: () => void;
  onPick: (exId: number) => void;
}) {
  const cats = CATEGORIES.filter((c) =>
    target === "core" ? /Core|Rotation/.test(c.label) : target === "warmup" ? c.warmup : !c.warmup
  );
  const [category, setCategory] = useState(cats[0]?.key ?? "");
  const options = EXERCISES.filter((e) => e.cat === category);
  const [exerciseId, setExerciseId] = useState<number | null>(options[0]?.id ?? null);

  function handleCategoryChange(key: string) {
    setCategory(key);
    const first = EXERCISES.find((e) => e.cat === key);
    setExerciseId(first?.id ?? null);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={onClose}>
      <div
        className="w-full max-w-md rounded-xl border border-off-white/10 bg-graphite p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="font-heading text-lg">Choose an exercise</h2>
        <label className="mt-4 block font-body text-xs text-off-white/60">Category</label>
        <select
          value={category}
          onChange={(e) => handleCategoryChange(e.target.value)}
          className="mt-1 w-full rounded border border-off-white/20 bg-graphite px-3 py-2 font-body text-off-white"
        >
          {cats.map((c) => (
            <option key={c.key} value={c.key}>
              {c.label}
            </option>
          ))}
        </select>
        <label className="mt-4 block font-body text-xs text-off-white/60">Exercise</label>
        <select
          value={exerciseId ?? ""}
          onChange={(e) => setExerciseId(Number(e.target.value))}
          className="mt-1 w-full rounded border border-off-white/20 bg-graphite px-3 py-2 font-body text-off-white"
        >
          {options.map((e) => (
            <option key={e.id} value={e.id}>
              {e.name}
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
            onClick={() => exerciseId && onPick(exerciseId)}
            className="rounded bg-iron-orange px-3 py-1.5 font-heading text-sm uppercase tracking-wide text-off-white"
          >
            Add to session
          </button>
        </div>
      </div>
    </div>
  );
}
