import { v } from "convex/values";
import type { Infer } from "convex/values";

import { targetBlock } from "../shared/guessing";
import { TEXT_MAX } from "../shared/limits";
import { roundPhase } from "../shared/rounds";
import { nameKey, parseName, parseReason, parseText } from "../shared/text";
import type { Doc, Id } from "./_generated/dataModel";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import {
  findManager,
  mayManage,
  playerMutation,
  playerQuery,
} from "./functions";
import { fail, requireStatus } from "./lib/fail";
import { replaceImage } from "./lib/images";
import { requireFreeName } from "./lib/names";
import { limitRate } from "./lib/rateLimits";
import { assignmentOf, imageUrl, listPlayers, listRounds } from "./lib/rows";
import { startSession } from "./lib/sessions";
import schema from "./schema";

/** Someone as this player sees them. From the reveal on, who left has no id. */
const person = v.union(
  v.object({
    avatarUrl: v.union(v.null(), v.string()),
    displayName: v.string(),
    id: v.id("players"),
    kind: v.literal("player"),
    name: v.optional(v.string()),
  }),
  v.object({ kind: v.literal("left") })
);

const game = v.object({
  guesses: v.array(
    v.object({ reason: v.string(), roundId: v.id("rounds"), target: person })
  ),
  log: v.union(
    v.null(),
    v.object({
      photoUrl: v.union(v.null(), v.string()),
      text: v.string(),
      updatedAt: v.number(),
    })
  ),
  maxGuessesPerTarget: v.union(v.null(), v.number()),
  mission: v.union(
    v.null(),
    v.object({
      body: v.string(),
      imageUrl: v.union(v.null(), v.string()),
      title: v.string(),
    })
  ),
  /** Everyone else, by display name. Only while the game runs. */
  people: v.array(
    v.object({
      avatarUrl: v.union(v.null(), v.string()),
      displayName: v.string(),
      hasLeft: v.boolean(),
      id: v.id("players"),
    })
  ),
  rounds: v.array(
    v.object({
      endsAt: v.number(),
      id: v.id("rounds"),
      number: v.number(),
      pointsCorrect: v.number(),
      pointsDecoy: v.number(),
      pointsRecognised: v.number(),
      startsAt: v.number(),
    })
  ),
  /** With the real name, so that the angel finds the right person. */
  ward: v.union(v.null(), person),
});

/**
 * A player's own pages. What each state may hold is in docs/DATA-MODEL.md.
 *
 * 🚨 Nothing about their angel, about who guessed them, or about whether their
 * guesses are right is ever here: the reveal alone publishes that.
 */
export const home = playerQuery({
  args: {},
  handler: async (ctx) => {
    const { event, player } = ctx;
    return {
      event: {
        code: event.code,
        description: event.description,
        id: event._id,
        name: event.name,
        status: event.status,
      },
      game:
        event.status === "draft" ? null : await readGame(ctx, event, player),
      me: {
        avatarUrl: await imageUrl(ctx, player.avatarId),
        displayName: player.displayName ?? player.name,
        hasLeft: player.hasLeft,
        id: player._id,
        isOrganizer: player.isOrganizer === true,
        name: player.name,
      },
    };
  },
  returns: v.object({
    event: v.object({
      code: v.string(),
      description: v.string(),
      id: v.id("events"),
      name: v.string(),
      status: schema.tables.events.validator.fields.status,
    }),
    game: v.union(v.null(), game),
    me: v.object({
      avatarUrl: v.union(v.null(), v.string()),
      displayName: v.string(),
      hasLeft: v.boolean(),
      id: v.id("players"),
      isOrganizer: v.boolean(),
      name: v.string(),
    }),
  }),
});

/**
 * For an organizer: a session for the admin pages, apart from the one they play
 * with, so that each can be signed out alone. Null when the browser is already
 * signed in by `adminToken` as someone who manages this event.
 */
