import { v } from "convex/values";

import { ADD_MAX_PICTURES, MAX_MISSIONS, TEXT_MAX } from "../../shared/limits";
import { parseText } from "../../shared/text";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { adminMutation } from "../functions";
import { fail, requireStatus } from "../lib/fail";
import { replaceImage } from "../lib/images";
import { limitRate } from "../lib/rateLimits";
import { listMissions } from "../lib/rows";

/** A new card, or new text on one. Its picture is sent apart. */
export const save = adminMutation({
  args: {
    body: v.string(),
    missionId: v.union(v.null(), v.id("missions")),
    title: v.string(),
  },
  handler: async (ctx, args): Promise<Id<"missions">> => {
    requireStatus(ctx.event, "draft", "active");
    const text = parseCard(args);
    if (args.missionId !== null) {
      const { _id } = await requireMission(ctx, ctx.event, args.missionId);
      await ctx.db.patch("missions", _id, text);
      return _id;
    }
    const missions = await listMissions(ctx, ctx.event._id);
    if (missions.length >= MAX_MISSIONS) {
      fail("limit-reached");
    }
    return await ctx.db.insert("missions", {
      ...text,
      eventId: ctx.event._id,
    });
  },
  returns: v.id("missions"),
});

/**
 * Several new cards at once, as when they are taken from the library: all of
 * this call, or none. The library is files that the browser read, so the texts
 * and the pictures are checked here like any that a person sent, and a picture
 * becomes a file of the event's own. Ten pictures at most: Convex lets one
 * mutation store no more files, so the browser sends more in several calls.
 *
 * A card whose title the event already has is left out, and costs nothing: a
 * task of the library is told by its title, so sending the same ones again,
 * from another tab or by another administrator, adds none of them twice.
 * Answers how many were added.
 */
export const addMany = adminMutation({
  args: {
    cards: v.array(
      v.object({
        body: v.string(),
        image: v.optional(v.bytes()),
        title: v.string(),
      })
    ),
  },
  handler: async (ctx, { cards }): Promise<number> => {
    requireStatus(ctx.event, "draft", "active");
    if (cards.length === 0 || cards.length > MAX_MISSIONS) {
      fail("limit-reached");
    }
    const missions = await listMissions(ctx, ctx.event._id);
    const taken = new Set(missions.map(({ title }) => title));
    const fresh = [];
    for (const card of cards) {
      const text = parseCard(card);
      if (!taken.has(text.title)) {
        taken.add(text.title);
        fresh.push({ ...text, image: card.image });
      }
    }
    if (missions.length + fresh.length > MAX_MISSIONS) {
      fail("limit-reached");
    }
    const pictures = fresh.filter(({ image }) => image !== undefined).length;
    if (pictures > ADD_MAX_PICTURES) {
      fail("limit-reached");
    }
    if (pictures > 0) {
      await limitRate(ctx, "pictures", ctx.admin.id, pictures);
    }
    for (const { image, ...text } of fresh) {
      await ctx.db.insert("missions", {
        ...text,
        eventId: ctx.event._id,
        imageId: image && (await replaceImage(ctx, undefined, image)),
      });
    }
    return fresh.length;
  },
  returns: v.number(),
});

export const setImage = adminMutation({
  args: { bytes: v.union(v.null(), v.bytes()), missionId: v.id("missions") },
  handler: async (ctx, { bytes, missionId }) => {
    requireStatus(ctx.event, "draft", "active");
    await limitRate(ctx, "image", ctx.admin.id);
    const mission = await requireMission(ctx, ctx.event, missionId);
    await ctx.db.patch("missions", missionId, {
      imageId: await replaceImage(ctx, mission.imageId, bytes),
    });
    return null;
  },
  returns: v.null(),
});

export const remove = adminMutation({
  args: { missionId: v.id("missions") },
  handler: async (ctx, { missionId }) => {
    requireStatus(ctx.event, "draft", "active");
    const mission = await requireMission(ctx, ctx.event, missionId);
    const use = await ctx.db
      .query("assignments")
      .withIndex("by_mission", (q) => q.eq("missionId", missionId))
      .first();
    if (use) {
      fail("in-use");
    }
    await replaceImage(ctx, mission.imageId, null);
    await ctx.db.delete("missions", missionId);
    return null;
  },
  returns: v.null(),
});

function parseCard(card: { body: string; title: string }) {
  return {
    body: parseText(card.body, TEXT_MAX.missionBody) ?? fail("invalid-text"),
    title:
      parseText(card.title, TEXT_MAX.missionTitle, { required: true }) ??
      fail("invalid-text"),
  };
}

async function requireMission(
  ctx: MutationCtx,
  event: Doc<"events">,
  missionId: Id<"missions">
): Promise<Doc<"missions">> {
  const mission = await ctx.db.get("missions", missionId);
  return mission?.eventId === event._id ? mission : fail("not-found");
}
