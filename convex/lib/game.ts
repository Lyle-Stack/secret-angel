import type { Position, RevealGame } from "../../shared/reveal";
import type { Doc, Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import {
  imageUrl,
  listAssignments,
  listGuesses,
  listMissions,
  listPlayers,
  listRounds,
  pairingOf,
} from "./rows";

export function findReveal(
  ctx: QueryCtx,
  eventId: Id<"events">
): Promise<Doc<"reveals"> | null> {
  return ctx.db
    .query("reveals")
    .withIndex("by_event", (q) => q.eq("eventId", eventId))
    .unique();
}

export function positionOf({ shown, stage, view }: Doc<"reveals">): Position {
  return { shown, stage, view };
}

/**
 * An event with its reveal under way or over, as `shared/` reads it.
 *
 * 🚨 This holds every answer. Only what `projectReveal` or `projectResults`
 * makes of it may leave the server.
 */
export async function readRevealGame(
  ctx: QueryCtx,
  reveal: Doc<"reveals">
): Promise<RevealGame> {
  const { eventId, guessOrder, truthOrder } = reveal;
  const [players, missions, rounds, assignments, guesses, logs] =
    await Promise.all([
      listPlayers(ctx, eventId),
      listMissions(ctx, eventId),
      listRounds(ctx, eventId),
      listAssignments(ctx, eventId),
      listGuesses(ctx, eventId),
      ctx.db
        .query("adventureLogs")
        .withIndex("by_event", (q) => q.eq("eventId", eventId))
        .collect(),
    ]);

  const cards = new Map(
    await Promise.all(
      missions.map(
        async ({ _id, body, imageId, title }) =>
          [
            _id,
            { body, imageUrl: await imageUrl(ctx, imageId), title },
          ] as const
      )
    )
  );
  const angelOfAssignment = new Map(
    assignments.map(({ _id, angelId }) => [_id, angelId])
  );

  return {
    angelOf: new Map(
      [...pairingOf(assignments)].map(([angelId, wardId]) => [wardId, angelId])
    ),
    guessOrder,
    guesses: new Map(
      guesses.map(({ _id, guesserId, isHidden, reason, roundId, targetId }) => [
        _id,
        { guesserId, id: _id, isHidden, reason, roundId, targetId },
      ])
    ),
    logs: new Map(
      await Promise.all(
        logs.flatMap((log) => {
          const angelId = angelOfAssignment.get(log.assignmentId);
          return angelId ? [readLog(ctx, log, angelId)] : [];
        })
      )
    ),
    missions: new Map(
      assignments.flatMap(({ angelId, missionId }) => {
        const card = missionId && cards.get(missionId);
        return card ? [[angelId, card] as const] : [];
      })
    ),
    players: new Map(
      await Promise.all(
        players.map(
          async (player) =>
            [
              player._id,
              {
                avatarUrl: await imageUrl(ctx, player.avatarId),
                countsInScore: player.countsInScore,
                hasLeft: player.hasLeft,
                id: player._id,
                name: player.displayName ?? player.name,
              },
            ] as const
        )
      )
    ),
    rounds: new Map(rounds.map((round) => [round._id, round])),
    truthOrder,
  };
}

async function readLog(
  ctx: QueryCtx,
  { isHidden, photoId, text }: Doc<"adventureLogs">,
  angelId: Id<"players">
) {
  return [
    angelId,
    { isHidden, photoUrl: await imageUrl(ctx, photoId), text },
  ] as const;
}
