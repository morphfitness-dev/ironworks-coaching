import "server-only";
import { createClient as createSupabaseClient } from "@supabase/supabase-js";
import { getServiceRoleKey, getSupabaseEnv } from "@/lib/supabase/env";

/**
 * A Supabase client authenticated with the service role key — bypasses RLS
 * entirely and can call the Admin API (e.g. creating auth users for client
 * invites). The `server-only` import makes any accidental client-component
 * import of this file a build error, not just a convention to remember:
 * this key must never reach the browser.
 */
export function createAdminClient() {
  const { url } = getSupabaseEnv();
  const serviceRoleKey = getServiceRoleKey();
  return createSupabaseClient(url, serviceRoleKey, {
    auth: { autoRefreshToken: false, persistSession: false },
  });
}
