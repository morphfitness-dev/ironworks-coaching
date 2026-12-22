import { requireRole } from "@/lib/auth";
import { BREATH_DRILLS, toBreathDrill, type CustomBreathDrillRow } from "@/lib/data/breathDrills";
import BreathLibraryBrowser, { type LibraryDrill } from "@/components/coach/BreathLibraryBrowser";

export default async function AdminBreathLibraryPage() {
  const { supabase } = await requireRole("admin");

  const { data: videos } = await supabase
    .from("breath_drill_videos")
    .select("drill_id, video_url, storage_path");

  const videoMap = new Map(
    (videos ?? []).map((v) => [v.drill_id, { video_url: v.video_url, storage_path: v.storage_path }])
  );

  const { data: customRows } = await supabase
    .from("breath_drills_custom")
    .select("*")
    .order("created_at", { ascending: false });

  const drills: LibraryDrill[] = [
    ...BREATH_DRILLS.map((d) => ({
      ...d,
      video_url: videoMap.get(d.id)?.video_url ?? null,
      storage_path: videoMap.get(d.id)?.storage_path ?? null,
      isCustom: false as const,
    })),
    ...(customRows ?? []).map((row) => ({
      ...toBreathDrill(row as CustomBreathDrillRow),
      video_url: row.video_url,
      storage_path: row.storage_path,
      isCustom: true as const,
    })),
  ];

  return (
    <>
      <h1 className="text-2xl">Breath Work Video Library</h1>
      <div className="mt-6">
        <BreathLibraryBrowser drills={drills} canEdit />
      </div>
    </>
  );
}
