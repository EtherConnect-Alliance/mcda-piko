import { getApiRateLimit } from "@/lib/env";

interface WindowEntry {
  count: number;
  resetAt: number;
}

const buckets = new Map<string, WindowEntry>();
const WINDOW_MS = 60_000;
const MAX_KEYS = 10_000;

export interface RateLimitResult {
  allowed: boolean;
  limit: number;
  remaining: number;
  resetAt: number;
}

function prune(now: number) {
  if (buckets.size < MAX_KEYS) return;
  for (const [key, entry] of buckets) {
    if (entry.resetAt <= now) buckets.delete(key);
  }
  if (buckets.size >= MAX_KEYS) buckets.clear();
}

/** Fixed-window limiter. Best effort: on Vercel it is per-instance, so it
 *  complements rather than replaces platform-level protection. */
export function checkRateLimit(key: string, now = Date.now()): RateLimitResult {
  const limit = getApiRateLimit();
  prune(now);

  const existing = buckets.get(key);
  if (!existing || existing.resetAt <= now) {
    const entry = { count: 1, resetAt: now + WINDOW_MS };
    buckets.set(key, entry);
    return { allowed: true, limit, remaining: limit - 1, resetAt: entry.resetAt };
  }

  existing.count += 1;
  return {
    allowed: existing.count <= limit,
    limit,
    remaining: Math.max(0, limit - existing.count),
    resetAt: existing.resetAt,
  };
}

export function resetRateLimitForTests() {
  buckets.clear();
}
