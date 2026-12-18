"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { addClient, deleteClient, inviteClient } from "@/app/coach/actions";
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
        <span className="w-fit rounded-full border border-emerald-400/40 px-2 py-0.5 font-body text-xs text-emerald-300">
          Account linked
        </span>
      ) : (
        <button
          onClick={() => setShowInvite(true)}
          className="w-fit rounded-full border border-iron-orange/40 px-2 py-0.5 font-body text-xs text-iron-orange hover:bg-iron-orange/10"
        >
          + Send invite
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
    </div>
  );
}

function InviteModal({ client, onClose }: { client: Client; onClose: () => void }) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [email, setEmail] = useState(client.email ?? "");
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  function handleSubmit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      try {
        await inviteClient(client.id, email);
        setDone(true);
        router.refresh();
      } catch (err) {
        setError(err instanceof Error ? err.message : "Could not send invite.");
      }
    });
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 p-4" onClick={onClose}>
      <div
        className="w-full max-w-sm rounded-xl border border-off-white/10 bg-graphite p-5"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 className="font-heading text-lg">Invite {client.name}</h2>
        {done ? (
          <>
            <p className="mt-3 font-body text-sm text-off-white/70">
              Account created and a sign-in code has been emailed to {email}. They can sign in
              any time at <span className="font-mono text-off-white">/client-login</span>.
            </p>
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
              Creates their account and emails them a sign-in code right away. They&rsquo;ll use
              that same email from then on to sign in.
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
                {isPending ? "Sending..." : "Send invite"}
              </button>
            </div>
          </form>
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
