"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { SubscriptionStatus } from "@/lib/types";
import { summarizeCoachUsage, todayKey, windowStartKey, type UsageScheduleRow } from "@/lib/usage";

export type CoachRow = {
  id: string;
  fullName: string;
  email: string;
  createdAt: string;
  active: boolean;
  subscriptionStatus: SubscriptionStatus;
  stripeCustomerId: string | null;
  clientCount: number;
  usageDone: number;
  usageMissed: number;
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

  return { supabase, user };
}

export async function listCoaches(): Promise<CoachRow[]> {
  await requireAdmin();
  const admin = createAdminClient();

  const { data: profiles, error: profileError } = await admin
    .from("users_profile")
    .select("id, full_name, created_at, subscription_status, stripe_customer_id")
    .eq("role", "coach")
    .order("created_at", { ascending: false });
  if (profileError) throw new Error(profileError.message);
  if (!profiles?.length) return [];

  // The Admin API is the only place a user's email/ban status lives —
  // users_profile only stores full_name/role, not auth.users columns.
  const { data: usersPage, error: listError } = await admin.auth.admin.listUsers({
    page: 1,
    perPage: 200,
  });
  if (listError) throw new Error(listError.message);
  const byId = new Map(usersPage.users.map((u) => [u.id, u]));

  // One batched query each rather than per-coach, grouped client-side —
  // simple first pass, no per-type (strength/breath) split yet.
  const { data: clientRows, error: clientsError } = await admin.from("clients").select("coach_id");
  if (clientsError) throw new Error(clientsError.message);
  const clientCountByCoach = new Map<string, number>();
  for (const row of clientRows ?? []) {
    clientCountByCoach.set(row.coach_id, (clientCountByCoach.get(row.coach_id) ?? 0) + 1);
  }

  const { data: scheduleRows, error: scheduleError } = await admin
    .from("schedule")
    .select("coach_id, session_type, date, done")
    .gte("date", windowStartKey())
    .lte("date", todayKey());
  if (scheduleError) throw new Error(scheduleError.message);
  const scheduleByCoach = new Map<string, UsageScheduleRow[]>();
  for (const row of (scheduleRows ?? []) as (UsageScheduleRow & { coach_id: string })[]) {
    const list = scheduleByCoach.get(row.coach_id) ?? [];
    list.push(row);
    scheduleByCoach.set(row.coach_id, list);
  }

  return profiles.map((p) => {
    const authUser = byId.get(p.id);
    const bannedUntil = authUser?.banned_until ? new Date(authUser.banned_until) : null;
    const usage = summarizeCoachUsage(scheduleByCoach.get(p.id) ?? []);
    return {
      id: p.id,
      fullName: p.full_name,
      email: authUser?.email ?? "(unknown)",
      createdAt: p.created_at,
      active: !bannedUntil || bannedUntil <= new Date(),
      subscriptionStatus: p.subscription_status as SubscriptionStatus,
      stripeCustomerId: p.stripe_customer_id,
      clientCount: clientCountByCoach.get(p.id) ?? 0,
      usageDone: usage.done,
      usageMissed: usage.missed,
    };
  });
}

export async function createCoach(fullName: string, email: string) {
  const { supabase } = await requireAdmin();
  const trimmedName = fullName.trim();
  const trimmedEmail = email.trim().toLowerCase();
  if (!trimmedName) throw new Error("Enter the coach's name.");
  if (!trimmedEmail) throw new Error("Enter the coach's email.");

  const admin = createAdminClient();

  const { data: created, error: createError } = await admin.auth.admin.createUser({
    email: trimmedEmail,
    email_confirm: true,
    user_metadata: { full_name: trimmedName, role: "coach" },
  });
  if (createError || !created.user) {
    const alreadyExists = /already.*registered|already.*exists/i.test(createError?.message ?? "");
    throw new Error(
      alreadyExists
        ? "An account with that email already exists."
        : createError?.message ?? "Could not create this coach's account."
    );
  }

  // Send the new coach their first sign-in code right away, via the same
  // passwordless OTP flow clients use — they can request a new one any time
  // at /client-login.
  const { error: otpError } = await supabase.auth.signInWithOtp({
    email: trimmedEmail,
    options: { shouldCreateUser: false },
  });
  if (otpError) {
    throw new Error(
      `Account created, but the first sign-in code couldn't be sent: ${otpError.message}. ` +
        `They can request one themselves at /client-login.`
    );
  }

  revalidatePath("/admin");
}

export async function setCoachActive(coachId: string, active: boolean) {
  await requireAdmin();
  const admin = createAdminClient();
  // ban_duration is Supabase's own way to block sign-in at the auth layer —
  // "none" clears a ban; a far-future duration stands in for "indefinite".
  const { error } = await admin.auth.admin.updateUserById(coachId, {
    ban_duration: active ? "none" : "876000h",
  });
  if (error) throw new Error(error.message);
  revalidatePath("/admin");
}
