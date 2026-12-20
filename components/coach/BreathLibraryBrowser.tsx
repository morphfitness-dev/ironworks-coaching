"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { PILLARS, pillarInfo, type BreathDrill } from "@/lib/data/breathDrills";
import { createClient } from "@/lib/supabase/client";
import { createVideoUploadUrl, removeVideo, saveVideo } from "@/app/admin/library-actions";

const MAX_UPLOAD_BYTES = 500 * 1024 * 1024; // 500MB soft cap; Supabase's own
// project-level Storage file size limit (Dashboard → Storage → Configuration)
// is the real ceiling — raise that too if you need bigger clips.

export type LibraryDrill = BreathDrill & {
  video_url: string | null;
  storage_path: string | null;
};

export default function BreathLibraryBrowser({
  drills,
  canEdit = false,
}: {
  drills: LibraryDrill[];
  canEdit?: boolean;
}) {
  const [filter, setFilter] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);

  const categories = useMemo(() => {
    const set = new Set<string>();
    drills.forEach((d) => set.add(d.category));
    return Array.from(set).sort();
  }, [drills]);

  const byPillar = useMemo(() => {
    const map = new Map<string, LibraryDrill[]>();
    drills.forEach((d) => {
      if (filter && d.category !== filter) return;
      const list = map.get(d.pillar) ?? [];
      list.push(d);
      map.set(d.pillar, list);
    });
    return map;
  }, [drills, filter]);

  const openDrill = drills.find((d) => d.id === openId) ?? null;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-body text-sm text-off-white/60">
          {drills.length} breath drills in the library.{" "}
          {canEdit
            ? "Demo videos appear once you film and upload them — click a card to preview or upload."
            : "Click a card to preview its demo video."}
        </p>
        <div className="flex items-center gap-2">
          <label htmlFor="breathFilter" className="font-body text-sm text-off-white/60">
            Filter
          </label>
          <select
            id="breathFilter"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="rounded border border-off-white/20 bg-graphite px-2 py-1.5 font-body text-sm text-off-white"
          >
            <option value="">All categories</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>
        </div>
      </div>

      {PILLARS.map((p) => {
        const list = byPillar.get(p.key);
        if (!list || !list.length) return null;
        return (
          <div key={p.key}>
            <div className="mb-2 mt-4 flex items-center gap-2 font-body text-xs uppercase tracking-wide text-off-white/40">
              <span
                className="inline-block h-2 w-2 rounded-full"
                style={{ backgroundColor: p.color }}
              />
              {p.label}
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {list.map((d) => (
                <button
                  key={d.id}
                  onClick={() => setOpenId(d.id)}
                  className="flex flex-col gap-2 rounded-lg border border-off-white/10 bg-black/20 p-4 text-left transition hover:border-iron-orange/60"
                >
                  <div className="flex aspect-video items-center justify-center rounded border border-off-white/10 bg-black/40 font-body text-xs text-off-white/40">
                    {d.video_url ? "▶ Play clip" : "No video yet"}
                  </div>
                  <h3 className="font-heading text-sm">{d.name}</h3>
                  <p className="line-clamp-2 font-body text-xs text-off-white/50">{d.trains}</p>
                  <div className="flex flex-wrap justify-between gap-2">
                    <span className="rounded-full border border-off-white/15 px-2 py-0.5 font-mono text-[11px] text-off-white/60">
                      {d.minutes} min
                    </span>
                    <span className="rounded-full border border-off-white/15 px-2 py-0.5 font-body text-[11px] text-off-white/60">
                      {d.category}
                    </span>
                    {d.hold && (
                      <span className="rounded-full border border-iron-orange/40 px-2 py-0.5 font-body text-[11px] text-iron-orange">
                        Hold — safety check
                      </span>
                    )}
                  </div>
                </button>
              ))}
            </div>
          </div>
        );
      })}

      {!drills.length && (
        <p className="py-6 font-body text-sm text-off-white/40">No drills match that filter.</p>
      )}

      {openDrill && <DrillModal drill={openDrill} canEdit={canEdit} onClose={() => setOpenId(null)} />}
    </div>
  );
}

