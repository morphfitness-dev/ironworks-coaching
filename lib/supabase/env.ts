/**
 * Reads and validates the two public Supabase env vars. HTTP headers can only
 * carry ISO-8859-1 bytes — if either value picked up a stray character
 * (a curly quote, an em dash, a zero-width space) from being retyped or
 * copy-pasted through something that "smart-formats" text, the browser's
 * fetch() throws an opaque "non ISO-8859-1 code point" error the moment
 * supabase-js builds its request headers. This throws a specific, actionable
 * error instead, naming the exact bad character and where it is.
 */
export function assertHeaderSafe(name: string, value: string): string {
  const trimmed = value.trim();
  for (let i = 0; i < trimmed.length; i++) {
    const code = trimmed.charCodeAt(i);
    if (code > 0xff) {
      const char = trimmed[i];
      throw new Error(
        `${name} contains an invalid character for an HTTP header: ` +
          `"${char}" (U+${code.toString(16).toUpperCase().padStart(4, "0")}) at position ${i}. ` +
          `This usually means the value was retyped or pasted through something that ` +
          `substituted a smart quote/dash for a plain one. Copy it directly from the ` +
          `Supabase dashboard (Project Settings → API) and re-paste it into your env vars.`
      );
    }
  }
  return trimmed;
}

export function getSupabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url) throw new Error("NEXT_PUBLIC_SUPABASE_URL is not set.");
  if (!anonKey) throw new Error("NEXT_PUBLIC_SUPABASE_ANON_KEY is not set.");

  return {
    url: assertHeaderSafe("NEXT_PUBLIC_SUPABASE_URL", url),
    anonKey: assertHeaderSafe("NEXT_PUBLIC_SUPABASE_ANON_KEY", anonKey),
  };
}

export function getServiceRoleKey(): string {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) {
    throw new Error(
      "SUPABASE_SERVICE_ROLE_KEY is not set. Add it in your deployment's environment " +
        "variables (Supabase → Project Settings → API → service_role secret) — inviting " +
        "a client needs it to create their account. This key is server-only; it is never " +
        "sent to the browser."
    );
  }
  return assertHeaderSafe("SUPABASE_SERVICE_ROLE_KEY", key);
}
