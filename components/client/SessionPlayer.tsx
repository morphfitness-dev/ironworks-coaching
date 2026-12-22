"use client";

import { useEffect, useRef, useState } from "react";

const NO_VIDEO_SECONDS = 8;
const COUNTDOWN_SECONDS = 3;

export type PlayerItem = {
  key: string;
  blockLabel: string;
  name: string;
  meta: string;
  notes: string;
  description: string;
  videoUrl: string | null;
};

// Shared full-screen "guided class" player for both breath drills and
// strength exercises — one persistent <video> element with its src swapped
// between items (a new element per item would make browsers re-block
// autoplay after the very first tap). Built generically so both session
// types reuse this exact UI instead of duplicating it.
export default function SessionPlayer({
  items,
  onClose,
  safetyNote,
}: {
  items: PlayerItem[];
  onClose: () => void;
  safetyNote?: string;
}) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [index, setIndex] = useState(0);
  const [autoplayNext, setAutoplayNext] = useState(true);
  const [isPaused, setIsPaused] = useState(false);
  const [needsTap, setNeedsTap] = useState(false);
  const [countdown, setCountdown] = useState<number | null>(null);
  const [noVideoSecondsLeft, setNoVideoSecondsLeft] = useState<number | null>(null);
  const [showNextButton, setShowNextButton] = useState(false);
  const [done, setDone] = useState(false);

  const current = items[index];
  const isLast = index === items.length - 1;

  function clearAdvanceTimers() {
    setCountdown(null);
    setNoVideoSecondsLeft(null);
    setShowNextButton(false);
  }

  function goTo(nextIndex: number) {
    clearAdvanceTimers();
    setNeedsTap(false);
    if (nextIndex >= items.length) {
      setDone(true);
      return;
    }
    setIndex(Math.max(0, nextIndex));
  }

  useEffect(() => {
    if (done) return;
    clearAdvanceTimers();
    const video = videoRef.current;
    if (!current.videoUrl || !video) return;
    video.src = current.videoUrl;
    video.load();
    video.play().then(() => setIsPaused(false)).catch(() => setNeedsTap(true));
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, done]);

  useEffect(() => {
    if (done || current.videoUrl) return;
    setNoVideoSecondsLeft(NO_VIDEO_SECONDS);
    const start = Date.now();
    const interval = setInterval(() => {
      const left = NO_VIDEO_SECONDS - Math.floor((Date.now() - start) / 1000);
      if (left <= 0) {
        clearInterval(interval);
        goTo(index + 1);
      } else {
        setNoVideoSecondsLeft(left);
      }
    }, 250);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [index, done, current.videoUrl]);

  function handleEnded() {
    if (autoplayNext) {
      let left = COUNTDOWN_SECONDS;
      setCountdown(left);
      const interval = setInterval(() => {
        left -= 1;
        if (left <= 0) {
          clearInterval(interval);
          goTo(index + 1);
        } else {
          setCountdown(left);
        }
      }, 1000);
    } else {
      setShowNextButton(true);
    }
  }

  function handleTapToPlay() {
    videoRef.current?.play().then(() => setNeedsTap(false)).catch(() => {});
  }

  function togglePause() {
    const video = videoRef.current;
    if (!video) return;
    if (video.paused) {
      video.play().catch(() => setNeedsTap(true));
    } else {
      video.pause();
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex flex-col bg-black text-off-white">
      {done ? (
        <div className="flex flex-1 flex-col items-center justify-center gap-4 px-4 text-center">
          <h2 className="font-heading text-2xl">Session complete</h2>
          <button
            onClick={onClose}
            className="rounded bg-iron-orange px-5 py-2.5 font-heading text-sm uppercase tracking-wide text-off-white"
          >
            Close
          </button>
        </div>
      ) : (
        <>
          <div className="flex items-center justify-between gap-3 px-4 py-3">
            <div>
              <div className="font-body text-xs uppercase tracking-wide text-off-white/50">
                {current.blockLabel}
              </div>
              <div className="font-heading text-sm">
                Drill {index + 1} of {items.length}
              </div>
            </div>
            <button onClick={onClose} className="font-body text-sm text-off-white/60 hover:text-off-white">
              Exit
            </button>
          </div>

          <div className="flex gap-1 px-4">
            {items.map((d, i) => (
              <div
                key={d.key}
                className={`h-1 flex-1 rounded-full ${
                  i < index ? "bg-emerald-400" : i === index ? "bg-iron-orange" : "bg-off-white/15"
                }`}
              />
            ))}
          </div>

          <div className="relative mt-3 flex flex-1 items-center justify-center bg-black px-4">
            <video
              ref={videoRef}
              onEnded={handleEnded}
              onPause={() => setIsPaused(true)}
              onPlay={() => setIsPaused(false)}
              playsInline
              className={`max-h-full max-w-full ${current.videoUrl ? "" : "hidden"}`}
            />
            {!current.videoUrl && (
              <div className="max-w-sm rounded-lg border border-off-white/10 bg-black/40 p-5 text-center">
                <p className="font-body text-sm text-off-white/50">No video for this drill</p>
                {current.description && (
                  <p className="mt-2 font-body text-sm text-off-white/70">{current.description}</p>
                )}
                {noVideoSecondsLeft !== null && (
                  <p className="mt-3 font-mono text-xs text-off-white/40">
                    Next drill in {noVideoSecondsLeft}s
                  </p>
                )}
              </div>
            )}
            {needsTap && (
              <button
                onClick={handleTapToPlay}
                className="absolute inset-0 flex items-center justify-center bg-black/60"
              >
                <span className="rounded bg-iron-orange px-5 py-2.5 font-heading text-sm uppercase tracking-wide text-off-white">
                  Tap to play
                </span>
              </button>
            )}
            {countdown !== null && (
              <div className="absolute inset-0 flex flex-col items-center justify-center gap-2 bg-black/70 text-center">
                <p className="font-body text-sm text-off-white/70">
                  Up next: {items[index + 1]?.name ?? "Session complete"}
                </p>
                <p className="font-heading text-4xl">{countdown}</p>
              </div>
            )}
            {showNextButton && (
              <div className="absolute inset-0 flex items-center justify-center bg-black/70">
                <button
                  onClick={() => goTo(index + 1)}
                  className="rounded bg-iron-orange px-5 py-2.5 font-heading text-sm uppercase tracking-wide text-off-white"
                >
                  Next: {items[index + 1]?.name ?? "Finish"}
                </button>
              </div>
            )}
          </div>

          <div className="px-4 py-3">
            <h3 className="font-heading text-base">{current.name}</h3>
            <p className="mt-1 font-mono text-xs text-off-white/50">
              {current.meta}
              {current.notes ? ` · ${current.notes}` : ""}
            </p>
            {current.videoUrl && current.description && (
              <p className="mt-2 font-body text-sm text-off-white/70">{current.description}</p>
            )}
            {safetyNote && <p className="mt-3 font-body text-xs text-iron-orange">{safetyNote}</p>}
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-off-white/10 px-4 py-3">
            <div className="flex items-center gap-3">
              <button
                onClick={() => goTo(index - 1)}
                disabled={index === 0}
                className="font-body text-sm text-off-white/70 hover:text-off-white disabled:opacity-30"
              >
                Back
              </button>
              {current.videoUrl && (
                <button
                  onClick={togglePause}
                  className="rounded border border-off-white/20 px-3 py-1.5 font-body text-sm text-off-white/80"
                >
                  {isPaused ? "Resume" : "Pause"}
                </button>
              )}
              <button
                onClick={() => goTo(index + 1)}
                className="rounded border border-off-white/20 px-3 py-1.5 font-body text-sm text-off-white/80"
              >
                {isLast ? "Finish" : "Skip"}
              </button>
            </div>
            <label className="flex items-center gap-2 font-body text-xs text-off-white/60">
              <input
                type="checkbox"
                checked={autoplayNext}
                onChange={(e) => setAutoplayNext(e.target.checked)}
              />
              Auto-play next
            </label>
          </div>
        </>
      )}
    </div>
  );
}
