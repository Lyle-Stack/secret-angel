import { v } from "convex/values";

import { internalMutation } from "../_generated/server";

/**
 * Covers a guess's reason, or an adventure log, or shows it again. From the
 * CLI or the Dashboard; the ids are in the tables there.
 */
export const setHidden = internalMutation({
  args: {
    isHidden: v.boolean(),
    target: v.union(
      v.object({ guessId: v.id("guesses") }),
      v.object({ logId: v.id("adventureLogs") })
    ),
  },
  handler: async (ctx, { isHidden, target }) => {
    await ("guessId" in target
      ? ctx.db.patch("guesses", target.guessId, { isHidden })
      : ctx.db.patch("adventureLogs", target.logId, { isHidden }));
    return null;
  },
  returns: v.null(),
});
