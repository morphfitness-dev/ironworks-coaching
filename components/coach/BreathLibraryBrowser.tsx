"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { PILLARS, pillarInfo, type BreathDrill, type Position } from "@/lib/data/breathDrills";
import { createClient } from "@/lib/supabase/client";
import {
  createCustomBreathDrill,
  createVideoUploadUrl,
  deleteCustomBreathDrill,
  removeVideo,
  saveVideo,
} from "@/app/admin/library-actions";

const MAX_UPLOAD_BYTES = 500 * 1024 * 1024; // 500MB soft cap; Supabase's own
// project-level Storage file size limit (Dashboard → Storage → Configuration)
// is the real ceiling — raise that too if you need bigger clips.

const POSITIONS: Position[] = [
  "Seated",
  "Lying on back",
  "Lying on front",
  "Standing",
  "Walking",
  "In a stretch",
];

export type LibraryDrill = BreathDrill & {
  video_url: string | null;
  storage_path: string | null;
  /** True for a drill the admin added through this page (lives in
   * breath_drills_custom) rather than the static 43-drill taxonomy — only
   * these can be deleted outright. */
  isCustom: boolean;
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
  const [showAdd, setShowAdd] = useState(false);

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
          {canEdit && (
            <button
              onClick={() => setShowAdd(true)}
              className="rounded bg-iron-orange px-3 py-1.5 font-heading text-xs uppercase tracking-wide text-off-white transition hover:opacity-90"
            >
              + Add drill
            </button>
          )}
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
      {showAdd && <AddDrillModal onClose={() => setShowAdd(false)} />}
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
    const kind = drill.isCustom ? "custom-drill" : "drill";
    startTransition(async () => {
      try {
        const ext = file.name.split(".").pop() || "mp4";
        const { signedUrl, token, path, bucket } = await createVideoUploadUrl(
          kind,
          drill.id,
          ext
        );

        const supabase = createClient();
        const { error: uploadError } = await supabase.storage
          .from(bucket)
          .uploadToSignedUrl(path, token, file, { contentType: file.type || "video/mp4" });
        if (uploadError) throw new Error(uploadError.message);

        const { data: publicUrlData } = supabase.storage.from(bucket).getPublicUrl(path);
        await saveVideo(kind, drill.id, path, publicUrlData.publicUrl);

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
        await removeVideo(drill.isCustom ? "custom-drill" : "drill", drill.id, drill.storage_path!);
        router.refresh();
        onClose();
      } catch (e) {
        setError(e instanceof Error ? e.message : "Could not remove video.");
      }
    });
  }

  function handleDeleteDrill() {
    if (!window.confirm(`Delete "${drill.name}" from the library entirely? This can't be undone.`)) {
      return;
    }
    setError(null);
    startTransition(async () => {
      try {
        await deleteCustomBreathDrill(drill.id, drill.storage_path);
        router.refresh();
        onClose();
      } catch (e) {
        setError(e instanceof Error ? e.message : "Could not delete drill.");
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
            <div className="mt-2 flex flex-wrap justify-between gap-2">
              <div className="flex flex-wrap gap-2">
                {drill.video_url && (
                  <button
                    type="button"
                    onClick={handleRemove}
                    disabled={isPending}
                    className="rounded border border-iron-orange/40 px-3 py-1.5 font-body text-sm text-iron-orange disabled:opacity-40"
                  >
                    Remove video
                  </button>
                )}
                {drill.isCustom && (
                  <button
                    type="button"
                    onClick={handleDeleteDrill}
                    disabled={isPending}
                    className="rounded border border-iron-orange/40 px-3 py-1.5 font-body text-sm text-iron-orange disabled:opacity-40"
                  >
                    Delete drill
                  </button>
                )}
              </div>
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

function AddDrillModal({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const [name, setName] = useState("");
  const [pillar, setPillar] = useState(PILLARS[0].key);
  const [category, setCategory] = useState("");
  const [position, setPosition] = useState<Position>("Seated");
  const [minutes, setMinutes] = useState("5");
  const [description, setDescription] = useState("");
  const [hold, setHold] = useState(false);
  const [healthFlagRule, setHealthFlagRule] = useState("");

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!name.trim()) {
      setError("Name is required.");
      return;
    }
    const file = fileInputRef.current?.files?.[0];
    if (file && file.size > MAX_UPLOAD_BYTES) {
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
        const id = await createCustomBreathDrill({
          name,
          pillar,
          category,
          trains: description,
          description,
          minutes: Number(minutes) || 0,
          position,
          hold,
          healthFlagRule,
        });

        if (file) {
          const ext = file.name.split(".").pop() || "mp4";
          const { signedUrl, token, path, bucket } = await createVideoUploadUrl(
            "custom-drill",
            id,
            ext
          );
          const supabase = createClient();
          const { error: uploadError } = await supabase.storage
            .from(bucket)
            .uploadToSignedUrl(path, token, file, { contentType: file.type || "video/mp4" });
          if (uploadError) throw new Error(uploadError.message);
          const { data: publicUrlData } = supabase.storage.from(bucket).getPublicUrl(path);
          await saveVideo("custom-drill", id, path, publicUrlData.publicUrl);
        }

        router.refresh();
        onClose();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not add drill.");
      }
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={onClose}>
      <form
        onSubmit={handleSubmit}
        className="w-full max-w-lg rounded-xl border border-off-white/10 bg-graphite p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="font-heading text-lg">Add a breath drill</h2>
        <p className="mt-1 font-body text-xs text-off-white/50">
          Appears in the library and the breath session builder&rsquo;s drill picker right away —
          add the video now or come back and upload it later.
        </p>

        <label className="mt-4 block font-body text-xs text-off-white/60">Name</label>
        <input
          value={name}
          onChange={(e) => setName(e.target.value)}
          required
          className="mt-1 w-full rounded border border-off-white/20 bg-graphite px-3 py-2 font-body text-off-white"
        />

        <div className="mt-3 flex gap-3">
          <div className="flex-1">
            <label className="mb-1 block font-body text-xs text-off-white/60">Pillar</label>
            <select
              value={pillar}
              onChange={(e) => setPillar(e.target.value)}
              className="w-full rounded border border-off-white/20 bg-graphite px-3 py-2 font-body text-off-white"
            >
              {PILLARS.map((p) => (
                <option key={p.key} value={p.key}>
                  {p.label}
                </option>
              ))}
            </select>
          </div>
          <div className="flex-1">
            <label className="mb-1 block font-body text-xs text-off-white/60">Category</label>
            <input
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              placeholder="e.g. Mobility"
              className="w-full rounded border border-off-white/20 bg-graphite px-3 py-2 font-body text-off-white"
            />
          </div>
        </div>

        <div className="mt-3 flex gap-3">
          <div className="flex-1">
            <label className="mb-1 block font-body text-xs text-off-white/60">Position</label>
            <select
              value={position}
              onChange={(e) => setPosition(e.target.value as Position)}
              className="w-full rounded border border-off-white/20 bg-graphite px-3 py-2 font-body text-off-white"
            >
              {POSITIONS.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>
          </div>
          <div className="w-28">
            <label className="mb-1 block font-body text-xs text-off-white/60">Minutes</label>
            <input
              type="number"
              min="0"
              step="0.5"
              value={minutes}
              onChange={(e) => setMinutes(e.target.value)}
              className="w-full rounded border border-off-white/20 bg-graphite px-3 py-2 font-mono text-off-white"
            />
          </div>
        </div>

        <label className="mt-3 block font-body text-xs text-off-white/60">Description</label>
        <textarea
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          rows={3}
          className="mt-1 w-full rounded border border-off-white/20 bg-graphite px-3 py-2 font-body text-off-white"
        />

        <label className="mt-3 flex items-center gap-2 font-body text-sm text-off-white">
          <input type="checkbox" checked={hold} onChange={(e) => setHold(e.target.checked)} />
          Breath-hold drill (needs a safety check before assigning)
        </label>
        {hold && (
          <input
            value={healthFlagRule}
            onChange={(e) => setHealthFlagRule(e.target.value)}
            placeholder="e.g. Allowed / Not for pregnancy / Coach discretion"
            className="mt-2 w-full rounded border border-off-white/20 bg-graphite px-3 py-2 font-body text-off-white"
          />
        )}

        <label htmlFor="newDrillVideoFile" className="mt-4 block font-body text-xs text-off-white/60">
          Demo clip (optional — up to 500MB, can add later instead)
        </label>
        <input
          ref={fileInputRef}
          id="newDrillVideoFile"
          name="file"
          type="file"
          accept="video/*"
          className="mt-1 font-body text-sm text-off-white/70"
        />

        {error && <p className="mt-2 font-body text-xs text-iron-orange">{error}</p>}

        <div className="mt-5 flex justify-end gap-2">
          <button
            type="button"
            onClick={onClose}
            className="rounded border border-off-white/20 px-3 py-1.5 font-body text-sm text-off-white/80"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={isPending}
            className="rounded bg-iron-orange px-3 py-1.5 font-heading text-sm uppercase tracking-wide text-off-white disabled:opacity-50"
          >
            {isPending ? "Adding..." : "Add drill"}
          </button>
        </div>
      </form>
    </div>
  );
}