export const openAdmin = playerMutation({
  args: { adminToken: v.union(v.null(), v.string()) },
  handler: async (ctx, { adminToken }) => {
    const { event, player } = ctx;
    if (!player.isOrganizer) {
      fail("not-found");
    }
    await limitRate(ctx, "adminWrite", player._id);
    const manager = adminToken && (await findManager(ctx, adminToken));
    return manager && (await mayManage(ctx, manager, event._id))
      ? null
      : await startSession(ctx, { playerId: player._id });
  },
  returns: v.union(v.null(), v.string()),
});

/** One guess per round, changed as often as they like until the round ends. */
export const saveGuess = playerMutation({
  args: {
    reason: v.string(),
    roundId: v.id("rounds"),
    targetId: v.id("players"),
  },
  handler: async (ctx, args) => {
    const { event, player } = ctx;
    requireStatus(event, "active");
    await limitRate(ctx, "guess", player._id);
    if (player.hasLeft) {
      fail("you-left");
    }
    const round = await ctx.db.get("rounds", args.roundId);
    if (round?.eventId !== event._id) {
      return fail("not-found");
    }
    const now = Date.now();
    const phase = roundPhase(round, now);
    if (phase !== "open") {
      fail(phase === "closed" ? "round-closed" : "round-not-open");
    }
    const reason = parseReason(args.reason) ?? fail("invalid-text");

    const mine = await guessesOf(ctx, player._id);
    const present = mine.find((guess) => guess.roundId === round._id);
    const target = await ctx.db.get("players", args.targetId);
    const block =
      target?.eventId === event._id
        ? targetBlock(
            { hasLeft: target.hasLeft, id: target._id },
            {
              guesserId: player._id,
              maxPerTarget: event.maxGuessesPerTarget,
              others: mine.flatMap((guess) =>
                guess.roundId === round._id ? [] : [guess.targetId]
              ),
              present: present?.targetId,
            }
          )
        : "left";
    if (block) {
      fail(block === "limit" ? "target-limit" : "target-unavailable");
    }

    const next = { reason, targetId: args.targetId, updatedAt: now };
    await (present
      ? ctx.db.patch("guesses", present._id, next)
      : ctx.db.insert("guesses", {
          ...next,
          eventId: event._id,
          guesserId: player._id,
          isHidden: false,
          roundId: round._id,
        }));
    return null;
  },
  returns: v.null(),
});

export const saveLog = playerMutation({
  args: { text: v.string() },
  handler: async (ctx, args) => {
    requireStatus(ctx.event, "active");
    await limitRate(ctx, "save", ctx.player._id);
    const text = parseText(args.text, TEXT_MAX.logText) ?? fail("invalid-text");
    const { assignment, log } = await myLog(ctx, ctx.player);
    await writeLog(ctx, assignment, log, { text });
    return null;
  },
  returns: v.null(),
});

export const setLogPhoto = playerMutation({
  args: { bytes: v.union(v.null(), v.bytes()) },
  handler: async (ctx, { bytes }) => {
    requireStatus(ctx.event, "active");
    await limitRate(ctx, "image", ctx.player._id);
    const { assignment, log } = await myLog(ctx, ctx.player);
    const photoId = await replaceImage(ctx, log?.photoId, bytes);
    await writeLog(ctx, assignment, log, { photoId });
    return null;
  },
  returns: v.null(),
});

export const saveDisplayName = playerMutation({
  args: { displayName: v.string() },
  handler: async (ctx, args) => {
    requireStatus(ctx.event, "active");
    await limitRate(ctx, "save", ctx.player._id);
    const displayName = parseName(args.displayName) ?? fail("invalid-text");
    await requireFreeName(ctx, ctx.player, displayName);
    await ctx.db.patch("players", ctx.player._id, {
      displayKey: nameKey(displayName),
      displayName,
    });
    return null;
  },
  returns: v.null(),
});

export const setAvatar = playerMutation({
  args: { bytes: v.union(v.null(), v.bytes()) },
  handler: async (ctx, { bytes }) => {
    requireStatus(ctx.event, "active");
    await limitRate(ctx, "image", ctx.player._id);
    await ctx.db.patch("players", ctx.player._id, {
      avatarId: await replaceImage(ctx, ctx.player.avatarId, bytes),
    });
    return null;
  },
  returns: v.null(),
});

