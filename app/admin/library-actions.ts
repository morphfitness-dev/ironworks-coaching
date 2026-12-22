"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { Position } from "@/lib/data/breathDrills";

export type LibraryKind = "exercise" | "drill" | "custom-drill";

const CONFIG: Record<
  LibraryKind,
  {
    bucket: string;
    table: string;
    idColumn: string;
    revalidate: string[];
    /** True for a table whose whole row IS the video (the two legacy join
     * tables below) — "removing the video" there means deleting the row.
     * False for custom-drill, where the row is the drill itself and
     * removing its video should only clear the video columns. */
    rowIsVideo: boolean;
  }
> = {
  exercise: {
    bucket: "exercise-videos",
    table: "exercise_videos",
    idColumn: "exercise_id",
    revalidate: ["/admin/library"],
    rowIsVideo: true,
  },
  drill: {
    bucket: "breath-drill-videos",
    table: "breath_drill_videos",
    idColumn: "drill_id",
    revalidate: ["/admin/breath-library"],
    rowIsVideo: true,
  },
  "custom-drill": {
    bucket: "breath-drill-videos",
    table: "breath_drills_custom",
    idColumn: "id",
    revalidate: ["/admin/breath-library", "/coach/breath-library"],
    rowIsVideo: false,
  },
};

async function requireAdmin() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated.");

  const { data: profile } = await supabase
    .from("users_profile")
    .select("role")
    .eq("id", user.id)
    .single();
  if (profile?.role !== "admin") throw new Error("Not authorized.");
}

// Uploads go: browser asks us for a signed upload URL (this action, using
// the service-role client) -> browser uploads the actual video bytes
// straight to that URL, bypassing both our server (Server Actions cap
// request bodies at 1MB) and the storage RLS policies that turned out to
// misbehave for a plain authenticated coach session (see migration 009's
// comment) — a signed URL carries its own pre-checked authorization, so
// there's no coach-role RLS check left to get wrong.
export async function createVideoUploadUrl(kind: LibraryKind, id: string | number, fileExt: string) {
  await requireAdmin();
  const { bucket } = CONFIG[kind];
  const path = `${id}/${Date.now()}.${fileExt}`;

  const admin = createAdminClient();
  const { data, error } = await admin.storage.from(bucket).createSignedUploadUrl(path);
  if (error || !data) throw new Error(error?.message ?? "Could not prepare upload.");

  return { signedUrl: data.signedUrl, token: data.token, path, bucket };
}

export async function saveVideo(kind: LibraryKind, id: string | number, path: string, publicUrl: string) {
  await requireAdmin();
  const { table, idColumn, revalidate, rowIsVideo } = CONFIG[kind];

  const admin = createAdminClient();
  // The two legacy join tables (exercise/drill) have no row for this id
  // until a video exists, so this upsert both creates and updates them.
  // custom-drill's row already exists (created by createCustomBreathDrill)
  // — this only ever updates its video columns, never inserts a bare row
  // missing the required name/pillar/etc.
  const { error } = await admin.from(table).upsert({
    [idColumn]: id,
    video_url: publicUrl,
    storage_path: path,
    ...(rowIsVideo ? { uploaded_at: new Date().toISOString() } : {}),
  });
  if (error) throw new Error(error.message);

  revalidate.forEach((p) => revalidatePath(p));
}

export async function removeVideo(kind: LibraryKind, id: string | number, storagePath: string) {
  await requireAdmin();
  const { bucket, table, idColumn, revalidate, rowIsVideo } = CONFIG[kind];

  const admin = createAdminClient();
  await admin.storage.from(bucket).remove([storagePath]);
  // rowIsVideo tables (the two legacy join tables) have nothing left once
  // the video's gone, so the whole row goes; custom-drill's row is the
  // drill itself, so only its video columns are cleared.
  const { error } = rowIsVideo
    ? await admin.from(table).delete().eq(idColumn, id)
    : await admin.from(table).update({ video_url: null, storage_path: null }).eq(idColumn, id);
  if (error) throw new Error(error.message);

  revalidate.forEach((p) => revalidatePath(p));
}

export type CreateCustomBreathDrillInput = {
  name: string;
  pillar: string;
  category: string;
  trains: string;
  description: string;
  minutes: number;
  position: Position;
  hold: boolean;
  healthFlagRule: string;
};

export async function createCustomBreathDrill(input: CreateCustomBreathDrillInput): Promise<string> {
  await requireAdmin();
  if (!input.name.trim()) throw new Error("Name is required.");
  if (!input.pillar.trim()) throw new Error("Pillar is required.");

  const admin = createAdminClient();
  const { data, error } = await admin
    .from("breath_drills_custom")
    .insert({
      name: input.name.trim(),
      pillar: input.pillar,
      category: input.category.trim(),
      trains: input.trains.trim(),
      description: input.description.trim(),
      minutes: input.minutes,
      position: input.position,
      hold: input.hold,
      health_flag_rule: input.hold ? input.healthFlagRule.trim() : "",
    })
    .select("id")
    .single();
  if (error || !data) throw new Error(error?.message ?? "Could not create drill.");

  CONFIG["custom-drill"].revalidate.forEach((p) => revalidatePath(p));
  return data.id as string;
}

export async function deleteCustomBreathDrill(id: string, storagePath: string | null) {
  await requireAdmin();
  const admin = createAdminClient();

  if (storagePath) {
    await admin.storage.from(CONFIG["custom-drill"].bucket).remove([storagePath]);
  }
  const { error } = await admin.from("breath_drills_custom").delete().eq("id", id);
  if (error) throw new Error(error.message);

  CONFIG["custom-drill"].revalidate.forEach((p) => revalidatePath(p));
}
