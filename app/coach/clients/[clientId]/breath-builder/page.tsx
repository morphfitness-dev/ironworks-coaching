import { requireRole } from "@/lib/auth";
import BreathSessionBuilder from "@/components/coach/BreathSessionBuilder";
import type { BreathSession } from "@/lib/types";

export default async function BreathBuilderPage({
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
    .from("breath_sessions")
    .select("*")
    .eq("client_id", clientId)
    .eq("coach_id", user.id)
    .order("created_at", { ascending: false });

  return (
    <BreathSessionBuilder
      clientId={clientId}
      sessions={(sessions ?? []) as BreathSession[]}
      initialSessionId={initialSessionId ?? null}
    />
  );
}
