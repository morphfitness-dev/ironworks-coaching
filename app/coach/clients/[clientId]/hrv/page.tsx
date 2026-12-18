import { requireRole } from "@/lib/auth";
import HrvMonitor from "@/components/HrvMonitor";
import type { HrvReading } from "@/lib/types";

export default async function ClientHrvPage({
  params,
}: {
  params: Promise<{ clientId: string }>;
}) {
  const { clientId } = await params;
  const { supabase, user } = await requireRole("coach");

  const { data: readings } = await supabase
    .from("hrv_readings")
    .select("*")
    .eq("client_id", clientId)
    .eq("coach_id", user.id)
    .order("recorded_at", { ascending: false });

  return (
    <HrvMonitor
      clientId={clientId}
      coachId={user.id}
      capturedBy="coach"
      initialReadings={(readings ?? []) as HrvReading[]}
    />
  );
}
