"use server";

import { createClient } from "@/lib/supabase/server";
import { BREATH_BITE_IDS } from "@/lib/data/breathBites";

// No admin/service-role client anywhere here — this relies entirely on the
// signed-in client's own session and the RLS policy + trigger added in
// migration 011 (a client may only ever touch done/done_at/comfort on a
// schedule row linked to their own clients row; everything else, including
// which rows are visible at all, is enforced by Postgres, not this code).
export async function completeSession(scheduleEntryId: string, comfort: number | null) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated.");

  if (comfort !== null && (comfort < 1 || comfort > 5)) {
    throw new Error("Comfort rating must be between 1 and 5.");
  }

  const { data, error } = await supabase
    .from("schedule")
    .update({ done: true, done_at: new Date().toISOString(), comfort })
    .eq("id", scheduleEntryId)
    .select("id");
  if (error) throw new Error(error.message);
  if (!data?.length) throw new Error("Could not find that session, or it isn't yours.");
}

// Same pattern as completeSession above — no service-role client, relies
// entirely on the RLS policies in migration 013. The client's own coach_id
// comes from their own clients row (not from the caller), so there's no way
// to log a completion under someone else's coach.
export async function logBreathBite(drillId: string, durationSeconds: number) {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) throw new Error("Not authenticated.");

  if (!BREATH_BITE_IDS.includes(drillId)) throw new Error("Unknown drill.");
  if (!Number.isFinite(durationSeconds) || durationSeconds < 0 || durationSeconds > 3600) {
    throw new Error("Invalid duration.");
  }

  const { data: client } = await supabase
    .from("clients")
    .select("id, coach_id")
    .eq("user_id", user.id)
    .maybeSingle();
  if (!client) throw new Error("No client profile linked to this account.");

  const { error } = await supabase.from("breath_bite_completions").insert({
    client_id: client.id,
    coach_id: client.coach_id,
    drill_id: drillId,
    duration_seconds: Math.round(durationSeconds),
  });
  if (error) throw new Error(error.message);
}
