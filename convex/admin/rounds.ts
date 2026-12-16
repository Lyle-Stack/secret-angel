import { v } from "convex/values";

import { mostRepeated } from "../../shared/guessing";
import { MAX_ROUNDS, MIN_ROUNDS } from "../../shared/limits";
import { arePointsValid, orderRounds } from "../../shared/rounds";
import type { RoundPoints, RoundTime } from "../../shared/rounds";
import type { Doc, Id } from "../_generated/dataModel";
import { adminMutation } from "../functions";
import { fail, requireStatus } from "../lib/fail";
import { listGuesses, listRounds } from "../lib/rows";

type Round = RoundPoints & RoundTime & { id: Id<"rounds"> | null };

/** A new round, or new times and points for one. Checked against the others. */
export const save = adminMutation({
  args: {
    endsAt: v.number(),
    pointsCorrect: v.number(),
    pointsDecoy: v.number(),
    pointsRecognised: v.number(),
    roundId: v.union(v.null(), v.id("rounds")),
    startsAt: v.number(),
  },
  handler: async (ctx, { roundId, ...next }) => {
    requireStatus(ctx.event, "draft", "active");
    if (!arePointsValid(next)) {
      fail("points-invalid");
    }
    const present = await listRounds(ctx, ctx.event._id);
    if (roundId !== null && !present.some(({ _id }) => _id === roundId)) {
      fail("not-found");
    }
    const ordered = orderRounds(
      withRound(present.map(toRound), { ...next, id: roundId }),
      { keepOrder: ctx.event.status === "active" }
    );
    if (!ordered.ok) {
      return fail(ordered.problem);
    }
    for (const [index, { id, ...fields }] of ordered.rounds.entries()) {
      const row = { ...fields, eventId: ctx.event._id, number: index + 1 };
      await (id === null
        ? ctx.db.insert("rounds", row)
        : ctx.db.patch("rounds", id, row));
    }
    return null;
  },
  returns: v.null(),
});

export const remove = adminMutation({
  args: { roundId: v.id("rounds") },
  handler: async (ctx, { roundId }) => {
    requireStatus(ctx.event, "draft", "active");
    const rounds = await listRounds(ctx, ctx.event._id);
    if (!rounds.some(({ _id }) => _id === roundId)) {
      fail("not-found");
    }
    const guess = await ctx.db
      .query("guesses")
      .withIndex("by_round_guesser", (q) => q.eq("roundId", roundId))
      .first();
    if (guess) {
      fail("in-use");
    }
    if (ctx.event.status === "active" && rounds.length <= MIN_ROUNDS) {
      fail("round-count");
    }
    await ctx.db.delete("rounds", roundId);
    const left = rounds.filter(({ _id }) => _id !== roundId);
    for (const [index, { _id }] of left.entries()) {
      await ctx.db.patch("rounds", _id, { number: index + 1 });
    }
    return null;
  },
  returns: v.null(),
});

/** `null`: no limit. Never below what somebody already did. */
export const setMaxGuesses = adminMutation({
  args: { max: v.union(v.null(), v.number()) },
  handler: async (ctx, { max }) => {
    requireStatus(ctx.event, "draft", "active");
    if (max !== null) {
      const fewest = mostRepeated(await listGuesses(ctx, ctx.event._id));
      if (
        !Number.isInteger(max) ||
        max < Math.max(1, fewest) ||
        max > MAX_ROUNDS
      ) {
        fail("max-too-low");
      }
    }
    await ctx.db.patch("events", ctx.event._id, {
      maxGuessesPerTarget: max ?? undefined,
    });
    return null;
  },
  returns: v.null(),
});

function toRound(round: Doc<"rounds">): Round {
  return {
    endsAt: round.endsAt,
    id: round._id,
    pointsCorrect: round.pointsCorrect,
    pointsDecoy: round.pointsDecoy,
    pointsRecognised: round.pointsRecognised,
    startsAt: round.startsAt,
  };
}

/** In the order of their present numbers. A new one goes where its time is. */
function withRound(present: readonly Round[], next: Round): Round[] {
  if (next.id !== null) {
    return present.map((round) => (round.id === next.id ? next : round));
  }
  const later = present.findIndex((round) => round.startsAt > next.startsAt);
  return present.toSpliced(later === -1 ? present.length : later, 0, next);
}
