"use client";

import { useState } from "react";

export default function PasswordDisplay({ password }: { password: string }) {
  const [copied, setCopied] = useState(false);

  async function handleCopy() {
    try {
      await navigator.clipboard.writeText(password);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard API can be unavailable (older browser, insecure context) —
      // the password is still shown and selectable either way.
    }
  }

  return (
    <div className="mt-3 flex items-center justify-between gap-2 rounded border border-off-white/20 bg-black/30 px-3 py-2">
      <code className="select-all font-mono text-base tracking-wide text-off-white">{password}</code>
      <button
        type="button"
        onClick={handleCopy}
        className="flex-shrink-0 rounded border border-off-white/20 px-2.5 py-1 font-body text-xs text-off-white/80 hover:border-iron-orange hover:text-iron-orange"
      >
        {copied ? "Copied!" : "Copy"}
      </button>
    </div>
  );
}
