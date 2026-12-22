"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { addClient, deleteClient, inviteClient, resetClientPassword } from "@/app/coach/actions";
import PasswordDisplay from "@/components/PasswordDisplay";
import type { Client } from "@/lib/types";

type ClientWithCount = Client & { sessionCount: number };

export default function ClientsGrid({ clients }: { clients: ClientWithCount[] }) {
  const [showAdd, setShowAdd] = useState(false);

  return (
    <div>
      <div className="mb-6 flex items-center justify-between">
        <h1 className="text-2xl">Clients</h1>
        <button
          onClick={() => setShowAdd(true)}
          className="rounded bg-iron-orange px-4 py-2 font-heading text-sm uppercase tracking-wide text-off-white transition hover:opacity-90"
        >
          + Add client
        </button>
      </div>

      {!clients.length ? (
        <p className="font-body text-sm text-off-white/50">
          No clients yet. Use &ldquo;+ Add client&rdquo; to build your roster.
        </p>
      ) : (
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {clients.map((c) => (
            <ClientCard key={c.id} client={c} />
          ))}
        </div>
      )}

      {showAdd && <AddClientModal onClose={() => setShowAdd(false)} />}
    </div>
  );
}

function ClientCard({ client }: { client: ClientWithCount }) {
  const [isPending, startTransition] = useTransition();
  const [confirming, setConfirming] = useState(false);
  const [showInvite, setShowInvite] = useState(false);
  const [showReset, setShowReset] = useState(false);

  function handleDelete() {
    startTransition(async () => {
      await deleteClient(client.id);
    });
  }

  return (
    <div className="flex flex-col gap-2 rounded-lg border border-off-white/10 bg-black/20 p-5">
      <h3 className="font-heading text-base">{client.name}</h3>
      <p className="min-h-[1.5rem] font-body text-sm text-off-white/60">
        {client.note || <span className="text-off-white/30">No notes.</span>}
      </p>
      <div className="font-mono text-xs text-off-white/40">
        {client.sessionCount} session{client.sessionCount === 1 ? "" : "s"} built
      </div>

      {client.user_id ? (
        <div className="flex flex-wrap items-center gap-2">
          <span className="w-fit rounded-full border border-emerald-400/40 px-2 py-0.5 font-body text-xs text-emerald-300">
            Account linked
          </span>
          <button
            onClick={() => setShowReset(true)}
            className="font-body text-xs text-off-white/40 hover:text-iron-orange"
          >
            Reset password
          </button>
        </div>
      ) : (
        <button
          onClick={() => setShowInvite(true)}
          className="w-fit rounded-full border border-iron-orange/40 px-2 py-0.5 font-body text-xs text-iron-orange hover:bg-iron-orange/10"
        >
          + Create login
        </button>
      )}

      <div className="mt-2 flex items-center justify-between gap-2">
        <Link
          href={`/coach/clients/${client.id}`}
          className="rounded border border-off-white/20 px-3 py-1.5 font-body text-sm text-off-white/80 transition hover:border-iron-orange hover:text-iron-orange"
        >
          Open
        </Link>
        {confirming ? (
          <div className="flex items-center gap-2">
            <button
              onClick={handleDelete}
              disabled={isPending}
              className="font-body text-sm text-iron-orange disabled:opacity-40"
            >
              Confirm delete
            </button>
            <button
              onClick={() => setConfirming(false)}
              className="font-body text-sm text-off-white/50"
            >
              Cancel
            </button>
          </div>
        ) : (
          <button
            onClick={() => setConfirming(true)}
            className="font-body text-sm text-off-white/40 hover:text-iron-orange"
          >
            Delete
          </button>
        )}
      </div>

      {showInvite && <InviteModal client={client} onClose={() => setShowInvite(false)} />}
      {showReset && <ResetPasswordModal client={client} onClose={() => setShowReset(false)} />}
    </div>
  );
}

function InviteModal({ client, onClose }: { client: Client; onClose: () => void }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [email, setEmail] = useState(client.email ?? "");
  const [error, setError] = useState<string | null>(null);
  const [password, setPassword] = useState<string | null>(null);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      try {
        const generated = await inviteClient(client.id, email);
        setPassword(generated);
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not create this client's login.");
      }
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={onClose}>
      <div
        className="w-full max-w-sm rounded-xl border border-off-white/10 bg-graphite p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="font-heading text-lg">Create a login for {client.name}</h2>
        {password ? (
          <>
            <p className="mt-3 font-body text-sm text-off-white/70">
              Account created for {email}. Copy this password and send it to{" "}
              {client.name} yourself (text, email, in person) — it won&rsquo;t be shown again.
              They sign in at <span className="font-mono text-off-white">/login</span> with
              this email and password.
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
            <label htmlFor="inviteEmail" className="mt-4 block font-body text-xs text-off-white/60">
              Client&rsquo;s email
            </label>
            <input
              id="inviteEmail"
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

function ResetPasswordModal({ client, onClose }: { client: Client; onClose: () => void }) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [password, setPassword] = useState<string | null>(null);

  function handleReset() {
    setError(null);
    startTransition(async () => {
      try {
        const generated = await resetClientPassword(client.id);
        setPassword(generated);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not reset this client's password.");
      }
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={onClose}>
      <div
        className="w-full max-w-sm rounded-xl border border-off-white/10 bg-graphite p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="font-heading text-lg">Reset password for {client.name}</h2>
        {password ? (
          <>
            <p className="mt-3 font-body text-sm text-off-white/70">
              New password generated — their old one no longer works. Copy this and send it to{" "}
              {client.name} yourself; it won&rsquo;t be shown again.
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
              Generates a new password for this client&rsquo;s existing login. Their current
              password stops working immediately.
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

function AddClientModal({ onClose }: { onClose: () => void }) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    const formData = new FormData(e.currentTarget);
    setError(null);
    startTransition(async () => {
      try {
        await addClient(formData);
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not add client.");
      }
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={onClose}>
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full max-w-sm rounded-xl border border-off-white/10 bg-graphite p-5"
      >
        <h2 className="font-heading text-lg">Add client</h2>
        <label htmlFor="name" className="mt-4 block font-body text-xs text-off-white/60">
          Name
        </label>
        <input
          id="name"
          name="name"
          type="text"
          required
          maxLength={40}
          autoComplete="off"
          className="mt-1 w-full rounded border border-off-white/20 bg-graphite px-3 py-2 font-body text-off-white outline-none focus:border-iron-orange"
        />
        <label htmlFor="note" className="mt-4 block font-body text-xs text-off-white/60">
          Notes (injuries, goals, restrictions)
        </label>
        <textarea
          id="note"
          name="note"
          rows={3}
          maxLength={400}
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
            {isPending ? "Saving..." : "Save"}
          </button>
        </div>
      </form>
    </div>
  );
}
