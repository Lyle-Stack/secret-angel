import { v } from "convex/values";

import { MIN_PLAYERS } from "../../shared/limits";
import { withoutPerson } from "../../shared/pairing";
import { keysOf, rosterProblems } from "../../shared/roster";
import type { RosterRow } from "../../shared/roster";
import { nameKey, parseName } from "../../shared/text";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { adminMutation } from "../functions";
import { newLinkCode } from "../lib/codes";
import { deleteLog, deletePlayer } from "../lib/deletion";
import { fail, requireStatus } from "../lib/fail";
import { forgetGuard } from "../lib/loginGuard";
import { requireFreeName } from "../lib/names";
import { decryptPin, encryptPin, newPin } from "../lib/pins";
import { listAssignments, listPlayers, pairingOf, TRACK } from "../lib/rows";
import { endSessions } from "../lib/sessions";

/** All the rows or none: with one bad row, nothing is written. */
export const importRows = adminMutation({
  args: {
    rows: v.array(
      v.object({ displayName: v.optional(v.string()), name: v.string() })
    ),
  },
  handler: async (ctx, { rows }) => {
    requireStatus(ctx.event, "draft");
    const present = await listPlayers(ctx, ctx.event._id);
    const problems = rosterProblems(rows, present);
    for (const [index, row] of rows.entries()) {
      if (!problems.has(index) && (await isAdminName(ctx, row))) {
        problems.set(index, "reserved");
      }
    }
    if (problems.size > 0) {
      return {
        added: 0,
        problems: [...problems].map(([index, problem]) => ({ index, problem })),
      };
    }

    const pins = await pinsInUse(present);
    for (const row of rows) {
      const pin = newPin(pins);
      pins.add(pin);
      const angelId = await ctx.db.insert("players", {
        ...namesOf(row),
        countsInScore: true,
        eventId: ctx.event._id,
        hasLeft: false,
        linkCode: await newLinkCode(ctx),
        pinCipher: await encryptPin(pin),
      });
      await ctx.db.insert("assignments", {
        angelId,
        eventId: ctx.event._id,
        track: TRACK,
      });
    }
    await outdatePairing(ctx, ctx.event);
    return { added: rows.length, problems: [] };
  },
  returns: v.object({
    added: v.number(),
    problems: v.array(
      v.object({
        index: v.number(),
        problem: v.union(
          v.literal("comma"),
          v.literal("duplicate"),
          v.literal("invalid"),
          v.literal("over-limit"),
          v.literal("reserved")
        ),
      })
    ),
  }),
});

export const rename = adminMutation({
  args: { name: v.string(), playerId: v.id("players") },
  handler: async (ctx, args) => {
    requireStatus(ctx.event, "draft", "active");
    const player = await requirePlayer(ctx, ctx.event, args.playerId);
    const name = parseName(args.name) ?? fail("invalid-text");
    await requireFreeName(ctx, player, name);
    if (await isAdminName(ctx, { name })) {
      fail("name-taken");
    }
    await ctx.db.patch("players", player._id, { name, nameKey: nameKey(name) });
    return null;
  },
  returns: v.null(),
});

/**
 * A new PIN, for who forgot theirs. Signs them out everywhere, and opens their
 * link if it was locked. The front page's count stays: it belongs to the name,
 * which others can have too.
 */
export const resetPin = adminMutation({
  args: { playerId: v.id("players") },
  handler: async (ctx, { playerId }) => {
    await requirePlayer(ctx, ctx.event, playerId);
    const pins = await pinsInUse(await listPlayers(ctx, ctx.event._id));
    await ctx.db.patch("players", playerId, {
      pinChangedAt: Date.now(),
      pinCipher: await encryptPin(newPin(pins)),
    });
    await endSessions(ctx, { playerId });
    await forgetGuard(ctx, `player:${playerId}`);
    return null;
  },
  returns: v.null(),
});

/**
 * Everyone's link code and PIN. A mutation, so that they are read when asked
 * for and do not stay in a live query.
 */
export const credentials = adminMutation({
  args: {},
  handler: async (ctx) => {
    const players = await listPlayers(ctx, ctx.event._id);
    return await Promise.all(
      players.map(async ({ _id, linkCode, name, pinChangedAt, pinCipher }) => ({
        linkCode,
        name,
        pin: await decryptPin(pinCipher),
        pinChangedAt: pinChangedAt ?? null,
        playerId: _id,
      }))
    );
  },
  returns: v.array(
    v.object({
      linkCode: v.string(),
      name: v.string(),
      /** `null`: made with a PIN_KEY that is gone. Only a new one helps. */
      pin: v.union(v.null(), v.string()),
      pinChangedAt: v.union(v.null(), v.number()),
      playerId: v.id("players"),
    })
  ),
});

