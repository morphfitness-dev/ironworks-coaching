"use server";

import { createClient } from "@/lib/supabase/server";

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
