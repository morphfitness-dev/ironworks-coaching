"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";

export type LibraryKind = "exercise" | "drill";

const CONFIG: Record<
  LibraryKind,
  { bucket: string; table: string; idColumn: string; revalidate: string }
> = {
  exercise: {
    bucket: "exercise-videos",
    table: "exercise_videos",
    idColumn: "exercise_id",
    revalidate: "/admin/library",
  },
  drill: {
    bucket: "breath-drill-videos",
    table: "breath_drill_videos",
    idColumn: "drill_id",
    revalidate: "/admin/breath-library",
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
  const { table, idColumn, revalidate } = CONFIG[kind];

  const admin = createAdminClient();
  const { error } = await admin.from(table).upsert({
    [idColumn]: id,
    video_url: publicUrl,
    storage_path: path,
    uploaded_at: new Date().toISOString(),
  });
  if (error) throw new Error(error.message);

  revalidatePath(revalidate);
}

export async function removeVideo(kind: LibraryKind, id: string | number, storagePath: string) {
  await requireAdmin();
  const { bucket, table, idColumn, revalidate } = CONFIG[kind];

  const admin = createAdminClient();
  await admin.storage.from(bucket).remove([storagePath]);
  const { error } = await admin.from(table).delete().eq(idColumn, id);
  if (error) throw new Error(error.message);

  revalidatePath(revalidate);
}
