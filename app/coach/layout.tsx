import { requireRole } from "@/lib/auth";
import CoachNav from "@/components/coach/CoachNav";

export default async function CoachLayout({ children }: { children: React.ReactNode }) {
  await requireRole("coach");

  return (
    <main className="mx-auto max-w-6xl px-4 py-10">
      <CoachNav />
      {children}
    </main>
  );
}
