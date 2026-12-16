import { newCode } from "../../shared/ids";
import type { MutationCtx } from "../_generated/server";

/** A code no other event has. 36⁷ are possible, so a second draw is rare. */
export async function newEventCode(ctx: MutationCtx): Promise<string> {
  for (;;) {
    const code = newCode();
    const taken = await ctx.db
      .query("events")
      .withIndex("by_code", (q) => q.eq("code", code))
      .first();
    if (!taken) {
      return code;
    }
  }
}

export async function newLinkCode(ctx: MutationCtx): Promise<string> {
  for (;;) {
    const code = newCode();
    const taken = await ctx.db
      .query("players")
      .withIndex("by_link_code", (q) => q.eq("linkCode", code))
      .first();
    if (!taken) {
      return code;
    }
  }
}