/**
 * Before the start anyone. While the game runs only who has guessed nobody and
 * whom nobody has guessed; the two they leave behind are paired up again. For
 * everyone else there is 「已離開」.
 */
export const remove = adminMutation({
  args: { playerId: v.id("players") },
  handler: async (ctx, { playerId }) => {
    requireStatus(ctx.event, "draft", "active");
    const player = await requirePlayer(ctx, ctx.event, playerId);
    const isRunning = ctx.event.status === "active";
    if (isRunning) {
      await requireRemovable(ctx, player);
    }
    const assignments = await listAssignments(ctx, ctx.event._id);
    const pairing = pairingOf(assignments);
    const next = isRunning
      ? (withoutPerson(pairing, playerId) ?? fail("pairing-impossible"))
      : pairing;
    for (const { _id, angelId } of assignments) {
      if (angelId === playerId) {
        for (const log of await logsOf(ctx, _id)) {
          await deleteLog(ctx, log);
        }
        await ctx.db.delete("assignments", _id);
        continue;
      }
      const ward = next.get(angelId);
      await ctx.db.patch("assignments", _id, {
        wardId: ward === playerId ? undefined : ward,
      });
    }
    await deletePlayer(ctx, player);
    await outdatePairing(ctx, ctx.event);
    return null;
  },
  returns: v.null(),
});

/**
 * The two switches of SPEC section 6. From the reveal on, what counts may not
 * change, because it would change how many steps there are.
 */
export const setLeft = adminMutation({
  args: {
    countsInScore: v.boolean(),
    hasLeft: v.boolean(),
    playerId: v.id("players"),
  },
  handler: async (ctx, { countsInScore, hasLeft, playerId }) => {
    requireStatus(ctx.event, "active", "reveal", "finished");
    const player = await requirePlayer(ctx, ctx.event, playerId);
    const next = { countsInScore: !hasLeft || countsInScore, hasLeft };
    if (
      ctx.event.status !== "active" &&
      next.countsInScore !== player.countsInScore
    ) {
      fail("wrong-state");
    }
    await ctx.db.patch("players", playerId, next);
    return null;
  },
  returns: v.null(),
});

function namesOf(row: RosterRow) {
  const name = parseName(row.name) ?? fail("invalid-text");
  const names = { name, nameKey: nameKey(name) };
  if (row.displayName === undefined) {
    return names;
  }
  const displayName = parseName(row.displayName) ?? fail("invalid-text");
  return { ...names, displayKey: nameKey(displayName), displayName };
}

/** An id from another event is answered like one that does not exist. */
async function requirePlayer(
  ctx: MutationCtx,
  event: Doc<"events">,
  playerId: Id<"players">
): Promise<Doc<"players">> {
  const player = await ctx.db.get("players", playerId);
  return player?.eventId === event._id ? player : fail("not-found");
}

async function requireRemovable(
  ctx: MutationCtx,
  player: Doc<"players">
): Promise<void> {
  const [made, received, players] = await Promise.all([
    ctx.db
      .query("guesses")
      .withIndex("by_guesser", (q) => q.eq("guesserId", player._id))
      .first(),
    ctx.db
      .query("guesses")
      .withIndex("by_target", (q) => q.eq("targetId", player._id))
      .first(),
    listPlayers(ctx, player.eventId),
  ]);
  if (made || received) {
    fail("has-guesses");
  }
  if (players.length <= MIN_PLAYERS) {
    fail("too-few-players");
  }
}

function logsOf(
  ctx: MutationCtx,
  assignmentId: Id<"assignments">
): Promise<Doc<"adventureLogs">[]> {
  return ctx.db
    .query("adventureLogs")
    .withIndex("by_assignment", (q) => q.eq("assignmentId", assignmentId))
    .collect();
}

async function pinsInUse(
  players: readonly Doc<"players">[]
): Promise<Set<string>> {
  const pins = await Promise.all(
    players.map(({ pinCipher }) => decryptPin(pinCipher))
  );
  return new Set(pins.filter((pin) => pin !== null));
}

/** Everyone knows the players' names, so an admin may not sign in by one. */
async function isAdminName(ctx: MutationCtx, row: RosterRow): Promise<boolean> {
  const admins = await Promise.all(
    [...keysOf(row)].map((key) =>
      ctx.db
        .query("admins")
        .withIndex("by_name_key", (q) => q.eq("nameKey", key))
        .first()
    )
  );
  return admins.some((admin) => admin !== null);
}

/** Who is there changed, so a pairing drawn up before must not be saved. */
async function outdatePairing(ctx: MutationCtx, event: Doc<"events">) {
  await ctx.db.patch("events", event._id, {
    pairingVersion: event.pairingVersion + 1,
  });
}
