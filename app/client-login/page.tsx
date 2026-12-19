import Link from "next/link";
import ClientCodeLoginForm from "@/components/ClientCodeLoginForm";
import BrandMark from "@/components/BrandMark";

export default function ClientLoginPage() {
  return (
    <main className="flex min-h-screen flex-col items-center justify-center gap-8 px-4">
      <BrandMark />
      <div className="flex w-full flex-col items-center gap-6">
        <h1 className="text-2xl">Sign In With a Code</h1>
        <ClientCodeLoginForm />
        <Link
          href="/login"
          className="font-body text-sm text-off-white/50 hover:text-off-white"
        >
          Original coach account? Sign in with your password →
        </Link>
      </div>
    </main>
  );
}
