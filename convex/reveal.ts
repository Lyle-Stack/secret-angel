import { v } from "convex/values";

import { projectResults } from "../shared/results";
import { projectReveal } from "../shared/reveal";
import { viewerQuery } from "./functions";
import { findReveal, positionOf, readRevealGame } from "./lib/game";
import { publicResults, publicReveal } from "./lib/publicValues";
import schema from "./schema";

/**
 * What an event has made public. Phones and the projector read the same, and
 * who is asking changes nothing in it.
 */
export const view = viewerQuery({
  args: {},
  handler: async (ctx) => {
    const { event } = ctx;
    const reveal = await findReveal(ctx, event._id);
    const game = reveal && (await readRevealGame(ctx, reveal));
    return {
      event: { name: event.name, status: event.status },
      results:
        game && event.status === "finished"
          ? projectResults(game, event.championId)
          : null,
      reveal:
        game && event.status === "reveal"
          ? projectReveal(game, positionOf(reveal), event.championId)
          : null,
    };
  },
  returns: v.object({
    event: v.object({
      name: v.string(),
      status: schema.tables.events.validator.fields.status,
    }),
    results: v.union(v.null(), publicResults),
    reveal: v.union(v.null(), publicReveal),
  }),
});
