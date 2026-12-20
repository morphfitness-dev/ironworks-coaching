import { requireRole } from "@/lib/auth";
import { EXERCISES } from "@/lib/data/exercises";
import LibraryBrowser, { type LibraryExercise } from "@/components/coach/LibraryBrowser";

export default async function AdminLibraryPage() {
  const { supabase } = await requireRole("admin");

  const { data: videos } = await supabase
    .from("exercise_videos")
    .select("exercise_id, video_url, storage_path");

  const videoMap = new Map(
    (videos ?? []).map((v) => [v.exercise_id, { video_url: v.video_url, storage_path: v.storage_path }])
  );

  const exercises: LibraryExercise[] = EXERCISES.map((ex) => ({
    ...ex,
    video_url: videoMap.get(ex.id)?.video_url ?? null,
    storage_path: videoMap.get(ex.id)?.storage_path ?? null,
  }));

  return (
    <>
      <h1 className="text-2xl">Strength Video Library</h1>
      <div className="mt-6">
        <LibraryBrowser exercises={exercises} canEdit />
      </div>
    </>
  );
}
