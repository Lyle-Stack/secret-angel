import { v } from "convex/values";

import { nameKey, parseName } from "../../shared/text";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { superMutation, superQuery } from "../functions";
import { adminByKey, isOnAnyRoster, sealPin } from "../lib/admins";
import { fail } from "../lib/fail";
import { newPin } from "../lib/pins";
import { endSessions } from "../lib/sessions";

/**
 * The event admins, as a super admin manages them. Super admins are made from
 * the command line only, and nothing here can change one.
 */

export const list = superQuery({
  args: {},
  handler: async (ctx) => {
    const admins = await ctx.db.query("admins").collect();
    return await Promise.all(
      admins
        .filter(({ role }) => role === "event")
        .map(async (admin) => ({
          eventIds: (await linksOf(ctx, admin._id)).map((l) => l.eventId),
          id: admin._id,
          isDisabled: admin.disabledAt !== undefined,
          name: admin.name,
        }))
    );
  },
  returns: v.array(
    v.object({
      eventIds: v.array(v.id("events")),
      id: v.id("admins"),
      isDisabled: v.boolean(),
      name: v.string(),
    })
  ),
});

/** Answers the PIN, which can be read this once only. */
export const create = superMutation({
  args: { eventIds: v.array(v.id("events")), name: v.string() },
  handler: async (ctx, args) => {
    const name = parseName(args.name) ?? fail("invalid-text");
    const key = nameKey(name);
    if ((await adminByKey(ctx, key)) || (await isOnAnyRoster(ctx, key))) {
      fail("name-taken");
    }
    const pin = newPin(new Set());
    const adminId = await ctx.db.insert("admins", {
      ...(await sealPin(pin)),
      name,
      nameKey: key,
      role: "event",
    });
    await assign(ctx, adminId, args.eventIds);
    return { pin };
  },
  returns: v.object({ pin: v.string() }),
});

/** Answers the new PIN, once. Signs them out everywhere. */
export const resetPin = superMutation({
  args: { adminId: v.id("admins") },
  handler: async (ctx, { adminId }) => {
    await requireEventAdmin(ctx, adminId);
    const pin = newPin(new Set());
    await ctx.db.patch("admins", adminId, await sealPin(pin));
    await endSessions(ctx, { adminId });
    return { pin };
  },
  returns: v.object({ pin: v.string() }),
});

export const setDisabled = superMutation({
  args: { adminId: v.id("admins"), isDisabled: v.boolean() },
  handler: async (ctx, { adminId, isDisabled }) => {
    await requireEventAdmin(ctx, adminId);
    await ctx.db.patch("admins", adminId, {
      disabledAt: isDisabled ? Date.now() : undefined,
    });
    if (isDisabled) {
      await endSessions(ctx, { adminId });
    }
    return null;
  },
  returns: v.null(),
});

/** The events they manage, as a whole list. */
export const setEvents = superMutation({
  args: { adminId: v.id("admins"), eventIds: v.array(v.id("events")) },
  handler: async (ctx, { adminId, eventIds }) => {
    await requireEventAdmin(ctx, adminId);
    for (const { _id } of await linksOf(ctx, adminId)) {
      await ctx.db.delete("eventAdmins", _id);
    }
    await assign(ctx, adminId, eventIds);
    return null;
  },
  returns: v.null(),
});

async function requireEventAdmin(
  ctx: MutationCtx,
  adminId: Id<"admins">
): Promise<Doc<"admins">> {
  const admin = await ctx.db.get("admins", adminId);
  return admin?.role === "event" ? admin : fail("not-found");
}

async function assign(
  ctx: MutationCtx,
  adminId: Id<"admins">,
  eventIds: readonly Id<"events">[]
): Promise<void> {
  for (const eventId of new Set(eventIds)) {
    if (!(await ctx.db.get("events", eventId))) {
      fail("not-found");
    }
    await ctx.db.insert("eventAdmins", { adminId, eventId });
  }
}

function linksOf(
  ctx: QueryCtx,
  adminId: Id<"admins">
): Promise<Doc<"eventAdmins">[]> {
  return ctx.db
    .query("eventAdmins")
    .withIndex("by_admin", (q) => q.eq("adminId", adminId))
    .collect();
}
