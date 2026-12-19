import { v } from "convex/values";

import { MAX_SETS } from "../shared/limits";
import { query } from "./_generated/server";
import { imageUrl, listSetCards } from "./lib/rows";

/**
 * The library of cards, as the front page shows it.
 *
 * 🚨 Nobody is signed in here. A set tells its name and its cards, and never
 * who shared it or from which event.
 */

/** Every set that has a card, newest first. */
export const sets = query({
  args: {},
  handler: async (ctx) => {
    const all = await ctx.db.query("missionSets").order("desc").take(MAX_SETS);
    return all
      .filter(({ cardCount }) => cardCount > 0)
      .map((set) => ({
        cards: set.cardCount,
        description: set.description,
        id: set._id,
        name: set.name,
      }));
  },
  returns: v.array(
    v.object({
      cards: v.number(),
      description: v.string(),
      id: v.id("missionSets"),
      name: v.string(),
    })
  ),
});

/** One set's cards. Null for an address that is no set, whatever it holds. */
export const cards = query({
  args: { setId: v.string() },
  handler: async (ctx, args) => {
    const setId = ctx.db.normalizeId("missionSets", args.setId);
    const set = setId && (await ctx.db.get("missionSets", setId));
    if (!set) {
      return null;
    }
    const found = await listSetCards(ctx, set._id);
    return {
      cards: await Promise.all(
        found.map(async (card) => ({
          body: card.body,
          id: card._id,
          imageUrl: await imageUrl(ctx, card.imageId),
          title: card.title,
        }))
      ),
      description: set.description,
      name: set.name,
    };
  },
  returns: v.union(
    v.null(),
    v.object({
      cards: v.array(
        v.object({
          body: v.string(),
          id: v.id("missionSetCards"),
          imageUrl: v.union(v.null(), v.string()),
          title: v.string(),
        })
      ),
      description: v.string(),
      name: v.string(),
    })
  ),
});
