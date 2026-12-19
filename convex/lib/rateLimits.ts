import { MINUTE, RateLimiter } from "@convex-dev/rate-limiter";

import { MAX_MISSIONS } from "../../shared/limits";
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
  /**
   * Pictures that come with cards of the library, counted one by one, ten a
   * call. A whole event of them in a row, which `image` would refuse after
   * five.
   */
  pictures: {
    capacity: MAX_MISSIONS,
    kind: "token bucket",
    period: MINUTE,
    rate: 30,
  },
  save: { capacity: 10, kind: "token bucket", period: MINUTE, rate: 20 },
});

/** Refuses with `too-fast` once `key` did this too often, `count` at a time. */
export async function limitRate(
  ctx: MutationCtx,
  name: "adminWrite" | "guess" | "image" | "pictures" | "save",
  key: string,
  count = 1
): Promise<void> {
  const { ok, retryAfter } = await rateLimiter.limit(ctx, name, { count, key });
  if (!ok) {
    fail("too-fast", { retryAfterMs: retryAfter });
  }
}
