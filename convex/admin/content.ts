import { v } from "convex/values";

import { adminMutation, adminQuery } from "../functions";
import { fail } from "../lib/fail";
import { imageUrl, listAssignments, listGuesses, listLogs } from "../lib/rows";

/**
 * Every reason and every log, to read before the reveal.
 *
 * 🚨 It tells who was guessed and what the angels did, so the organizer, who
 * plays too, gets it only after asking to see answers.
 */
export const list = adminQuery({
  args: {},
  handler: async (ctx) => {
    const [guesses, logs, assignments] = await Promise.all([
      listGuesses(ctx, ctx.event._id),
      listLogs(ctx, ctx.event._id),
      listAssignments(ctx, ctx.event._id),
    ]);
    const written = assignments.flatMap(({ _id, angelId }) => {
      const log = logs.find(({ assignmentId }) => assignmentId === _id);
      return log && (log.text !== "" || log.photoId) ? [{ angelId, log }] : [];
    });
    return {
      guesses: guesses.map((guess) => ({
        guesserId: guess.guesserId,
        id: guess._id,
        isHidden: guess.isHidden,
        reason: guess.reason,
        roundId: guess.roundId,
        targetId: guess.targetId,
      })),
      logs: await Promise.all(
        written.map(async ({ angelId, log }) => ({
          angelId,
          id: log._id,
          isHidden: log.isHidden,
          photoUrl: await imageUrl(ctx, log.photoId),
          text: log.text,
        }))
      ),
    };
  },
  returns: v.object({
    guesses: v.array(
      v.object({
        guesserId: v.id("players"),
        id: v.id("guesses"),
        isHidden: v.boolean(),
        reason: v.string(),
        roundId: v.id("rounds"),
        targetId: v.id("players"),
      })
    ),
    logs: v.array(
      v.object({
        angelId: v.id("players"),
        id: v.id("adventureLogs"),
        isHidden: v.boolean(),
        photoUrl: v.union(v.null(), v.string()),
        text: v.string(),
      })
    ),
  }),
});

/**
 * Covers a guess's reason, or an adventure log, or shows it again, on every
 * screen at once. The score and the steps of the reveal stay the same.
 */
export const setHidden = adminMutation({
  args: {
    isHidden: v.boolean(),
    target: v.union(
      v.object({ guessId: v.id("guesses") }),
      v.object({ logId: v.id("adventureLogs") })
    ),
  },
  handler: async (ctx, { isHidden, target }) => {
    const row =
      "guessId" in target
        ? await ctx.db.get("guesses", target.guessId)
        : await ctx.db.get("adventureLogs", target.logId);
    if (row?.eventId !== ctx.event._id) {
      fail("not-found");
    }
    await ("guessId" in target
      ? ctx.db.patch("guesses", target.guessId, { isHidden })
      : ctx.db.patch("adventureLogs", target.logId, { isHidden }));
    return null;
  },
  returns: v.null(),
});
