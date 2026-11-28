import assert from "node:assert/strict";
import { test } from "node:test";

import { checkRateLimit, resetRateLimitForTests } from "@/lib/api/rate-limit.ts";

test("rate limiter enforces the configured window", () => {
  process.env.MCDA_API_RATE_LIMIT = "2";
  resetRateLimitForTests();

  const now = 1_000_000;
  assert.equal(checkRateLimit("ip-a", now).allowed, true);
  assert.equal(checkRateLimit("ip-a", now + 1).allowed, true);

  const blocked = checkRateLimit("ip-a", now + 2);
  assert.equal(blocked.allowed, false);
  assert.equal(blocked.remaining, 0);

  // A different key is independent.
  assert.equal(checkRateLimit("ip-b", now + 2).allowed, true);

  // Once the window elapses the counter resets.
  assert.equal(checkRateLimit("ip-a", now + 60_001).allowed, true);
  resetRateLimitForTests();
});
