import type { Doc, Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";

/**
 * An event's rows. Each list is bounded by `shared/limits.ts` (30 players, 4
 * rounds, 60 cards, 120 guesses), so it is read whole.
 */

/** v1 has one ward per angel. Everything that reads pairings passes by here. */
export const TRACK = 1;

type EventId = Id<"events">;

export function listPlayers(
  ctx: QueryCtx,
  eventId: EventId
): Promise<Doc<"players">[]> {
  return ctx.db
    .query("players")
    .withIndex("by_event", (q) => q.eq("eventId", eventId))
    .collect();
}

export function listMissions(
  ctx: QueryCtx,
  eventId: EventId
): Promise<Doc<"missions">[]> {
  return ctx.db
    .query("missions")
    .withIndex("by_event", (q) => q.eq("eventId", eventId))
    .collect();
}

/** In the order they were shared. At most `MAX_SET_CARDS`. */
export function listSetCards(
  ctx: QueryCtx,
  setId: Id<"missionSets">
): Promise<Doc<"missionSetCards">[]> {
  return ctx.db
    .query("missionSetCards")
    .withIndex("by_set", (q) => q.eq("setId", setId))
    .collect();
}

/** In order of their number. */
export function listRounds(
  ctx: QueryCtx,
  eventId: EventId
): Promise<Doc<"rounds">[]> {
  return ctx.db
    .query("rounds")
    .withIndex("by_event", (q) => q.eq("eventId", eventId))
    .collect();
}

export function listAssignments(
  ctx: QueryCtx,
  eventId: EventId
): Promise<Doc<"assignments">[]> {
  return ctx.db
    .query("assignments")
    .withIndex("by_event_track", (q) =>
      q.eq("eventId", eventId).eq("track", TRACK)
    )
    .collect();
}

export function listGuesses(
  ctx: QueryCtx,
  eventId: EventId
): Promise<Doc<"guesses">[]> {
  return ctx.db
    .query("guesses")
    .withIndex("by_event", (q) => q.eq("eventId", eventId))
    .collect();
}

export function listLogs(
  ctx: QueryCtx,
  eventId: EventId
): Promise<Doc<"adventureLogs">[]> {
  return ctx.db
    .query("adventureLogs")
    .withIndex("by_event", (q) => q.eq("eventId", eventId))
    .collect();
}

export function assignmentOf(
  ctx: QueryCtx,
  angelId: Id<"players">
): Promise<Doc<"assignments"> | null> {
  return ctx.db
    .query("assignments")
    .withIndex("by_angel", (q) => q.eq("angelId", angelId).eq("track", TRACK))
    .unique();
}

/** Who guards whom, as far as it is decided. */
export function pairingOf(
  assignments: readonly Doc<"assignments">[]
): Map<Id<"players">, Id<"players">> {
  return new Map(
    assignments.flatMap(({ angelId, wardId }) =>
      wardId ? [[angelId, wardId] as const] : []
    )
  );
}

export async function imageUrl(
  ctx: QueryCtx,
  id: Id<"_storage"> | undefined
): Promise<string | null> {
  return id ? await ctx.storage.getUrl(id) : null;
}
