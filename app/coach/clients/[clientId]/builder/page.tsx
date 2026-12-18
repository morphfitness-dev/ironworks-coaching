import { requireRole } from "@/lib/auth";
import SessionBuilder from "@/components/coach/SessionBuilder";
import type { TrainingSession } from "@/lib/types";

export default async function BuilderPage({
  params,
  searchParams,
}: {
  params: Promise<{ clientId: string }>;
  searchParams: Promise<{ session?: string }>;
}) {
  const { clientId } = await params;
  const { session: initialSessionId } = await searchParams;
  const { supabase, user } = await requireRole("coach");

  const { data: sessions } = await supabase
    .from("sessions")
    .select("*")
    .eq("client_id", clientId)
    .eq("coach_id", user.id)
    .order("created_at", { ascending: false });

  return (
    <SessionBuilder
      clientId={clientId}
      sessions={(sessions ?? []) as TrainingSession[]}
      initialSessionId={initialSessionId ?? null}
    />
  );
}
