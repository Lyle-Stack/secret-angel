import { MINUTE, RateLimiter } from "@convex-dev/rate-limiter";

import { components } from "../_generated/api";

/** The numbers are explained in docs/SECURITY.md. */
export const rateLimiter = new RateLimiter(components.rateLimiter, {
  /**
   * Per source address. 30 people may share one Wi-Fi, hence the burst. Where
   * the address is unknown everyone shares one bucket.
   */
  login: { capacity: 60, kind: "token bucket", period: MINUTE, rate: 30 },
});