function DrillModal({
  drill,
  canEdit,
  onClose,
}: {
  drill: LibraryDrill;
  canEdit: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const pi = pillarInfo(drill.pillar);

  function handleUpload(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const file = fileInputRef.current?.files?.[0];
    if (!file) {
      setError("Choose a video file first.");
      return;
    }
    if (file.size > MAX_UPLOAD_BYTES) {
      setError(
        `That clip is ${Math.round(file.size / 1024 / 1024)}MB, over the ${Math.round(
          MAX_UPLOAD_BYTES / 1024 / 1024
        )}MB limit — trim it and try again.`
      );
      return;
    }
    setError(null);
    startTransition(async () => {
      try {
        const ext = file.name.split(".").pop() || "mp4";
        const { signedUrl, token, path, bucket } = await createVideoUploadUrl(
          "drill",
          drill.id,
          ext
        );

        const supabase = createClient();
        const { error: uploadError } = await supabase.storage
          .from(bucket)
          .uploadToSignedUrl(path, token, file, { contentType: file.type || "video/mp4" });
        if (uploadError) throw new Error(uploadError.message);

        const { data: publicUrlData } = supabase.storage.from(bucket).getPublicUrl(path);
        await saveVideo("drill", drill.id, path, publicUrlData.publicUrl);

        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Upload failed.");
      }
    });
  }

  function handleRemove() {
    if (!drill.storage_path) return;
    setError(null);
    startTransition(async () => {
      try {
        await removeVideo("drill", drill.id, drill.storage_path!);
        router.refresh();
        onClose();
      } catch (e) {
        setError(e instanceof Error ? e.message : "Could not remove video.");
      }
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={onClose}>
      <div
        className="w-full max-w-lg rounded-xl border border-off-white/10 bg-graphite p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="font-heading text-lg">{drill.name}</h2>
        <p className="mt-1 font-body text-xs text-off-white/50">
          {pi.label} · {drill.category} · {drill.position} · {drill.minutes} min
        </p>
        <p className="mt-2 font-body text-sm text-off-white/70">{drill.description}</p>

        {drill.hold && (
          <p className="mt-2 rounded border border-iron-orange/40 bg-iron-orange/10 px-3 py-2 font-body text-xs text-iron-orange">
            Breath-hold drill — {drill.healthFlagRule}. Check client health screening before
            assigning.
          </p>
        )}

        <div className="mt-4 flex aspect-video items-center justify-center overflow-hidden rounded border border-off-white/10 bg-black/40">
          {drill.video_url ? (
            <video controls className="h-full w-full object-cover" src={drill.video_url} />
          ) : (
            <span className="px-4 text-center font-body text-sm text-off-white/40">
              No demo video uploaded for this drill yet.
            </span>
          )}
        </div>

        {canEdit ? (
          <form onSubmit={handleUpload} className="mt-4 flex flex-col gap-2">
            <label htmlFor="drillVideoFile" className="font-body text-xs text-off-white/60">
              Upload a demo clip (up to 500MB)
            </label>
            <input
              ref={fileInputRef}
              id="drillVideoFile"
              name="file"
              type="file"
              accept="video/*"
              required
              className="font-body text-sm text-off-white/70"
            />
            {error && <p className="font-body text-xs text-iron-orange">{error}</p>}
            <div className="mt-2 flex justify-between gap-2">
              {drill.video_url ? (
                <button
                  type="button"
                  onClick={handleRemove}
                  disabled={isPending}
                  className="rounded border border-iron-orange/40 px-3 py-1.5 font-body text-sm text-iron-orange disabled:opacity-40"
                >
                  Remove video
                </button>
              ) : (
                <span />
              )}
              <div className="flex gap-2">
                <button
                  type="button"
                  onClick={onClose}
                  className="rounded border border-off-white/20 px-3 py-1.5 font-body text-sm text-off-white/80"
                >
                  Close
                </button>
                <button
                  type="submit"
                  disabled={isPending}
                  className="rounded bg-iron-orange px-3 py-1.5 font-heading text-sm uppercase tracking-wide text-off-white disabled:opacity-50"
                >
                  {isPending ? "Uploading..." : "Upload"}
                </button>
              </div>
            </div>
          </form>
        ) : (
          <div className="mt-4 flex justify-end">
            <button
              type="button"
              onClick={onClose}
              className="rounded border border-off-white/20 px-3 py-1.5 font-body text-sm text-off-white/80"
            >
              Close
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
