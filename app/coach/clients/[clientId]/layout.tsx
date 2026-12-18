import { notFound } from "next/navigation";
import { requireRole } from "@/lib/auth";
import ClientSubNav from "@/components/coach/ClientSubNav";

export default async function ClientLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ clientId: string }>;
}) {
  const { clientId } = await params;
  const { supabase, user } = await requireRole("coach");

  const { data: client } = await supabase
    .from("clients")
    .select("id, name")
    .eq("id", clientId)
    .eq("coach_id", user.id)
    .single();

  if (!client) notFound();

  return (
    <div>
      <h1 className="text-2xl">{client.name}</h1>
      <ClientSubNav clientId={clientId} />
      {children}
    </div>
  );
}
