import { v } from "convex/values";

import { MAX_LISTED_EVENTS, TEXT_MAX } from "../../shared/limits";
import { pairingProblems, ringsOf } from "../../shared/pairing";
import { startProblems } from "../../shared/start";
import { parseText } from "../../shared/text";
import type { Doc, Id } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import type { Manager } from "../functions";
import {
  accountQuery,
  adminMutation,
  adminQuery,
  superMutation,
} from "../functions";
import { newEventCode } from "../lib/codes";
import { deleteEvent } from "../lib/deletion";
import { fail, requireStatus } from "../lib/fail";
import {
  imageUrl,
  listAssignments,
  listGuesses,
  listMissions,
  listPlayers,
  listRounds,
  pairingOf,
} from "../lib/rows";
import schema from "../schema";

const { status } = schema.tables.events.validator.fields;

/** The first page after signing in. Newest event first. */
export const list = accountQuery({
  args: {},
  handler: async (ctx) => {
    const events = await managedEvents(ctx, ctx.admin);
    return {
      admin: { name: ctx.admin.name, role: ctx.admin.role },
      events: await Promise.all(
        events.map(async (event) => {
          const [accounts, players, rounds] = await Promise.all([
            adminNames(ctx, event._id),
            listPlayers(ctx, event._id),
            listRounds(ctx, event._id),
          ]);
          return {
            admins: [
              ...accounts,
              ...players.filter((p) => p.isOrganizer).map((p) => p.name),
            ],
            id: event._id,
            isClosed: event.closedAt !== undefined,
            name: event.name,
            players: players.length,
            rounds: rounds.length,
            status: event.status,
          };
        })
      ),
    };
  },
  returns: v.object({
    admin: v.object({
      name: v.string(),
      role: schema.tables.admins.validator.fields.role,
    }),
    events: v.array(
      v.object({
        /** The event admins it is assigned to, and its organizers. Super admins manage them all. */
        admins: v.array(v.string()),
        id: v.id("events"),
        isClosed: v.boolean(),
        name: v.string(),
        players: v.number(),
        rounds: v.number(),
        status,
      })
    ),
  }),
});

export const create = superMutation({
  args: { description: v.string(), name: v.string() },
  handler: async (ctx, args) =>
    await ctx.db.insert("events", {
      ...parseDetails(args),
      code: await newEventCode(ctx),
      pairingVersion: 0,
      status: "draft",
    }),
  returns: v.id("events"),
});

export const update = adminMutation({
  args: { description: v.string(), name: v.string() },
  handler: async (ctx, args) => {
    requireStatus(ctx.event, "draft", "active", "reveal");
    await ctx.db.patch("events", ctx.event._id, parseDetails(args));
    return null;
  },
  returns: v.null(),
});

/**
 * After the results are out: shuts the players out, or lets them in again.
 * The admins go on seeing everything.
 */
export const setClosed = adminMutation({
  args: { isClosed: v.boolean() },
  handler: async (ctx, { isClosed }) => {
    requireStatus(ctx.event, "finished");
    await ctx.db.patch("events", ctx.event._id, {
      closedAt: isClosed ? Date.now() : undefined,
    });
    return null;
  },
  returns: v.null(),
});

/**
 * Deletes an event for good, with all its texts and pictures. `name` is what
 * the admin typed, so that it is never the wrong one of two.
 */
export const remove = superMutation({
  args: { eventId: v.id("events"), name: v.string() },
  handler: async (ctx, { eventId, name }) => {
    const event = (await ctx.db.get("events", eventId)) ?? fail("not-found");
    if (name.trim() !== event.name) {
      fail("name-mismatch");
    }
    await deleteEvent(ctx, eventId);
    return null;
  },
  returns: v.null(),
});

/**
 * All that an event's admin pages read.
 *
 * 🚨 The organizer plays too. Without `showAnswers` nothing here may tell who
 * guards whom, who has which card or who was guessed, not even by counting.
 */
