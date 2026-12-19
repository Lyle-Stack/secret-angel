import {
  customMutation,
  customQuery,
} from "convex-helpers/server/customFunctions";
import { v } from "convex/values";

import type { Doc, Id } from "./_generated/dataModel";
import { mutation, query } from "./_generated/server";
import type { QueryCtx } from "./_generated/server";
import { fail } from "./lib/fail";
import { limitRate } from "./lib/rateLimits";
import { findSession } from "./lib/sessions";

/**
 * Every public function is built from one of these, except the few in
 * `auth.ts` that answer before anyone is signed in (functions.test.ts checks).
 * Who is asking comes from the session alone, never from an argument.
 */

export const playerQuery = customQuery(query, {
  args: { token: v.string() },
  input: async (ctx, { token }) => ({
    args: {},
    ctx: await readPlayer(ctx, token),
  }),
});

export const playerMutation = customMutation(mutation, {
  args: { token: v.string() },
  input: async (ctx, { token }) => ({
    args: {},
    ctx: await readPlayer(ctx, token),
  }),
});

/** Who manages an event: an admin, or a player who was made its organizer. */
export interface Manager {
  /** An organizer's only event. */
  eventId: Id<"events"> | null;
  id: Id<"admins"> | Id<"players">;
  name: string;
  role: Doc<"admins">["role"];
}

/** A manager, and an event of theirs. */
export const adminQuery = customQuery(query, {
  args: { eventId: v.id("events"), token: v.string() },
  input: async (ctx, { eventId, token }) => ({
    args: {},
    ctx: await readEventAdmin(ctx, token, eventId),
  }),
});

export const adminMutation = customMutation(mutation, {
  args: { eventId: v.id("events"), token: v.string() },
  input: async (ctx, { eventId, token }) => {
    const found = await readEventAdmin(ctx, token, eventId);
    await limitRate(ctx, "adminWrite", found.admin.id);
    return { args: {}, ctx: found };
  },
});

/** Anyone of an event: its players, and the admins who may manage it. */
export const viewerQuery = customQuery(query, {
  args: { eventId: v.id("events"), token: v.string() },
  input: async (ctx, { eventId, token }) => ({
    args: {},
    ctx: { event: await readViewedEvent(ctx, token, eventId) },
  }),
});

/** Any manager, for what is about them and not about one event. */
export const accountQuery = customQuery(query, {
  args: { token: v.string() },
  input: async (ctx, { token }) => ({
    args: {},
    ctx: { admin: await readManager(ctx, token) },
  }),
});

export const accountMutation = customMutation(mutation, {
  args: { token: v.string() },
  input: async (ctx, { token }) => {
    const admin = await readManager(ctx, token);
    await limitRate(ctx, "adminWrite", admin.id);
    return { args: {}, ctx: { admin } };
  },
});

/** A super admin, for what belongs to no single event. */
export const superQuery = customQuery(query, {
  args: { token: v.string() },
  input: async (ctx, { token }) => ({
    args: {},
    ctx: { admin: await readSuperAdmin(ctx, token) },
  }),
});

export const superMutation = customMutation(mutation, {
  args: { token: v.string() },
  input: async (ctx, { token }) => {
    const admin = await readSuperAdmin(ctx, token);
    await limitRate(ctx, "adminWrite", admin.id);
    return { args: {}, ctx: { admin } };
  },
});

type Session = Doc<"sessions"> | null;

async function readPlayer(
  ctx: QueryCtx,
  token: string
): Promise<{ event: Doc<"events">; player: Doc<"players"> }> {
  return await playerOf(ctx, await findSession(ctx, token));
}

async function playerOf(
  ctx: QueryCtx,
  session: Session
): Promise<{ event: Doc<"events">; player: Doc<"players"> }> {
  const player =
    session?.playerId && (await ctx.db.get("players", session.playerId));
  const event = player && (await ctx.db.get("events", player.eventId));
  if (!player || !event) {
    return fail("signed-out");
  }
  // The one place that shuts the players out. Their sessions stay, so that
  // whoever was signed in still is when the event opens again. An organizer
  // stays, like every manager, or could not open it.
  return event.closedAt === undefined || player.isOrganizer
    ? { event, player }
    : fail("event-closed");
}

/** Null for a player who manages nothing, as for a token of nobody. */
export async function findManager(
  ctx: QueryCtx,
  token: string
): Promise<Manager | null> {
  return await managerOf(ctx, await findSession(ctx, token));
}

async function managerOf(
  ctx: QueryCtx,
  session: Session
): Promise<Manager | null> {
  const admin =
    session?.adminId && (await ctx.db.get("admins", session.adminId));
  if (admin && admin.disabledAt === undefined) {
    return { eventId: null, id: admin._id, name: admin.name, role: admin.role };
  }
  const player =
    session?.playerId && (await ctx.db.get("players", session.playerId));
  return player && player.isOrganizer
    ? {
        eventId: player.eventId,
        id: player._id,
        name: player.name,
        role: "event",
      }
    : null;
}

async function readManager(ctx: QueryCtx, token: string): Promise<Manager> {
  return (await findManager(ctx, token)) ?? fail("signed-out");
}

async function readSuperAdmin(ctx: QueryCtx, token: string): Promise<Manager> {
  const admin = await readManager(ctx, token);
  return admin.role === "super" ? admin : fail("not-found");
}

async function readEventAdmin(
  ctx: QueryCtx,
  token: string,
  eventId: Id<"events">
): Promise<{ admin: Manager; event: Doc<"events"> }> {
  return await eventAdminOf(ctx, await findSession(ctx, token), eventId);
}

async function eventAdminOf(
  ctx: QueryCtx,
  session: Session,
  eventId: Id<"events">
): Promise<{ admin: Manager; event: Doc<"events"> }> {
  const admin = (await managerOf(ctx, session)) ?? fail("signed-out");
  const event = await ctx.db.get("events", eventId);
  // The same answer for both, so that an event's existence is not told.
  return event && (await mayManage(ctx, admin, eventId))
    ? { admin, event }
    : fail("not-found");
}

async function readViewedEvent(
  ctx: QueryCtx,
  token: string,
  eventId: Id<"events">
): Promise<Doc<"events">> {
  const session = await findSession(ctx, token);
  const { event } = session?.playerId
    ? await playerOf(ctx, session)
    : await eventAdminOf(ctx, session, eventId);
  return event._id === eventId ? event : fail("not-found");
}

export async function mayManage(
  ctx: QueryCtx,
  manager: Manager,
  eventId: Id<"events">
): Promise<boolean> {
  if (manager.role === "super") {
    return true;
  }
  if (manager.eventId !== null) {
    return manager.eventId === eventId;
  }
  const link = await ctx.db
    .query("eventAdmins")
    .withIndex("by_event", (q) =>
      q.eq("eventId", eventId).eq("adminId", manager.id as Id<"admins">)
    )
    .unique();
  return link !== null;
}
