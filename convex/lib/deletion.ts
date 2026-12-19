import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { dropCardImage } from "./images";
import {
  listGuesses,
  listLogs,
  listMissions,
  listPlayers,
  listRounds,
} from "./rows";
import { endSessions } from "./sessions";

/**
 * What goes with a person: their picture, their sessions and their count of
 * wrong PINs. Their assignment and their log are the caller's.
 */
export async function deletePlayer(
  ctx: MutationCtx,
  player: Doc<"players">
): Promise<void> {
  await deleteFile(ctx, player.avatarId);
  await endSessions(ctx, { playerId: player._id });
  await deleteGuards(ctx, `player:${player._id}`);
  await ctx.db.delete("players", player._id);
}

export async function deleteLog(
  ctx: MutationCtx,
  log: Doc<"adventureLogs">
): Promise<void> {
  await deleteFile(ctx, log.photoId);
  await ctx.db.delete("adventureLogs", log._id);
}

/**
 * An event and everything that belongs to it, files included. One transaction:
 * the limits of `shared/limits.ts` keep it far below what Convex allows.
 */
export async function deleteEvent(
  ctx: MutationCtx,
  eventId: Id<"events">
): Promise<void> {
  for (const log of await listLogs(ctx, eventId)) {
    await deleteLog(ctx, log);
  }
  for (const guess of await listGuesses(ctx, eventId)) {
    await ctx.db.delete("guesses", guess._id);
  }
  for await (const { _id } of ctx.db
    .query("assignments")
    .withIndex("by_event_track", (q) => q.eq("eventId", eventId))) {
    await ctx.db.delete("assignments", _id);
  }
  for await (const { _id } of ctx.db
    .query("reveals")
    .withIndex("by_event", (q) => q.eq("eventId", eventId))) {
    await ctx.db.delete("reveals", _id);
  }
  for await (const { _id } of ctx.db
    .query("eventAdmins")
    .withIndex("by_event", (q) => q.eq("eventId", eventId))) {
    await ctx.db.delete("eventAdmins", _id);
  }
  for (const mission of await listMissions(ctx, eventId)) {
    await ctx.db.delete("missions", mission._id);
    await dropCardImage(ctx, mission.imageId);
  }
  for (const round of await listRounds(ctx, eventId)) {
    await ctx.db.delete("rounds", round._id);
  }
  for (const player of await listPlayers(ctx, eventId)) {
    await deletePlayer(ctx, player);
  }
  await deleteGuards(ctx, `unknown:${eventId}:`);
  await ctx.db.delete("events", eventId);
}

async function deleteFile(
  ctx: MutationCtx,
  id: Id<"_storage"> | undefined
): Promise<void> {
  if (id) {
    await ctx.storage.delete(id);
  }
}

/** Every guard whose key starts with `prefix`. */
async function deleteGuards(ctx: MutationCtx, prefix: string): Promise<void> {
  for await (const { _id } of ctx.db
    .query("loginGuards")
    .withIndex("by_key", (q) =>
      q.gte("key", prefix).lt("key", `${prefix}\u{FFFF}`)
    )) {
    await ctx.db.delete("loginGuards", _id);
  }
}
