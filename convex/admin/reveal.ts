import { v } from "convex/values";

import { isPairingComplete, shuffle } from "../../shared/pairing";
import {
  movePosition,
  nextItem,
  projectReveal,
  stageSizes,
  START,
} from "../../shared/reveal";
import { areRoundsOver } from "../../shared/rounds";
import { isGuessValid } from "../../shared/scoring";
import type { Doc } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { adminMutation, adminQuery } from "../functions";
import { fail, requireStatus } from "../lib/fail";
import { findReveal, positionOf, readRevealGame } from "../lib/game";
import { revealItem } from "../lib/publicValues";
import {
  listAssignments,
  listGuesses,
  listPlayers,
  listRounds,
  pairingOf,
} from "../lib/rows";

/** From here on nothing the score depends on may change. */
export const begin = adminMutation({
  args: {},
  handler: async (ctx) => {
    const { event } = ctx;
    requireStatus(event, "active");
    const [players, rounds, assignments, guesses] = await Promise.all([
      listPlayers(ctx, event._id),
      listRounds(ctx, event._id),
      listAssignments(ctx, event._id),
      listGuesses(ctx, event._id),
    ]);
    if (!areRoundsOver(rounds, Date.now())) {
      fail("rounds-not-over");
    }
    const ids = players.map(({ _id }) => _id);
    if (!isPairingComplete(ids, pairingOf(assignments))) {
      fail("pairing-invalid");
    }
    const byId = new Map(
      players.map(({ _id, countsInScore, hasLeft, name }) => [
        _id as string,
        { countsInScore, hasLeft, id: _id, name },
      ])
    );
    const counted = guesses.filter((guess) => isGuessValid(guess, byId));
    await ctx.db.insert("reveals", {
      ...START,
      eventId: event._id,
      everRevealed: false,
      guessOrder: rounds.map(({ _id }) => ({
        guessIds: shuffle(
          counted
            .filter((guess) => guess.roundId === _id)
            .map((guess) => guess._id)
        ),
        roundId: _id,
      })),
      truthOrder: shuffle(ids),
    });
    await ctx.db.patch("events", event._id, {
      championId: undefined,
      status: "reveal",
    });
    return null;
  },
  returns: v.null(),
});

/** Back to the running game, only as long as nobody has seen anything. */
export const cancel = adminMutation({
  args: {},
  handler: async (ctx) => {
    const reveal = await requireReveal(ctx, ctx.event);
    if (reveal.everRevealed) {
      fail("already-revealed");
    }
    await ctx.db.delete("reveals", reveal._id);
    await ctx.db.patch("events", ctx.event._id, { status: "active" });
    return null;
  },
  returns: v.null(),
});

/**
 * One of the four buttons. `from` is where the one pressing stood: a second
 * press, or a second person's, finds another position and does nothing.
 */
export const move = adminMutation({
  args: {
    from: v.object({ shown: v.number(), stage: v.number() }),
    move: v.union(
      v.literal("all"),
      v.literal("back"),
      v.literal("next"),
      v.literal("stage")
    ),
  },
  handler: async (ctx, args) => {
    const reveal = await requireReveal(ctx, ctx.event);
    const { from } = args;
    if (from.shown !== reveal.shown || from.stage !== reveal.stage) {
      return null;
    }
    const next = movePosition(
      positionOf(reveal),
      args.move,
      stageSizes(reveal)
    );
    if (next) {
      await ctx.db.patch("reveals", reveal._id, {
        ...next,
        everRevealed: reveal.everRevealed || next.shown > 0,
      });
    }
    return null;
  },
  returns: v.null(),
});

/** What the console needs beyond the public view. Tells no answer. */
export const control = adminQuery({
  args: {},
  handler: async (ctx) => {
    const reveal = await requireReveal(ctx, ctx.event);
    return {
      championId: ctx.event.championId ?? null,
      everRevealed: reveal.everRevealed,
      tied: await tiedPeople(ctx, reveal),
    };
  },
  returns: v.object({
    championId: v.union(v.null(), v.id("players")),
    everRevealed: v.boolean(),
    /** At the summary: who shares first place, a champion named or not. */
    tied: v.array(v.string()),
  }),
});

/** 🚨 The next answer. Asked for only once the organizer wants to see it. */
export const preview = adminQuery({
  args: {},
  handler: async (ctx) => {
    const reveal = await requireReveal(ctx, ctx.event);
    return nextItem(await readRevealGame(ctx, reveal), positionOf(reveal));
  },
  returns: v.union(v.null(), revealItem),
});

export const setChampion = adminMutation({
  args: { playerId: v.union(v.null(), v.id("players")) },
  handler: async (ctx, { playerId }) => {
    const reveal = await requireReveal(ctx, ctx.event);
    if (
      playerId !== null &&
      !(await tiedPeople(ctx, reveal)).includes(playerId)
    ) {
      fail("stale");
    }
    await ctx.db.patch("events", ctx.event._id, {
      championId: playerId ?? undefined,
    });
    return null;
  },
  returns: v.null(),
});

/** Publishes the results. There is no way back. */
export const finish = adminMutation({
  args: {},
  handler: async (ctx) => {
    const reveal = await requireReveal(ctx, ctx.event);
    if (!isAtSummary(reveal)) {
      fail("wrong-state");
    }
    await ctx.db.patch("events", ctx.event._id, { status: "finished" });
    return null;
  },
  returns: v.null(),
});

async function requireReveal(
  ctx: QueryCtx,
  event: Doc<"events">
): Promise<Doc<"reveals">> {
  requireStatus(event, "reveal");
  return (await findReveal(ctx, event._id)) ?? fail("wrong-state");
}

function isAtSummary(reveal: Doc<"reveals">): boolean {
  return reveal.stage === stageSizes(reveal).length - 1;
}

async function tiedPeople(
  ctx: QueryCtx,
  reveal: Doc<"reveals">
): Promise<string[]> {
  return isAtSummary(reveal)
    ? projectReveal(await readRevealGame(ctx, reveal), positionOf(reveal))
        .tiedForFirst
    : [];
}