export const get = adminQuery({
  args: { showAnswers: v.boolean() },
  handler: async (ctx, { showAnswers }) => {
    const { event } = ctx;
    const [players, missions, rounds, assignments, guesses] = await Promise.all(
      [
        listPlayers(ctx, event._id),
        listMissions(ctx, event._id),
        listRounds(ctx, event._id),
        listAssignments(ctx, event._id),
        listGuesses(ctx, event._id),
      ]
    );
    const ids = players.map(({ _id }) => _id);
    const pairing = pairingOf(assignments);
    const { mutual, withoutWard } = pairingProblems(ids, pairing);
    const isClosed = withoutWard.length === 0 && mutual.length === 0;

    return {
      answers: showAnswers
        ? assignments.map(({ angelId, missionId, wardId }) => ({
            angelId,
            missionId: missionId ?? null,
            wardId: wardId ?? null,
          }))
        : null,
      event: {
        code: event.code,
        description: event.description,
        id: event._id,
        isClosed: event.closedAt !== undefined,
        maxGuessesPerTarget: event.maxGuessesPerTarget ?? null,
        name: event.name,
        status: event.status,
      },
      hasGuesses: guesses.length > 0,
      hasOtherEvents: await hasOtherEvents(ctx, ctx.admin),
      missions: await Promise.all(
        missions.map(async (mission) => ({
          body: mission.body,
          id: mission._id,
          imageUrl: await imageUrl(ctx, mission.imageId),
          title: mission.title,
          usedBy: assignments.filter((a) => a.missionId === mission._id).length,
        }))
      ),
      pairing: {
        mutual: mutual.length,
        rings: isClosed ? ringsOf(ids, pairing).map((ring) => ring.length) : [],
        version: event.pairingVersion,
        withoutMission: assignments.filter((a) => !a.missionId).length,
        withoutWard: withoutWard.length,
      },
      players: await Promise.all(
        players.map(async (player) => ({
          avatarUrl: await imageUrl(ctx, player.avatarId),
          countsInScore: player.countsInScore,
          displayName: player.displayName ?? null,
          hasLeft: player.hasLeft,
          id: player._id,
          isOrganizer: player.isOrganizer === true,
          name: player.name,
          pinChangedAt: player.pinChangedAt ?? null,
          relatedGuesses: player.hasLeft
            ? guesses.filter(
                (g) => g.guesserId === player._id || g.targetId === player._id
              ).length
            : null,
        }))
      ),
      rounds: rounds.map((round) => ({
        endsAt: round.endsAt,
        guessedBy: guesses
          .filter((guess) => guess.roundId === round._id)
          .map((guess) => guess.guesserId)
          .toSorted(),
        id: round._id,
        number: round.number,
        pointsCorrect: round.pointsCorrect,
        pointsDecoy: round.pointsDecoy,
        pointsRecognised: round.pointsRecognised,
        startsAt: round.startsAt,
      })),
    };
  },
  returns: v.object({
    answers: v.union(
      v.null(),
      v.array(
        v.object({
          angelId: v.id("players"),
          missionId: v.union(v.null(), v.id("missions")),
          wardId: v.union(v.null(), v.id("players")),
        })
      )
    ),
    event: v.object({
      code: v.string(),
      description: v.string(),
      id: v.id("events"),
      isClosed: v.boolean(),
      maxGuessesPerTarget: v.union(v.null(), v.number()),
      name: v.string(),
      status,
    }),
    hasGuesses: v.boolean(),
    /** Whether this manager has a list of events to go back to. */
    hasOtherEvents: v.boolean(),
    missions: v.array(
      v.object({
        body: v.string(),
        id: v.id("missions"),
        imageUrl: v.union(v.null(), v.string()),
        title: v.string(),
        usedBy: v.number(),
      })
    ),
    pairing: v.object({
      mutual: v.number(),
      /** How many people each ring holds. Empty until every ring is closed. */
      rings: v.array(v.number()),
      version: v.number(),
      withoutMission: v.number(),
      withoutWard: v.number(),
    }),
    players: v.array(
      v.object({
        avatarUrl: v.union(v.null(), v.string()),
        countsInScore: v.boolean(),
        displayName: v.union(v.null(), v.string()),
        hasLeft: v.boolean(),
        id: v.id("players"),
        isOrganizer: v.boolean(),
        name: v.string(),
        /** Changes with each new PIN; `null` for the first. */
        pinChangedAt: v.union(v.null(), v.number()),
        /**
         * Guesses by and about this person: what leaving the score drops.
         * Only for who left, since it tells how often they were guessed.
         */
        relatedGuesses: v.union(v.null(), v.number()),
      })
    ),
    rounds: v.array(
      v.object({
        endsAt: v.number(),
        guessedBy: v.array(v.id("players")),
        id: v.id("rounds"),
        number: v.number(),
        pointsCorrect: v.number(),
        pointsDecoy: v.number(),
        pointsRecognised: v.number(),
        startsAt: v.number(),
      })
    ),
  }),
});

