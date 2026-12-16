import { MINUTE, RateLimiter } from "@convex-dev/rate-limiter";

import { components } from "../_generated/api";
import type { MutationCtx } from "../_generated/server";
import { fail } from "./fail";

/** The numbers are explained in docs/SECURITY.md. */
export const rateLimiter = new RateLimiter(components.rateLimiter, {
  adminWrite: { capacity: 60, kind: "token bucket", period: MINUTE, rate: 120 },
  guess: { capacity: 10, kind: "token bucket", period: MINUTE, rate: 20 },
  image: { capacity: 5, kind: "token bucket", period: MINUTE, rate: 10 },
  /**
   * Per source address. 30 people may share one Wi-Fi, hence the burst. Where
   * the address is unknown everyone shares one bucket.
   */
  login: { capacity: 60, kind: "token bucket", period: MINUTE, rate: 30 },
  save: { capacity: 10, kind: "token bucket", period: MINUTE, rate: 20 },
});

/** Refuses with `too-fast` once `key` did this too often. */
export async function limitRate(
  ctx: MutationCtx,
  name: "adminWrite" | "guess" | "image" | "save",
  key: string
): Promise<void> {
  const { ok, retryAfter } = await rateLimiter.limit(ctx, name, { key });
  if (!ok) {
    fail("too-fast", { retryAfterMs: retryAfter });
  }
}
