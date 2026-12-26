import { v } from "convex/values";

import { HOUR_MS } from "../shared/time";
import { components, internal } from "./_generated/api";
import { internalMutation } from "./_generated/server";

const KEPT_MS = 24 * HOUR_MS;
const BATCH = 500;

/**
 * Forgets the counts of logins after a day. Anyone can invent names and so
 * make rows, and the rate limits hold the address each login came from.
 *
 * A count that starts again helps nobody guess: a few tries a day are won.
 */
export const forgetAttempts = internalMutation({
  args: {},
  handler: async (ctx) => {
    const now = Date.now();
    const old = await ctx.db
      .query("loginGuards")
      .withIndex("by_creation_time", (q) =>
        q.lt("_creationTime", now - KEPT_MS)
      )
      .take(BATCH);
    for (const { _id, lockedUntil } of old) {
      if (lockedUntil <= now) {
        await ctx.db.delete("loginGuards", _id);
      }
    }
    if (old.length === BATCH) {
      // By then every lock met here is over.
      await ctx.scheduler.runAfter(60_000, internal.cleanup.forgetAttempts, {});
    }
    await ctx.runMutation(components.rateLimiter.lib.clearAll, {
      before: now - KEPT_MS,
    });
    return null;
  },
  returns: v.null(),
});
