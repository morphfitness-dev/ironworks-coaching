import { requireRole } from "@/lib/auth";
import BreathSessionBuilder from "@/components/coach/BreathSessionBuilder";
import { toBreathDrill, type CustomBreathDrillRow } from "@/lib/data/breathDrills";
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

  // Any signed-in user can read breath_drills_custom (same policy shape as
  // breath_drill_videos) — admin-added drills show up in the picker here
  // the same way the 43 built-in ones do.
  const { data: customRows } = await supabase.from("breath_drills_custom").select("*");

  return (
    <BreathSessionBuilder
      clientId={clientId}
      sessions={(sessions ?? []) as BreathSession[]}
      initialSessionId={initialSessionId ?? null}
      customDrills={(customRows ?? []).map((row) => toBreathDrill(row as CustomBreathDrillRow))}
    />
  );
}
