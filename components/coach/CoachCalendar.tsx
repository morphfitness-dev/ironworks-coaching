"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  deleteScheduleEntry,
  scheduleSession,
  toggleScheduleDone,
} from "@/app/coach/actions";
import type { BreathSession, ScheduleEntry, SessionType, TrainingSession } from "@/lib/types";

type SessionOption = { id: string; name: string; type: SessionType };

const DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];

function dateKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}
function parseDateKey(s: string) {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}
function fmtDay(s: string) {
  return parseDateKey(s).toLocaleDateString(undefined, { month: "short", day: "numeric" });
}
function fmtMonthYear(d: Date) {
  return d.toLocaleDateString(undefined, { month: "long", year: "numeric" });
}

export default function CoachCalendar({
  clientId,
  clientName,
  sessions,
  breathSessions,
  entries,
}: {
  clientId: string;
  clientName: string;
  sessions: Pick<TrainingSession, "id" | "name">[];
  breathSessions: Pick<BreathSession, "id" | "name">[];
  entries: ScheduleEntry[];
}) {
  const router = useRouter();
  const [view, setView] = useState(() => {
    const d = new Date();
    d.setDate(1);
    return d;
  });
  const [showSchedule, setShowSchedule] = useState(false);
  const [isPending, startTransition] = useTransition();

  const options: SessionOption[] = useMemo(
    () => [
      ...sessions.map((s) => ({ id: s.id, name: s.name, type: "strength" as const })),
      ...breathSessions.map((s) => ({ id: s.id, name: s.name, type: "breath" as const })),
    ],
    [sessions, breathSessions]
  );

  const todayKey = dateKey(new Date());
  const todays = entries.filter((e) => e.date === todayKey);
  const byDate = useMemo(() => {
    const map = new Map<string, ScheduleEntry[]>();
    entries.forEach((e) => {
      const list = map.get(e.date) ?? [];
      list.push(e);
      map.set(e.date, list);
    });
    return map;
  }, [entries]);

  const sessionName = (e: ScheduleEntry) => {
    const id = e.session_type === "breath" ? e.breath_session_id : e.session_id;
    const list = e.session_type === "breath" ? breathSessions : sessions;
    return list.find((s) => s.id === id)?.name ?? "(deleted session)";
  };

  function handleToggleDone(entry: ScheduleEntry) {
    startTransition(async () => {
      await toggleScheduleDone(entry.id, !entry.done, clientId);
      router.refresh();
    });
  }

  function handleDeleteEntry(entry: ScheduleEntry) {
    const label = `${sessionName(entry)} on ${fmtDay(entry.date)}${
      entry.time ? ` at ${entry.time}` : ""
    }`;
    if (!window.confirm(`Delete this scheduled session? ${label}`)) return;
    startTransition(async () => {
      await deleteScheduleEntry(entry.id, clientId);
      router.refresh();
    });
  }

  const first = new Date(view.getFullYear(), view.getMonth(), 1);
  const gridStart = new Date(first);
  gridStart.setDate(1 - first.getDay());
  const days: Date[] = [];
  for (let i = 0; i < 42; i++) {
    const d = new Date(gridStart);
    d.setDate(gridStart.getDate() + i);
    days.push(d);
    if (i % 7 === 6 && i < 41 && d.getMonth() !== view.getMonth() && d > first) break;
  }

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h2 className="font-heading text-lg">
          Calendar <span className="font-body text-sm text-off-white/50">for {clientName}</span>
        </h2>
        <button
          onClick={() => {
            if (!options.length) {
              window.alert(`Build a session for ${clientName} first, on a Session Builder tab.`);
              return;
            }
            setShowSchedule(true);
          }}
          className="rounded bg-iron-orange px-3 py-1.5 font-heading text-sm uppercase tracking-wide text-off-white transition hover:opacity-90"
        >
          + Schedule session
        </button>
      </div>

      {!options.length && (
        <p className="mb-3 font-body text-sm text-off-white/50">
          {clientName} has no saved sessions yet — build one on the Session Builder or Breath
          Builder tab, then come back here to schedule it.
        </p>
      )}

      {todays.length > 0 && (
        <div className="mb-5">
          <h3 className="mb-2 font-body text-xs uppercase tracking-wide text-off-white/40">Today</h3>
          <div className="flex flex-col gap-2">
            {todays.map((e) => (
              <div
                key={e.id}
                className="flex flex-wrap items-center justify-between gap-x-3 gap-y-2 rounded border border-off-white/10 bg-black/20 px-3 py-2"
              >
                <div className="font-body text-sm">
                  <strong>{sessionName(e)}</strong>
                  {e.time && <span className="text-off-white/50"> · {e.time}</span>}
                  {e.note && <span className="text-off-white/50"> · {e.note}</span>}
                </div>
                {e.done ? (
                  <span className="rounded-full border border-emerald-400/40 px-2 py-0.5 font-body text-xs text-emerald-300">
                    Done{e.comfort != null && ` · comfort ${e.comfort}/5`}
                  </span>
                ) : (
                  <button
                    onClick={() => handleToggleDone(e)}
                    disabled={isPending}
                    className="rounded border border-off-white/20 px-2.5 py-1 font-body text-xs text-off-white/80 hover:border-iron-orange hover:text-iron-orange"
                  >
                    Mark complete
                  </button>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="mb-3 flex items-center justify-between">
        <div className="flex items-center gap-2">
          <button
            onClick={() => setView((v) => new Date(v.getFullYear(), v.getMonth() - 1, 1))}
            className="h-7 w-7 rounded border border-off-white/20 font-body text-sm"
          >
            ‹
          </button>
          <strong className="font-body text-sm">{fmtMonthYear(view)}</strong>
          <button
            onClick={() => setView((v) => new Date(v.getFullYear(), v.getMonth() + 1, 1))}
            className="h-7 w-7 rounded border border-off-white/20 font-body text-sm"
          >
            ›
          </button>
        </div>
        <button
          onClick={() => {
            const d = new Date();
            d.setDate(1);
            setView(d);
          }}
          className="rounded border border-off-white/20 px-2.5 py-1 font-body text-xs text-off-white/80"
        >
          Today
        </button>
      </div>

      <div className="overflow-x-auto">
        <div className="grid min-w-[640px] grid-cols-7 gap-1">
          {DOW.map((d) => (
            <div key={d} className="px-1 py-1 font-body text-[11px] uppercase text-off-white/40">
              {d}
            </div>
          ))}
          {days.map((d) => {
            const key = dateKey(d);
            const outOfMonth = d.getMonth() !== view.getMonth();
            const isToday = key === todayKey;
            const list = byDate.get(key) ?? [];
            return (
              <div
                key={key}
                className={`min-h-[80px] rounded border p-1.5 ${
                  outOfMonth ? "border-off-white/5 opacity-40" : "border-off-white/10"
                } ${isToday ? "border-iron-orange" : ""}`}
              >
                <div className={`font-mono text-xs ${isToday ? "text-iron-orange" : "text-off-white/70"}`}>
                  {d.getDate()}
                </div>
                <div className="mt-1 flex flex-col gap-0.5">
                  {list.slice(0, 3).map((e) => {
                    const status = e.done ? "done" : key < todayKey ? "missed" : "upcoming";
                    const color =
                      status === "done"
                        ? "border-emerald-400/40 bg-emerald-400/10 text-emerald-300"
                        : status === "missed"
                        ? "border-red-400/40 bg-red-400/10 text-red-300"
                        : "border-blue-400/40 bg-blue-400/10 text-blue-300";
                    const title =
                      e.done && e.comfort != null
                        ? `${sessionName(e)} · comfort ${e.comfort}/5`
                        : sessionName(e);
                    return (
                      <button
                        key={e.id}
                        onClick={() => handleDeleteEntry(e)}
                        className={`truncate rounded border px-1 py-0.5 text-left font-body text-[10px] ${color}`}
                        title={title}
                      >
                        {sessionName(e)}
                      </button>
                    );
                  })}
                  {list.length > 3 && (
                    <div className="font-body text-[10px] text-off-white/40">
                      +{list.length - 3} more
                    </div>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {showSchedule && (
        <ScheduleModal
          clientId={clientId}
          sessions={sessions}
          breathSessions={breathSessions}
          onClose={() => setShowSchedule(false)}
        />
      )}
    </div>
  );
}

function ScheduleModal({
  clientId,
  sessions,
  breathSessions,
  onClose,
}: {
  clientId: string;
  sessions: Pick<TrainingSession, "id" | "name">[];
  breathSessions: Pick<BreathSession, "id" | "name">[];
  onClose: () => void;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const firstValue = sessions.length
    ? `strength:${sessions[0].id}`
    : breathSessions.length
    ? `breath:${breathSessions[0].id}`
    : "";
  const [selected, setSelected] = useState(firstValue);
  const [date, setDate] = useState(dateKey(new Date()));
  const [time, setTime] = useState("");
  const [note, setNote] = useState("");
  const [repeat, setRepeat] = useState<"none" | "week">("none");
  const [days, setDays] = useState<number[]>([]);
  const [until, setUntil] = useState("");
  const [error, setError] = useState<string | null>(null);

  function toggleDay(d: number) {
    setDays((prev) => (prev.includes(d) ? prev.filter((x) => x !== d) : [...prev, d]));
  }

  function handleSave() {
    setError(null);
    const [sessionType, sessionId] = selected.split(":") as [SessionType | "", string];
    if (!sessionType || !sessionId) {
      setError("Build and save a session for this client first.");
      return;
    }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
      setError("Enter the date as YYYY-MM-DD.");
      return;
    }
    if (repeat === "week" && !days.length) {
      setError("Pick at least one day of the week to repeat on.");
      return;
    }
    startTransition(async () => {
      try {
        await scheduleSession({
          clientId,
          sessionType,
          sessionId: sessionType === "strength" ? sessionId : null,
          breathSessionId: sessionType === "breath" ? sessionId : null,
          startDate: date,
          time,
          note,
          repeatWeekly: repeat === "week",
          days,
          until: /^\d{4}-\d{2}-\d{2}$/.test(until) ? until : null,
        });
        router.refresh();
        onClose();
      } catch (e) {
        setError(e instanceof Error ? e.message : "Could not schedule session.");
      }
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={onClose}>
      <div
        className="w-full max-w-md rounded-xl border border-off-white/10 bg-graphite p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="font-heading text-lg">Schedule a session</h2>

        <label className="mt-4 block font-body text-xs text-off-white/60">Session</label>
        <select
          value={selected}
          onChange={(e) => setSelected(e.target.value)}
          className="mt-1 w-full rounded border border-off-white/20 bg-graphite px-3 py-2 font-body text-off-white"
        >
          {sessions.length > 0 && (
            <optgroup label="Strength">
              {sessions.map((s) => (
                <option key={s.id} value={`strength:${s.id}`}>
                  {s.name}
                </option>
              ))}
            </optgroup>
          )}
          {breathSessions.length > 0 && (
            <optgroup label="Breath">
              {breathSessions.map((s) => (
                <option key={s.id} value={`breath:${s.id}`}>
                  {s.name}
                </option>
              ))}
            </optgroup>
          )}
        </select>

        <div className="mt-3 flex gap-3">
          <div className="flex-1">
            <label className="mb-1 block font-body text-xs text-off-white/60">Date</label>
            <input
              type="text"
              value={date}
              onChange={(e) => setDate(e.target.value)}
              placeholder="YYYY-MM-DD"
              className="w-full rounded border border-off-white/20 bg-graphite px-3 py-2 font-mono text-off-white"
            />
          </div>
          <div className="flex-1">
            <label className="mb-1 block font-body text-xs text-off-white/60">Time (optional)</label>
            <input
              type="text"
              value={time}
              onChange={(e) => setTime(e.target.value)}
              placeholder="e.g. 4:00 PM"
              className="w-full rounded border border-off-white/20 bg-graphite px-3 py-2 font-body text-off-white"
            />
          </div>
        </div>

        <label className="mt-3 block font-body text-xs text-off-white/60">Repeat</label>
        <select
          value={repeat}
          onChange={(e) => setRepeat(e.target.value as "none" | "week")}
          className="mt-1 w-full rounded border border-off-white/20 bg-graphite px-3 py-2 font-body text-off-white"
        >
          <option value="none">Does not repeat</option>
          <option value="week">Weekly on chosen days</option>
        </select>

        {repeat === "week" && (
          <div className="mt-2">
            <div className="flex flex-wrap gap-3">
              {DOW.map((label, i) => (
                <label key={i} className="flex items-center gap-1 font-body text-sm text-off-white">
                  <input
                    type="checkbox"
                    checked={days.includes(i)}
                    onChange={() => toggleDay(i)}
                  />
                  {label}
                </label>
              ))}
            </div>
            <label className="mb-1 mt-3 block font-body text-xs text-off-white/60">
              Repeat until
            </label>
            <input
              type="text"
              value={until}
              onChange={(e) => setUntil(e.target.value)}
              placeholder="YYYY-MM-DD, up to 26 weeks out"
              className="w-full rounded border border-off-white/20 bg-graphite px-3 py-2 font-mono text-off-white"
            />
          </div>
        )}

        <label className="mt-3 block font-body text-xs text-off-white/60">Note (optional)</label>
        <input
          type="text"
          value={note}
          onChange={(e) => setNote(e.target.value)}
          maxLength={120}
          className="mt-1 w-full rounded border border-off-white/20 bg-graphite px-3 py-2 font-body text-off-white"
        />

        {error && <p className="mt-2 font-body text-xs text-iron-orange">{error}</p>}

        <div className="mt-5 flex justify-end gap-2">
          <button
            onClick={onClose}
            className="rounded border border-off-white/20 px-3 py-1.5 font-body text-sm text-off-white/80"
          >
            Cancel
          </button>
          <button
            onClick={handleSave}
            disabled={isPending}
            className="rounded bg-iron-orange px-3 py-1.5 font-heading text-sm uppercase tracking-wide text-off-white disabled:opacity-50"
          >
            {isPending ? "Saving..." : "Save"}
          </button>
        </div>
      </div>
    </div>
  );
}
