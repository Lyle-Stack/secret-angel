import { v } from "convex/values";

import {
  MAX_MISSIONS,
  MAX_SET_CARDS,
  MAX_SETS,
  TEXT_MAX,
} from "../../shared/limits";
import { parseText } from "../../shared/text";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { accountMutation, accountQuery, adminMutation } from "../functions";
import type { Manager } from "../functions";
import { fail, requireStatus } from "../lib/fail";
import { dropCardImage } from "../lib/images";
import { listMissions, listSetCards } from "../lib/rows";

/**
 * The library: sets of cards that managers shared from their events, for any
 * event to take. A card is copied both ways, so a set and an event never change
 * each other. Only the picture is one file for all the copies.
 *
 * 🚨 A shared card is public (`convex/library.ts`).
 */

/** Every set, also the empty ones, and which of them the manager may change. */
export const list = accountQuery({
  args: {},
  handler: async (ctx) => {
    const sets = await ctx.db.query("missionSets").order("desc").take(MAX_SETS);
    return sets.map((set) => ({
      canEdit: mayEdit(ctx.admin, set),
      cards: set.cardCount,
      description: set.description,
      id: set._id,
      name: set.name,
    }));
  },
  returns: v.array(
    v.object({
      canEdit: v.boolean(),
      cards: v.number(),
      description: v.string(),
      id: v.id("missionSets"),
      name: v.string(),
    })
  ),
});

/** Copies cards of the event into a new set, or into one of the manager's. */
export const share = adminMutation({
  args: {
    missionIds: v.array(v.id("missions")),
    to: v.union(
      v.object({ setId: v.id("missionSets") }),
      v.object({ description: v.string(), name: v.string() })
    ),
  },
  handler: async (ctx, { missionIds, to }): Promise<Id<"missionSets">> => {
    const wanted = new Set(missionIds);
    const missions = (await listMissions(ctx, ctx.event._id)).filter(
      ({ _id }) => wanted.has(_id)
    );
    if (missions.length === 0 || missions.length !== wanted.size) {
      fail("stale");
    }
    const set =
      "setId" in to
        ? await requireOwnSet(ctx, ctx.admin, to.setId)
        : await newSet(ctx, ctx.admin, to);
    if (set.cardCount + missions.length > MAX_SET_CARDS) {
      fail("limit-reached");
    }
    for (const { body, imageId, title } of missions) {
      await ctx.db.insert("missionSetCards", {
        body,
        imageId,
        setId: set._id,
        title,
      });
    }
    await ctx.db.patch("missionSets", set._id, {
      cardCount: set.cardCount + missions.length,
    });
    return set._id;
  },
  returns: v.id("missionSets"),
});

/** Copies cards of the library into the event. Answers how many. */
export const pick = adminMutation({
  args: { cardIds: v.array(v.id("missionSetCards")) },
  handler: async (ctx, { cardIds }) => {
    requireStatus(ctx.event, "draft", "active");
    const wanted = [...new Set(cardIds)];
    if (wanted.length > MAX_MISSIONS) {
      fail("limit-reached");
    }
    const cards = await Promise.all(
      wanted.map(async (id) => await ctx.db.get("missionSetCards", id))
    );
    const missions = await listMissions(ctx, ctx.event._id);
    if (missions.length + cards.length > MAX_MISSIONS) {
      fail("limit-reached");
    }
    for (const card of cards) {
      // Taken out of the library while the list was open.
      const { body, imageId, title } = card ?? fail("stale");
      await ctx.db.insert("missions", {
        body,
        eventId: ctx.event._id,
        imageId,
        title,
      });
    }
    return cards.length;
  },
  returns: v.number(),
});

export const updateSet = accountMutation({
  args: {
    description: v.string(),
    name: v.string(),
    setId: v.id("missionSets"),
  },
  handler: async (ctx, { setId, ...details }) => {
    await requireOwnSet(ctx, ctx.admin, setId);
    await ctx.db.patch("missionSets", setId, parseDetails(details));
    return null;
  },
  returns: v.null(),
});

/** With all its cards. The events that took some keep theirs. */
export const removeSet = accountMutation({
  args: { setId: v.id("missionSets") },
  handler: async (ctx, { setId }) => {
    await requireOwnSet(ctx, ctx.admin, setId);
    const cards = await listSetCards(ctx, setId);
    for (const { _id } of cards) {
      await ctx.db.delete("missionSetCards", _id);
    }
    // Once each: two cards of a set may have the same picture.
    for (const imageId of new Set(cards.map((card) => card.imageId))) {
      await dropCardImage(ctx, imageId);
    }
    await ctx.db.delete("missionSets", setId);
    return null;
  },
  returns: v.null(),
});

export const removeCard = accountMutation({
  args: { cardId: v.id("missionSetCards") },
  handler: async (ctx, { cardId }) => {
    const card =
      (await ctx.db.get("missionSetCards", cardId)) ?? fail("not-found");
    const set = await requireOwnSet(ctx, ctx.admin, card.setId);
    await ctx.db.delete("missionSetCards", cardId);
    await dropCardImage(ctx, card.imageId);
    await ctx.db.patch("missionSets", set._id, {
      cardCount: set.cardCount - 1,
    });
    return null;
  },
  returns: v.null(),
});

/** Whoever shared it, and every super admin. */
function mayEdit(manager: Manager, set: Doc<"missionSets">): boolean {
  const owner = manager.eventId === null ? set.ownerAdminId : set.ownerPlayerId;
  return manager.role === "super" || owner === manager.id;
}

/** The same answer for a set of somebody else as for none. */
async function requireOwnSet(
  ctx: MutationCtx,
  manager: Manager,
  setId: Id<"missionSets">
): Promise<Doc<"missionSets">> {
  const set = await ctx.db.get("missionSets", setId);
  return set && mayEdit(manager, set) ? set : fail("not-found");
}

async function newSet(
  ctx: MutationCtx,
  manager: Manager,
  details: { description: string; name: string }
): Promise<Doc<"missionSets">> {
  const sets = await ctx.db.query("missionSets").take(MAX_SETS);
  if (sets.length >= MAX_SETS) {
    fail("limit-reached");
  }
  const set = {
    ...parseDetails(details),
    cardCount: 0,
    // An organizer is a player, and has no account.
    ...(manager.eventId === null
      ? { ownerAdminId: manager.id as Id<"admins"> }
      : { ownerPlayerId: manager.id as Id<"players"> }),
  };
  const _id = await ctx.db.insert("missionSets", set);
  return (await ctx.db.get("missionSets", _id)) ?? fail("not-found");
}

function parseDetails(raw: { description: string; name: string }) {
  return {
    description:
      parseText(raw.description, TEXT_MAX.setDescription) ??
      fail("invalid-text"),
    name:
      parseText(raw.name, TEXT_MAX.setName, { required: true }) ??
      fail("invalid-text"),
  };
}
