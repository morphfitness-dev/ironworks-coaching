"use client";

import { useEffect, useRef, useState, useTransition } from "react";
import { drillById } from "@/lib/data/breathDrills";
import { BREATH_BITE_GUIDE_PATH, BREATH_BITE_IDS } from "@/lib/data/breathBites";
import { logBreathBite } from "@/app/client/actions";

export default function BreathBitesShelf() {
  const [activeId, setActiveId] = useState<string | null>(null);
  const drills = BREATH_BITE_IDS.map((id) => drillById(id)).filter((d): d is NonNullable<typeof d> => !!d);
  if (!drills.length) return null;

  return (
    <section className="mt-8">
      <h2 className="font-body text-xs uppercase tracking-wide text-off-white/40">Breath Bites</h2>
      <p className="mt-1 font-body text-sm text-off-white/50">
        Quick drills you can do any time, on your own — not tied to a scheduled session.
      </p>
      <div className="mt-3 grid grid-cols-2 gap-3 sm:grid-cols-3">
        {drills.map((d) => (
          <button
            key={d.id}
            onClick={() => setActiveId(d.id)}
            className="flex flex-col gap-1 rounded-lg border border-off-white/10 bg-black/20 p-4 text-left transition hover:border-iron-orange/60"
          >
            <h3 className="font-heading text-sm">{d.name}</h3>
            <p className="font-mono text-xs text-off-white/50">{d.minutes} min</p>
            {d.hold && (
              <span className="mt-1 w-fit rounded-full border border-iron-orange/40 px-2 py-0.5 font-body text-[11px] text-iron-orange">
                Hold — safety check
              </span>
            )}
          </button>
        ))}
      </div>
      {activeId && <BreathBitePlayer drillId={activeId} onClose={() => setActiveId(null)} />}
    </section>
  );
}

function BreathBitePlayer({ drillId, onClose }: { drillId: string; onClose: () => void }) {
  const drill = drillById(drillId);
  const guideUrl = BREATH_BITE_GUIDE_PATH[drillId];
  const iframeRef = useRef<HTMLIFrameElement>(null);
  const [done, setDone] = useState(false);
  const [, startSaving] = useTransition();

  useEffect(() => {
    function onMessage(e: MessageEvent) {
      if (!iframeRef.current || e.source !== iframeRef.current.contentWindow) return;
      if (!e.data || typeof e.data !== "object" || !e.data.tbc) return;
      setDone(true);
      // Logged silently in the background — a failed save doesn't block the
      // client from closing out; the practice itself already happened.
      const durationSeconds = e.data.payload?.duration_s;
      if (typeof durationSeconds === "number") {
        startSaving(async () => {
          try {
            await logBreathBite(drillId, durationSeconds);
          } catch {
            // Swallowed by design — see comment above.
          }
        });
      }
    }
    window.addEventListener("message", onMessage);
    return () => window.removeEventListener("message", onMessage);
  }, [drillId]);

  if (!drill || !guideUrl) return null;

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black text-off-white">
      <div className="flex items-center justify-between gap-3 px-4 py-3">
        <div className="font-heading text-sm">{drill.name}</div>
        <button onClick={onClose} className="font-body text-sm text-off-white/60 hover:text-off-white">
          Exit
        </button>
      </div>
      {drill.hold && (
        <p className="px-4 pb-2 font-body text-xs text-iron-orange">
          Breath-hold drill — stop and breathe normally if you feel dizzy, lightheaded, faint or
          unwell.
        </p>
      )}
      <div className="relative flex-1">
        <iframe
          ref={iframeRef}
          src={`${guideUrl}?assignmentId=breath-bite`}
          title={drill.name}
          className="absolute inset-0 h-full w-full border-0"
        />
      </div>
      {done && (
        <div className="flex justify-center px-4 py-3">
          <button
            onClick={onClose}
            className="rounded bg-iron-orange px-5 py-2.5 font-heading text-sm uppercase tracking-wide text-off-white"
          >
            Done
          </button>
        </div>
      )}
    </div>
  );
}
