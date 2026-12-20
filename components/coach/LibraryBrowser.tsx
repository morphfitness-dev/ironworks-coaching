"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { CATEGORIES, catInfo, type Exercise } from "@/lib/data/exercises";
import { createClient } from "@/lib/supabase/client";
import { createVideoUploadUrl, removeVideo, saveVideo } from "@/app/admin/library-actions";

const MAX_UPLOAD_BYTES = 500 * 1024 * 1024; // 500MB soft cap; Supabase's own
// project-level Storage file size limit (Dashboard → Storage → Configuration)
// is the real ceiling — raise that too if you need bigger clips.

export type LibraryExercise = Exercise & {
  video_url: string | null;
  storage_path: string | null;
};

export default function LibraryBrowser({
  exercises,
  canEdit = false,
}: {
  exercises: LibraryExercise[];
  canEdit?: boolean;
}) {
  const [filter, setFilter] = useState("");
  const [openId, setOpenId] = useState<number | null>(null);

  const byCategory = useMemo(() => {
    const map = new Map<string, LibraryExercise[]>();
    exercises.forEach((ex) => {
      if (filter && ex.cat !== filter) return;
      const list = map.get(ex.cat) ?? [];
      list.push(ex);
      map.set(ex.cat, list);
    });
    return map;
  }, [exercises, filter]);

  const openExercise = exercises.find((ex) => ex.id === openId) ?? null;

  return (
    <div className="flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <p className="font-body text-sm text-off-white/60">
          {exercises.length} exercises in the library.{" "}
          {canEdit
            ? "Demo videos appear once you film and upload them — click a card to preview or upload."
            : "Click a card to preview its demo video."}
        </p>
        <div className="flex items-center gap-2">
          <label htmlFor="libFilter" className="font-body text-sm text-off-white/60">
            Filter
          </label>
          <select
            id="libFilter"
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
            className="rounded border border-off-white/20 bg-graphite px-2 py-1.5 font-body text-sm text-off-white"
          >
            <option value="">All categories</option>
            {CATEGORIES.map((c) => (
              <option key={c.key} value={c.key}>
                {c.label}
              </option>
            ))}
          </select>
        </div>
      </div>

      {CATEGORIES.map((c) => {
        const list = byCategory.get(c.key);
        if (!list || !list.length) return null;
        return (
          <div key={c.key}>
            <div className="mb-2 mt-4 font-body text-xs uppercase tracking-wide text-off-white/40">
              {c.label}
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
              {list.map((ex) => (
                <button
                  key={ex.id}
                  onClick={() => setOpenId(ex.id)}
                  className="flex flex-col gap-2 rounded-lg border border-off-white/10 bg-black/20 p-4 text-left transition hover:border-iron-orange/60"
                >
                  <div className="flex aspect-video items-center justify-center rounded border border-off-white/10 bg-black/40 font-body text-xs text-off-white/40">
                    {ex.video_url ? "▶ Play clip" : "No video yet"}
                  </div>
                  <h3 className="font-heading text-sm">{ex.name}</h3>
                  <div className="flex justify-between gap-2">
                    <span className="rounded-full border border-off-white/15 px-2 py-0.5 font-mono text-[11px] text-off-white/60">
                      {ex.plane}
                    </span>
                    <span className="rounded-full border border-off-white/15 px-2 py-0.5 font-body text-[11px] text-off-white/60">
                      {ex.glabel}
                    </span>
                  </div>
                </button>
              ))}
            </div>
          </div>
        );
      })}

      {!exercises.length && (
        <p className="py-6 font-body text-sm text-off-white/40">No exercises match that filter.</p>
      )}

      {openExercise && (
        <VideoModal exercise={openExercise} canEdit={canEdit} onClose={() => setOpenId(null)} />
      )}
    </div>
  );
}

function VideoModal({
  exercise,
  canEdit,
  onClose,
}: {
  exercise: LibraryExercise;
  canEdit: boolean;
  onClose: () => void;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const ci = catInfo(exercise.cat);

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
        // The video bytes go straight from the browser to Supabase Storage
        // via a short-lived signed upload URL, never through our server (a
        // Server Action caps request bodies at 1MB) and without needing any
        // storage RLS check on the browser's own session.
        const ext = file.name.split(".").pop() || "mp4";
        const { signedUrl, token, path, bucket } = await createVideoUploadUrl(
          "exercise",
          exercise.id,
          ext
        );

        const supabase = createClient();
        const { error: uploadError } = await supabase.storage
          .from(bucket)
          .uploadToSignedUrl(path, token, file, { contentType: file.type || "video/mp4" });
        if (uploadError) throw new Error(uploadError.message);

        const { data: publicUrlData } = supabase.storage.from(bucket).getPublicUrl(path);
        await saveVideo("exercise", exercise.id, path, publicUrlData.publicUrl);

        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Upload failed.");
      }
    });
  }

  function handleRemove() {
    if (!exercise.storage_path) return;
    setError(null);
    startTransition(async () => {
      try {
        await removeVideo("exercise", exercise.id, exercise.storage_path!);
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
        <h2 className="font-heading text-lg">{exercise.name}</h2>
        <p className="mt-1 font-body text-xs text-off-white/50">
          {exercise.glabel} · {ci.label} · {exercise.plane} plane
        </p>

        <div className="mt-4 flex aspect-video items-center justify-center overflow-hidden rounded border border-off-white/10 bg-black/40">
          {exercise.video_url ? (
            <video controls className="h-full w-full object-cover" src={exercise.video_url} />
          ) : (
            <span className="px-4 text-center font-body text-sm text-off-white/40">
              No demo video uploaded for this exercise yet.
            </span>
          )}
        </div>

        {canEdit ? (
          <form onSubmit={handleUpload} className="mt-4 flex flex-col gap-2">
            <label htmlFor="videoFile" className="font-body text-xs text-off-white/60">
              Upload a demo clip (up to 500MB)
            </label>
            <input
              ref={fileInputRef}
              id="videoFile"
              name="file"
              type="file"
              accept="video/*"
              required
              className="font-body text-sm text-off-white/70"
            />
            {error && <p className="font-body text-xs text-iron-orange">{error}</p>}
            <div className="mt-2 flex justify-between gap-2">
              {exercise.video_url ? (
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
