import { createServerClient } from "@supabase/ssr";
import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import { cookies } from "next/headers";

import { getSupabaseEnv } from "@/lib/env";

/**
 * Cookie-bound client for Server Components, Server Actions and Route
 * Handlers. Reads/writes the Supabase auth cookies through `@supabase/ssr`.
 *
 * `setAll` throws inside Server Components (they cannot set cookies); the
 * proxy refreshes the session, so swallowing that case is intentional.
 */
export async function createSupabaseServerClient() {
  const { url, key } = getSupabaseEnv();
  const cookieStore = await cookies();

  return createServerClient(url, key, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          cookiesToSet.forEach(({ name, value, options }) => {
            cookieStore.set(name, value, options);
          });
        } catch {
          // Called from a Server Component — the proxy handles the refresh.
        }
      },
    },
  });
}

/** Anonymous client for public reads (no cookies, no session). Used by the
 *  public API so responses are identical for every caller and cacheable. */
export function createSupabaseAnonClient(): SupabaseClient {
  const { url, key } = getSupabaseEnv();
  return createClient(url, key, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
      detectSessionInUrl: false,
    },
  });
}
