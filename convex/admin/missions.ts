import { v } from "convex/values";

import { MAX_MISSIONS, TEXT_MAX } from "../../shared/limits";
import { parseText } from "../../shared/text";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { adminMutation } from "../functions";
import { fail, requireStatus } from "../lib/fail";
import { dropCardImage, storeImage } from "../lib/images";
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
    const text = {
      body: parseText(args.body, TEXT_MAX.missionBody) ?? fail("invalid-text"),
      title:
        parseText(args.title, TEXT_MAX.missionTitle, { required: true }) ??
        fail("invalid-text"),
    };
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

export const setImage = adminMutation({
  args: { bytes: v.union(v.null(), v.bytes()), missionId: v.id("missions") },
  handler: async (ctx, { bytes, missionId }) => {
    requireStatus(ctx.event, "draft", "active");
    await limitRate(ctx, "image", ctx.admin.id);
    const mission = await requireMission(ctx, ctx.event, missionId);
    await ctx.db.patch("missions", missionId, {
      imageId: bytes === null ? undefined : await storeImage(ctx, bytes),
    });
    await dropCardImage(ctx, mission.imageId);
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
    await ctx.db.delete("missions", missionId);
    await dropCardImage(ctx, mission.imageId);
    return null;
  },
  returns: v.null(),
});

async function requireMission(
  ctx: MutationCtx,
  event: Doc<"events">,
  missionId: Id<"missions">
): Promise<Doc<"missions">> {
  const mission = await ctx.db.get("missions", missionId);
  return mission?.eventId === event._id ? mission : fail("not-found");
}
