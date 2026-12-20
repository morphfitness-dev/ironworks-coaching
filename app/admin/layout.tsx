import { requireRole } from "@/lib/auth";
import LogoutButton from "@/components/LogoutButton";
import AdminNav from "@/components/admin/AdminNav";

export default async function AdminLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await requireRole("admin");

  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <div className="mb-6 flex items-center justify-between pb-4">
        <div>
          <div className="font-heading text-sm uppercase tracking-wide text-off-white/40">Admin</div>
          <div className="font-body text-sm text-off-white/60">Signed in as {profile.full_name}</div>
        </div>
        <LogoutButton />
      </div>
      <AdminNav />
      {children}
    </main>
  );
}
