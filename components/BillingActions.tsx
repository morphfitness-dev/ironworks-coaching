"use client";

import { useState, useTransition } from "react";
import { openBillingPortal, startCheckout } from "@/app/billing/actions";

export default function BillingActions({ hasAccess }: { hasAccess: boolean }) {
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  function handleSubscribe() {
    setError(null);
    startTransition(async () => {
      try {
        await startCheckout();
      } catch (e) {
        setError(e instanceof Error ? e.message : "Could not start checkout.");
      }
    });
  }

  function handleManage() {
    setError(null);
    startTransition(async () => {
      try {
        await openBillingPortal();
      } catch (e) {
        setError(e instanceof Error ? e.message : "Could not open billing portal.");
      }
    });
  }

  return (
    <div className="flex flex-col items-center gap-2">
      <button
        onClick={hasAccess ? handleManage : handleSubscribe}
        disabled={isPending}
        className="rounded bg-iron-orange px-5 py-2.5 font-heading text-sm uppercase tracking-wide text-off-white transition hover:opacity-90 disabled:opacity-50"
      >
        {isPending ? "Loading..." : hasAccess ? "Manage billing" : "Subscribe"}
      </button>
      {error && <p className="font-body text-xs text-iron-orange">{error}</p>}
    </div>
  );
}
