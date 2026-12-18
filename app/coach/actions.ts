"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import type {
  BreathRow,
  CardioFields,
  DailyPracticeRow,
  ExerciseRow,
  PhaseKey,
  SessionType,
} from "@/lib/types";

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
  sessionType: SessionType;
  sessionId: string | null;
  breathSessionId: string | null;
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
    session_type: input.sessionType,
    session_id: input.sessionType === "strength" ? input.sessionId : null,
    breath_session_id: input.sessionType === "breath" ? input.breathSessionId : null,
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

export async function saveBreathSession(input: {
  id: string | null;
  clientId: string;
  name: string;
  sessionFocus: string;
  warmup: BreathRow[];
  repositioning: BreathRow[];
  main: BreathRow[];
  accessory: BreathRow[];
  core_breath: BreathRow[];
  finish: BreathRow[];
  dailyPractice: DailyPracticeRow[];
}) {
  const { supabase, user } = await requireCoach();
  const payload = {
    client_id: input.clientId,
    coach_id: user.id,
    name: input.name.trim() || "Untitled breath session",
    session_focus: input.sessionFocus,
    warmup: input.warmup,
    repositioning: input.repositioning,
    main: input.main,
    accessory: input.accessory,
    core_breath: input.core_breath,
    finish: input.finish,
    daily_practice: input.dailyPractice,
    updated_at: new Date().toISOString(),
  };

  let sessionId = input.id;
  if (sessionId) {
    const { error } = await supabase.from("breath_sessions").update(payload).eq("id", sessionId);
    if (error) throw new Error(error.message);
  } else {
    const { data, error } = await supabase
      .from("breath_sessions")
      .insert(payload)
      .select("id")
      .single();
    if (error) throw new Error(error.message);
    sessionId = data.id;
  }

  revalidatePath(`/coach/clients/${input.clientId}/breath-builder`);
  revalidatePath(`/coach/clients/${input.clientId}`);
  return sessionId;
}

export async function deleteBreathSession(sessionId: string, clientId: string) {
  const { supabase } = await requireCoach();
  const { error } = await supabase.from("breath_sessions").delete().eq("id", sessionId);
  if (error) throw new Error(error.message);
  revalidatePath(`/coach/clients/${clientId}/breath-builder`);
  revalidatePath(`/coach/clients/${clientId}`);
}

// Video upload/remove happen directly from the browser (see
// components/coach/LibraryBrowser.tsx) straight to Supabase Storage, not
// through a server action — Next.js Server Actions cap request bodies at
// 1MB by default, which would silently reject any real video file.
