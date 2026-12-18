"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { createClient } from "@/lib/supabase/client";

type Step = "email" | "code";

export default function ClientCodeLoginForm() {
  const router = useRouter();
  const [step, setStep] = useState<Step>("email");
  const [email, setEmail] = useState("");
  const [code, setCode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [resent, setResent] = useState(false);

  async function handleSendCode(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);
    setResent(false);

    const supabase = createClient();
    const { error: otpError } = await supabase.auth.signInWithOtp({
      email,
      options: { shouldCreateUser: false },
    });

    setIsSubmitting(false);
    if (otpError) {
      setError(
        /signups? not allowed|not found|invalid/i.test(otpError.message)
          ? "No account found for that email. Ask your coach to send you an invite."
          : otpError.message
      );
      return;
    }
    setStep("code");
  }

  async function handleResend() {
    setError(null);
    setIsSubmitting(true);
    const supabase = createClient();
    const { error: otpError } = await supabase.auth.signInWithOtp({
      email,
      options: { shouldCreateUser: false },
    });
    setIsSubmitting(false);
    if (otpError) {
      setError(otpError.message);
      return;
    }
    setResent(true);
  }

  async function handleVerify(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    setIsSubmitting(true);

    const supabase = createClient();
    const { error: verifyError } = await supabase.auth.verifyOtp({
      email,
      token: code,
      type: "email",
    });

    if (verifyError) {
      setError(verifyError.message);
      setIsSubmitting(false);
      return;
    }

    router.push("/");
    router.refresh();
  }

  if (step === "email") {
    return (
      <form onSubmit={handleSendCode} className="flex w-full max-w-sm flex-col gap-4">
        <div className="flex flex-col gap-1.5">
          <label htmlFor="email" className="font-body text-sm text-off-white/70">
            Email
          </label>
          <input
            id="email"
            type="email"
            required
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            className="rounded border border-off-white/20 bg-graphite px-3 py-2 font-body text-off-white outline-none focus:border-iron-orange"
          />
        </div>
        {error && <p className="font-body text-sm text-iron-orange">{error}</p>}
        <button
          type="submit"
          disabled={isSubmitting}
          className="mt-2 rounded bg-iron-orange px-4 py-2 font-heading uppercase tracking-wide text-off-white transition hover:opacity-90 disabled:opacity-50"
        >
          {isSubmitting ? "Sending..." : "Send me a code"}
        </button>
      </form>
    );
  }

  return (
    <form onSubmit={handleVerify} className="flex w-full max-w-sm flex-col gap-4">
      <p className="font-body text-sm text-off-white/60">
        We sent a 6-digit code to <span className="text-off-white">{email}</span>.
      </p>
      <div className="flex flex-col gap-1.5">
        <label htmlFor="code" className="font-body text-sm text-off-white/70">
          Code
        </label>
        <input
          id="code"
          type="text"
          inputMode="numeric"
          autoComplete="one-time-code"
          required
          maxLength={6}
          value={code}
          onChange={(e) => setCode(e.target.value.replace(/\D/g, ""))}
          className="rounded border border-off-white/20 bg-graphite px-3 py-2 font-mono text-lg tracking-[0.3em] text-off-white outline-none focus:border-iron-orange"
        />
      </div>
      {error && <p className="font-body text-sm text-iron-orange">{error}</p>}
      {resent && !error && (
        <p className="font-body text-sm text-off-white/60">New code sent.</p>
      )}
      <button
        type="submit"
        disabled={isSubmitting}
        className="mt-2 rounded bg-iron-orange px-4 py-2 font-heading uppercase tracking-wide text-off-white transition hover:opacity-90 disabled:opacity-50"
      >
        {isSubmitting ? "Verifying..." : "Verify & Log In"}
      </button>
      <div className="flex justify-between">
        <button
          type="button"
          onClick={() => {
            setStep("email");
            setError(null);
            setCode("");
          }}
          className="font-body text-sm text-off-white/50 hover:text-off-white"
        >
          Use a different email
        </button>
        <button
          type="button"
          onClick={handleResend}
          disabled={isSubmitting}
          className="font-body text-sm text-off-white/50 hover:text-off-white"
        >
          Resend code
        </button>
      </div>
    </form>
  );
}
