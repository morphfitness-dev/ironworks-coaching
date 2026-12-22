"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { createCoach, resetCoachPassword, setCoachActive, type CoachRow } from "@/app/admin/actions";
import PasswordDisplay from "@/components/PasswordDisplay";
import type { SubscriptionStatus } from "@/lib/types";

function fmtDate(iso: string) {
  return new Date(iso).toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" });
}

function BillingBadge({ status }: { status: SubscriptionStatus }) {
  if (status === "active" || status === "trialing") {
    return (
      <span className="w-fit rounded-full border border-emerald-400/40 px-2 py-0.5 font-body text-xs text-emerald-300">
        Billing: {status === "trialing" ? "Trialing" : "Active"}
      </span>
    );
  }
  if (!status) {
    return (
      <span className="w-fit rounded-full border border-off-white/20 px-2 py-0.5 font-body text-xs text-off-white/50">
        Billing: Not subscribed
      </span>
    );
  }
  return (
    <span className="w-fit rounded-full border border-iron-orange/40 px-2 py-0.5 font-body text-xs text-iron-orange">
      Billing: {status.replace(/_/g, " ")}
    </span>
  );
}

export default function AdminCoachesPanel({ coaches }: { coaches: CoachRow[] }) {
  const [showAdd, setShowAdd] = useState(false);

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl">Coaches</h1>
        <button
          onClick={() => setShowAdd(true)}
          className="rounded bg-iron-orange px-4 py-2 font-heading text-sm uppercase tracking-wide text-off-white transition hover:opacity-90"
        >
          + Add coach
        </button>
      </div>

      {!coaches.length ? (
        <p className="font-body text-sm text-off-white/50">
          No coach accounts yet. Use &ldquo;+ Add coach&rdquo; to create the first one.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {coaches.map((c) => (
            <CoachCard key={c.id} coach={c} />
          ))}
        </div>
      )}

      {showAdd && <AddCoachModal onClose={() => setShowAdd(false)} />}
    </div>
  );
}

function CoachCard({ coach }: { coach: CoachRow }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [showReset, setShowReset] = useState(false);

  function handleToggleActive() {
    setError(null);
    startTransition(async () => {
      try {
        await setCoachActive(coach.id, !coach.active);
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not update this account.");
      }
    });
  }

  return (
    <div className="flex flex-col gap-2 rounded-lg border border-off-white/10 bg-black/20 p-5">
      <h3 className="font-heading text-base">{coach.fullName}</h3>
      <p className="font-body text-sm text-off-white/60">{coach.email}</p>
      <div className="font-mono text-xs text-off-white/40">Joined {fmtDate(coach.createdAt)}</div>
      <div className="font-body text-xs text-off-white/50">
        {coach.clientCount} client{coach.clientCount === 1 ? "" : "s"} · last 30 days:{" "}
        {coach.usageDone} done, {coach.usageMissed} missed
      </div>

      <div className="flex flex-wrap gap-2">
        {coach.active ? (
          <span className="w-fit rounded-full border border-emerald-400/40 px-2 py-0.5 font-body text-xs text-emerald-300">
            Active
          </span>
        ) : (
          <span className="w-fit rounded-full border border-off-white/20 px-2 py-0.5 font-body text-xs text-off-white/50">
            Deactivated
          </span>
        )}
        <BillingBadge status={coach.subscriptionStatus} />
      </div>

      {coach.stripeCustomerId && (
        <a
          href={`https://dashboard.stripe.com/customers/${coach.stripeCustomerId}`}
          target="_blank"
          rel="noreferrer"
          className="w-fit font-body text-xs text-off-white/40 hover:text-off-white/70 hover:underline"
        >
          View in Stripe →
        </a>
      )}

      {error && <p className="font-body text-xs text-iron-orange">{error}</p>}

      <div className="mt-2 flex items-center justify-between">
        <button
          onClick={() => setShowReset(true)}
          className="font-body text-xs text-off-white/40 hover:text-iron-orange"
        >
          Reset password
        </button>
        <button
          onClick={handleToggleActive}
          disabled={isPending}
          className={`rounded border px-3 py-1.5 font-body text-sm transition disabled:opacity-40 ${
            coach.active
              ? "border-iron-orange/40 text-iron-orange hover:bg-iron-orange/10"
              : "border-off-white/20 text-off-white/80 hover:border-iron-orange hover:text-iron-orange"
          }`}
        >
          {isPending ? "Saving..." : coach.active ? "Deactivate" : "Reactivate"}
        </button>
      </div>

      {showReset && <ResetCoachPasswordModal coach={coach} onClose={() => setShowReset(false)} />}
    </div>
  );
}

