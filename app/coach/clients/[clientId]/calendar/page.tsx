import { requireRole } from "@/lib/auth";
import CoachCalendar from "@/components/coach/CoachCalendar";
import type { ScheduleEntry } from "@/lib/types";

export default async function CalendarPage({
  params,
}: {
  params: Promise<{ clientId: string }>;
}) {
  const { clientId } = await params;
  const { supabase, user } = await requireRole("coach");

  const { data: client } = await supabase
    .from("clients")
    .select("name")
    .eq("id", clientId)
    .eq("coach_id", user.id)
    .single();

  const { data: sessions } = await supabase
    .from("sessions")
    .select("id, name")
    .eq("client_id", clientId)
    .eq("coach_id", user.id)
    .order("created_at", { ascending: false });

  const { data: breathSessions } = await supabase
    .from("breath_sessions")
    .select("id, name")
    .eq("client_id", clientId)
    .eq("coach_id", user.id)
    .order("created_at", { ascending: false });

  const { data: entries } = await supabase
    .from("schedule")
    .select("*")
    .eq("client_id", clientId)
    .eq("coach_id", user.id)
    .order("date", { ascending: true });

  return (
    <CoachCalendar
      clientId={clientId}
      clientName={client?.name ?? ""}
      sessions={sessions ?? []}
      breathSessions={breathSessions ?? []}
      entries={(entries ?? []) as ScheduleEntry[]}
    />
  );
}
