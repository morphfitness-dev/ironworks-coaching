"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import { generatePassword } from "@/lib/password";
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

// Returns the plaintext password once — it is never stored anywhere (Supabase
// only keeps the hash) and never shown again after this response, so the
// coach needs to copy it immediately and relay it to the client themselves
// (text, email, in person — whatever's reliable). This sidesteps outbound
// email entirely, which is what the old OTP-code flow depended on.
export async function inviteClient(clientId: string, email: string): Promise<string> {
  const { supabase, user } = await requireCoach();
  const trimmedEmail = email.trim().toLowerCase();
  if (!trimmedEmail) throw new Error("Enter the client's email.");

  const { data: client, error: clientError } = await supabase
    .from("clients")
    .select("id, name, user_id")
    .eq("id", clientId)
    .eq("coach_id", user.id)
    .single();
  if (clientError || !client) throw new Error("Client not found.");
  if (client.user_id) throw new Error("This client already has an account linked.");

  const admin = createAdminClient();
  const password = generatePassword();

  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email: trimmedEmail,
    password,
    email_confirm: true,
    user_metadata: { full_name: client.name, role: "client" },
  });
  if (createError || !created.user) {
    const alreadyExists = /already.*registered|already.*exists/i.test(createError?.message ?? "");
    throw new Error(
      alreadyExists
        ? "An account with that email already exists — use a different email, or contact support to link it manually."
        : createError?.message ?? "Could not create this client's account."
    );
  }

  const { error: updateError } = await supabase
    .from("clients")
    .update({ user_id: created.user.id, email: trimmedEmail, invited_at: new Date().toISOString() })
    .eq("id", clientId);
  if (updateError) throw new Error(updateError.message);

  revalidatePath("/coach/clients");
  return password;
}

export async function resetClientPassword(clientId: string): Promise<string> {
  const { supabase, user } = await requireCoach();

  const { data: client, error: clientError } = await supabase
    .from("clients")
    .select("id, user_id")
    .eq("id", clientId)
    .eq("coach_id", user.id)
    .single();
  if (clientError || !client) throw new Error("Client not found.");
  if (!client.user_id) throw new Error("This client doesn't have an account yet.");

  const admin = createAdminClient();
  const password = generatePassword();

  const { error } = await admin.auth.admin.updateUserById(client.user_id, { password });
  if (error) throw new Error(error.message);

  revalidatePath("/coach/clients");
  return password;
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
