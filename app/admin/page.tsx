import { listCoaches } from "@/app/admin/actions";
import AdminCoachesPanel from "@/components/admin/AdminCoachesPanel";

export default async function AdminPage() {
  const coaches = await listCoaches();
  return <AdminCoachesPanel coaches={coaches} />;
}