async function readGame(
  ctx: QueryCtx,
  event: Doc<"events">,
  me: Doc<"players">
): Promise<Infer<typeof game>> {
  const [players, rounds, guesses, assignment] = await Promise.all([
    listPlayers(ctx, event._id),
    listRounds(ctx, event._id),
    guessesOf(ctx, me._id),
    assignmentOf(ctx, me._id),
  ]);
  const [mission, log] = await Promise.all([
    assignment?.missionId && ctx.db.get("missions", assignment.missionId),
    assignment && logOf(ctx, assignment._id),
  ]);
  const isRunning = event.status === "active";

  async function show(id: Id<"players">): Promise<Infer<typeof person>> {
    const other = players.find(({ _id }) => _id === id);
    return !other || (other.hasLeft && !isRunning)
      ? { kind: "left" }
      : {
          avatarUrl: await imageUrl(ctx, other.avatarId),
          displayName: other.displayName ?? other.name,
          id,
          kind: "player",
          ...(id === assignment?.wardId ? { name: other.name } : {}),
        };
  }

  const people = await Promise.all(
    (isRunning ? players : [])
      .filter(({ _id }) => _id !== me._id)
      .map(async (other) => ({
        avatarUrl: await imageUrl(ctx, other.avatarId),
        displayName: other.displayName ?? other.name,
        hasLeft: other.hasLeft,
        id: other._id,
      }))
  );

  return {
    guesses: await Promise.all(
      guesses.map(async ({ reason, roundId, targetId }) => ({
        reason,
        roundId,
        target: await show(targetId),
      }))
    ),
    log: log && {
      photoUrl: await imageUrl(ctx, log.photoId),
      text: log.text,
      updatedAt: log.updatedAt,
    },
    maxGuessesPerTarget: event.maxGuessesPerTarget ?? null,
    mission: mission
      ? {
          body: mission.body,
          imageUrl: await imageUrl(ctx, mission.imageId),
          title: mission.title,
        }
      : null,
    people: people.toSorted((a, b) =>
      a.displayName.localeCompare(b.displayName, "zh-Hant")
    ),
    rounds: rounds.map((round) => ({
      endsAt: round.endsAt,
      id: round._id,
      number: round.number,
      pointsCorrect: round.pointsCorrect,
      pointsDecoy: round.pointsDecoy,
      pointsRecognised: round.pointsRecognised,
      startsAt: round.startsAt,
    })),
    ward: assignment?.wardId ? await show(assignment.wardId) : null,
  };
}

function guessesOf(
  ctx: QueryCtx,
  guesserId: Id<"players">
): Promise<Doc<"guesses">[]> {
  return ctx.db
    .query("guesses")
    .withIndex("by_guesser", (q) => q.eq("guesserId", guesserId))
    .collect();
}

function logOf(
  ctx: QueryCtx,
  assignmentId: Id<"assignments">
): Promise<Doc<"adventureLogs"> | null> {
  return ctx.db
    .query("adventureLogs")
    .withIndex("by_assignment", (q) => q.eq("assignmentId", assignmentId))
    .unique();
}

async function myLog(ctx: MutationCtx, me: Doc<"players">) {
  const assignment = (await assignmentOf(ctx, me._id)) ?? fail("wrong-state");
  return { assignment, log: await logOf(ctx, assignment._id) };
}

/** The log belongs to the angel, so a new ward does not take it away. */
async function writeLog(
  ctx: MutationCtx,
  assignment: Doc<"assignments">,
  log: Doc<"adventureLogs"> | null,
  change: { photoId: Id<"_storage"> | undefined } | { text: string }
): Promise<void> {
  const next = { ...change, updatedAt: Date.now() };
  await (log
    ? ctx.db.patch("adventureLogs", log._id, next)
    : ctx.db.insert("adventureLogs", {
        text: "",
        ...next,
        assignmentId: assignment._id,
        eventId: assignment.eventId,
        isHidden: false,
      }));
}