/** Starts the game, or answers everything that is still missing. */
export const start = adminMutation({
  args: {},
  handler: async (ctx) => {
    requireStatus(ctx.event, "draft");
    const [players, rounds, assignments] = await Promise.all([
      listPlayers(ctx, ctx.event._id),
      listRounds(ctx, ctx.event._id),
      listAssignments(ctx, ctx.event._id),
    ]);
    const missing = startProblems({
      now: Date.now(),
      pairing: pairingOf(assignments),
      playerIds: players.map(({ _id }) => _id),
      rounds,
      withMission: new Set(
        assignments.flatMap((a) => (a.missionId ? [a.angelId] : []))
      ),
    });
    if (missing.length === 0) {
      await ctx.db.patch("events", ctx.event._id, { status: "active" });
    }
    return { missing };
  },
  returns: v.object({
    missing: v.array(
      v.object({
        count: v.number(),
        kind: v.union(
          v.literal("mission"),
          v.literal("mutual"),
          v.literal("players"),
          v.literal("points"),
          v.literal("rounds"),
          v.literal("rounds-over"),
          v.literal("ward")
        ),
      })
    ),
  }),
});

function parseDetails(args: { description: string; name: string }) {
  return {
    description:
      parseText(args.description, TEXT_MAX.eventDescription) ??
      fail("invalid-text"),
    name:
      parseText(args.name, TEXT_MAX.eventName, { required: true }) ??
      fail("invalid-text"),
  };
}

async function adminNames(
  ctx: QueryCtx,
  eventId: Id<"events">
): Promise<string[]> {
  const links = await ctx.db
    .query("eventAdmins")
    .withIndex("by_event", (q) => q.eq("eventId", eventId))
    .collect();
  const admins = await Promise.all(
    links.map(({ adminId }) => ctx.db.get("admins", adminId))
  );
  return admins.flatMap((admin) =>
    admin && admin.disabledAt === undefined ? [admin.name] : []
  );
}

async function managedEvents(
  ctx: QueryCtx,
  manager: Manager
): Promise<Doc<"events">[]> {
  if (manager.role === "super") {
    return await ctx.db.query("events").order("desc").take(MAX_LISTED_EVENTS);
  }
  if (manager.eventId !== null) {
    const event = await ctx.db.get("events", manager.eventId);
    return event ? [event] : [];
  }
  const links = await ctx.db
    .query("eventAdmins")
    .withIndex("by_admin", (q) => q.eq("adminId", manager.id as Id<"admins">))
    .order("desc")
    .take(MAX_LISTED_EVENTS);
  const events = await Promise.all(
    links.map(({ eventId }) => ctx.db.get("events", eventId))
  );
  return events.filter((event) => event !== null);
}

/** The super admin always does: the list is where events are made. */
async function hasOtherEvents(
  ctx: QueryCtx,
  manager: Manager
): Promise<boolean> {
  if (manager.role === "super" || manager.eventId !== null) {
    return manager.role === "super";
  }
  const links = await ctx.db
    .query("eventAdmins")
    .withIndex("by_admin", (q) => q.eq("adminId", manager.id as Id<"admins">))
    .take(2);
  return links.length > 1;
}
