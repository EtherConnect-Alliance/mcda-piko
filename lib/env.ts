/** Server-side environment access. Throws lazily so `next build` never needs a
 *  live Supabase project while collecting routes. */

export function getSupabaseEnv() {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY;

  if (!url || !key) {
    throw new Error(
      "Supabase is not configured. Add NEXT_PUBLIC_SUPABASE_URL and NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY to .env.local.",
    );
  }

  return { url, key };
}

export function getSiteUrl() {
  const configuredUrl = process.env.NEXT_PUBLIC_SITE_URL?.trim();
  const url =
    configuredUrl ||
    (process.env.VERCEL_ENV === "production"
      ? "https://www.mcda.cn"
      : process.env.VERCEL_URL
        ? `https://${process.env.VERCEL_URL}`
        : "http://localhost:3000");
  return url.replace(/\/+$/, "");
}

export function getDatabaseUrl() {
  const url = process.env.DATABASE_URL;
  if (!url) {
    throw new Error(
      "DATABASE_URL is missing. It is only needed by local scripts: add the Supabase Session pooler URI to .env.local.",
    );
  }
  return url;
}

export function getApiRateLimit() {
  const raw = Number.parseInt(process.env.MCDA_API_RATE_LIMIT ?? "", 10);
  return Number.isFinite(raw) && raw > 0 ? raw : 120;
}