function ResetCoachPasswordModal({ coach, onClose }: { coach: CoachRow; onClose: () => void }) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [password, setPassword] = useState<string | null>(null);

  function handleReset() {
    setError(null);
    startTransition(async () => {
      try {
        const generated = await resetCoachPassword(coach.id);
        setPassword(generated);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not reset this coach's password.");
      }
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={onClose}>
      <div
        className="w-full max-w-sm rounded-xl border border-off-white/10 bg-graphite p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="font-heading text-lg">Reset password for {coach.fullName}</h2>
        {password ? (
          <>
            <p className="mt-3 font-body text-sm text-off-white/70">
              New password generated — their old one no longer works. Copy this and send it to
              them yourself; it won&rsquo;t be shown again.
            </p>
            <PasswordDisplay password={password} />
            <div className="mt-4 flex justify-end">
              <button
                onClick={onClose}
                className="rounded bg-iron-orange px-3 py-1.5 font-heading text-sm uppercase tracking-wide text-off-white"
              >
                Done
              </button>
            </div>
          </>
        ) : (
          <>
            <p className="mt-2 font-body text-sm text-off-white/60">
              Generates a new password for this coach&rsquo;s login. Their current password stops
              working immediately.
            </p>
            {error && <p className="mt-2 font-body text-xs text-iron-orange">{error}</p>}
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded border border-off-white/20 px-3 py-1.5 font-body text-sm text-off-white/80"
              >
                Cancel
              </button>
              <button
                onClick={handleReset}
                disabled={isPending}
                className="rounded bg-iron-orange px-3 py-1.5 font-heading text-sm uppercase tracking-wide text-off-white disabled:opacity-50"
              >
                {isPending ? "Resetting..." : "Reset password"}
              </button>
            </div>
          </>
        )}
      </div>
    </div>
  );
}

function AddCoachModal({ onClose }: { onClose: () => void }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [fullName, setFullName] = useState("");
  const [email, setEmail] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [password, setPassword] = useState<string | null>(null);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      try {
        const generated = await createCoach(fullName, email);
        setPassword(generated);
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not create this coach's account.");
      }
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={onClose}>
      <div
        className="w-full max-w-sm rounded-xl border border-off-white/10 bg-graphite p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="font-heading text-lg">Add a coach</h2>
        {password ? (
          <>
            <p className="mt-3 font-body text-sm text-off-white/70">
              Account created for {email}. Copy this password and send it to them yourself (text,
              email, in person) — it won&rsquo;t be shown again. They sign in at{" "}
              <span className="font-mono text-off-white">/login</span> with this email and
              password.
            </p>
            <PasswordDisplay password={password} />
            <div className="mt-4 flex justify-end">
              <button
                onClick={onClose}
                className="rounded bg-iron-orange px-3 py-1.5 font-heading text-sm uppercase tracking-wide text-off-white"
              >
                Done
              </button>
            </div>
          </>
        ) : (
          <form onSubmit={handleSubmit}>
            <p className="mt-2 font-body text-sm text-off-white/60">
              Creates their account with a generated password, shown once here for you to pass
              along. No email is sent — you relay it yourself.
            </p>
            <label htmlFor="coachName" className="mt-4 block font-body text-xs text-off-white/60">
              Coach&rsquo;s name
            </label>
            <input
              id="coachName"
              type="text"
              required
              maxLength={60}
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="mt-1 w-full rounded border border-off-white/20 bg-graphite px-3 py-2 font-body text-off-white outline-none focus:border-iron-orange"
            />
            <label htmlFor="coachEmail" className="mt-4 block font-body text-xs text-off-white/60">
              Coach&rsquo;s email
            </label>
            <input
              id="coachEmail"
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="mt-1 w-full rounded border border-off-white/20 bg-graphite px-3 py-2 font-body text-off-white outline-none focus:border-iron-orange"
            />
            {error && <p className="mt-2 font-body text-xs text-iron-orange">{error}</p>}
            <div className="mt-4 flex justify-end gap-2">
              <button
                type="button"
                onClick={onClose}
                className="rounded border border-off-white/20 px-3 py-1.5 font-body text-sm text-off-white/80"
              >
                Cancel
              </button>
              <button
                type="submit"
                disabled={isPending}
                className="rounded bg-iron-orange px-3 py-1.5 font-heading text-sm uppercase tracking-wide text-off-white disabled:opacity-50"
              >
                {isPending ? "Creating..." : "Create login"}
              </button>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}
