"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type { CardioFields, ExerciseRow, PhaseKey } from "@/lib/types";

async function requireCoach() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated.");
  return { supabase, user };
}

function dateKey(d: Date) {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(
    d.getDate()
  ).padStart(2, "0")}`;
}

function parseDateKey(s: string) {
  const [y, m, d] = s.split("-").map(Number);
  return new Date(y, m - 1, d);
}

export async function addClient(formData: FormData) {
  const { supabase, user } = await requireCoach();
  const name = String(formData.get("name") ?? "").trim();
  const note = String(formData.get("note") ?? "").trim();
  if (!name) throw new Error("Enter a client name.");

  const { data, error } = await supabase
    .from("clients")
    .insert({ coach_id: user.id, name, note })
    .select("id")
    .single();
  if (error) throw new Error(error.message);

  revalidatePath("/coach/clients");
  redirect(`/coach/clients/${data.id}`);
}

export async function deleteClient(clientId: string) {
  const { supabase } = await requireCoach();
  const { error } = await supabase.from("clients").delete().eq("id", clientId);
  if (error) throw new Error(error.message);
  revalidatePath("/coach/clients");
  redirect("/coach/clients");
}

export async function saveSession(input: {
  id: string | null;
  clientId: string;
  name: string;
  phase: PhaseKey;
  warmup: ExerciseRow[];
  main: ExerciseRow[];
  core: ExerciseRow[];
  cardio: CardioFields;
}) {
  const { supabase, user } = await requireCoach();
  const payload = {
    client_id: input.clientId,
    coach_id: user.id,
    name: input.name.trim() || "Untitled session",
    phase: input.phase,
    warmup: input.warmup,
    main: input.main,
    core: input.core,
    cardio: input.cardio,
    updated_at: new Date().toISOString(),
  };

  let sessionId = input.id;
  if (sessionId) {
    const { error } = await supabase.from("sessions").update(payload).eq("id", sessionId);
    if (error) throw new Error(error.message);
  } else {
    const { data, error } = await supabase
      .from("sessions")
      .insert(payload)
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    sessionId = data.id;
  }

  revalidatePath(`/coach/clients/${input.clientId}/builder`);
  revalidatePath(`/coach/clients/${input.clientId}`);
  return sessionId;
}

export async function deleteSession(sessionId: string, clientId: string) {
  const { supabase } = await requireCoach();
  const { error } = await supabase.from("sessions").delete().eq("id", sessionId);
  if (error) throw new Error(error.message);
  revalidatePath(`/coach/clients/${clientId}/builder`);
  revalidatePath(`/coach/clients/${clientId}`);
}

export async function scheduleSession(input: {
  clientId: string;
  sessionId: string;
  startDate: string;
  time: string;
  note: string;
  repeatWeekly: boolean;
  days: number[];
  until: string | null;
}) {
  const { supabase, user } = await requireCoach();

  const dates: string[] = [];
  if (input.repeatWeekly && input.days.length) {
    const start = parseDateKey(input.startDate);
    const maxEnd = new Date(start);
    maxEnd.setDate(maxEnd.getDate() + 26 * 7);
    const until = input.until ? parseDateKey(input.until) : null;
    const end = until && until < maxEnd ? until : maxEnd;
    const cur = new Date(start);
    let guard = 0;
    while (cur <= end && guard < 200) {
      if (input.days.includes(cur.getDay())) dates.push(dateKey(cur));
      cur.setDate(cur.getDate() + 1);
      guard++;
    }
  } else {
    dates.push(input.startDate);
  }

  const rows = dates.map((date) => ({
    client_id: input.clientId,
    session_id: input.sessionId,
    coach_id: user.id,
    date,
    time: input.time,
    note: input.note,
    done: false,
  }));

  const { error } = await supabase.from("schedule").insert(rows);
  if (error) throw new Error(error.message);

  revalidatePath(`/coach/clients/${input.clientId}/calendar`);
  return dates.length;
}

export async function deleteScheduleEntry(entryId: string, clientId: string) {
  const { supabase } = await requireCoach();
  const { error } = await supabase.from("schedule").delete().eq("id", entryId);
  if (error) throw new Error(error.message);
  revalidatePath(`/coach/clients/${clientId}/calendar`);
}

export async function toggleScheduleDone(entryId: string, done: boolean, clientId: string) {
  const { supabase } = await requireCoach();
  const { error } = await supabase.from("schedule").update({ done }).eq("id", entryId);
  if (error) throw new Error(error.message);
  revalidatePath(`/coach/clients/${clientId}/calendar`);
}

export async function uploadExerciseVideo(formData: FormData) {
  const { supabase } = await requireCoach();
  const exerciseId = Number(formData.get("exerciseId"));
  const file = formData.get("file") as File | null;
  if (!exerciseId) throw new Error("Missing exercise id.");
  if (!file || file.size === 0) throw new Error("Choose a video file first.");
  if (file.size > 100 * 1024 * 1024) throw new Error("That clip is over 100MB — trim it and try again.");

  const ext = file.name.split(".").pop() || "mp4";
  const path = `${exerciseId}/${Date.now()}.${ext}`;

  const { error: uploadError } = await supabase.storage
    .from("exercise-videos")
    .upload(path, file, { contentType: file.type || "video/mp4", upsert: true });
  if (uploadError) throw new Error(uploadError.message);

  const { data: publicUrlData } = supabase.storage.from("exercise-videos").getPublicUrl(path);

  const { error } = await supabase.from("exercise_videos").upsert({
    exercise_id: exerciseId,
    video_url: publicUrlData.publicUrl,
    storage_path: path,
    uploaded_at: new Date().toISOString(),
  });
  if (error) throw new Error(error.message);

  revalidatePath("/coach/library");
  return publicUrlData.publicUrl;
}

export async function removeExerciseVideo(exerciseId: number, storagePath: string) {
  const { supabase } = await requireCoach();
  await supabase.storage.from("exercise-videos").remove([storagePath]);
  const { error } = await supabase.from("exercise_videos").delete().eq("exercise_id", exerciseId);
  if (error) throw new Error(error.message);
  revalidatePath("/coach/library");
}
