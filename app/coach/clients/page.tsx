import { requireRole } from "@/lib/auth";
import ClientsGrid from "@/components/coach/ClientsGrid";

export default async function ClientsPage() {
  const { supabase, user } = await requireRole("coach");

  const { data: clients } = await supabase
    .from("clients")
    .select("*")
    .eq("coach_id", user.id)
    .order("created_at", { ascending: false });

  const { data: sessions } = await supabase
    .from("sessions")
    .select("client_id")
    .eq("coach_id", user.id);

  const counts = new Map<string, number>();
  (sessions ?? []).forEach((s) => counts.set(s.client_id, (counts.get(s.client_id) ?? 0) + 1));

  const withCounts = (clients ?? []).map((c) => ({
    ...c,
    sessionCount: counts.get(c.id) ?? 0,
  }));

  return <ClientsGrid clients={withCounts} />;
}
