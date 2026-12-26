import { v } from "convex/values";
import type { Infer } from "convex/values";

import { isCode } from "../shared/ids";
import { LOGIN_MAX_NAMESAKES, TEXT_MAX } from "../shared/limits";
import { nameKey } from "../shared/text";
import type { Doc } from "./_generated/dataModel";
import { mutation, query } from "./_generated/server";
import type { MutationCtx, QueryCtx } from "./_generated/server";
import { guardLogin } from "./lib/loginGuard";
import { decryptPin, hashPin } from "./lib/pins";
import { rateLimiter } from "./lib/rateLimits";
import { endSession, startSession } from "./lib/sessions";

/**
 * Signing in. These are the only public functions without a session.
 *
 * 🚨 A failed login RETURNS. Throwing would undo the count of wrong PINs.
 */

const failure = v.union(
  v.object({
    ok: v.literal(false),
    reason: v.literal("wrong"),
    remaining: v.number(),
  }),
  v.object({
    ok: v.literal(false),
    reason: v.union(v.literal("locked"), v.literal("busy")),
    retryAfterMs: v.number(),
  }),
  v.object({
    ok: v.literal(false),
    reason: v.union(
      v.literal("bad-link"),
      v.literal("closed"),
      /** The name and the PIN are right for people of several events. */
      v.literal("several")
    ),
  })
);

const playerLogin = v.union(
  v.object({
    eventCode: v.string(),
    /** Their own. A phone then knows whose personal link it is signed in by. */
    linkCode: v.string(),
    ok: v.literal(true),
    token: v.string(),
  }),
  failure
);

const adminLogin = v.union(
  v.object({
    ok: v.literal(true),
    /** Set for an organizer: `token` is good for the game as well. */
    player: v.optional(
      v.object({
        eventCode: v.string(),
        eventId: v.id("events"),
        linkCode: v.string(),
      })
    ),
    token: v.string(),
  }),
  failure
);

/** What a link shows before login. Never whose personal link it is. */
export const lookup = query({
  args: {
    code: v.string(),
    kind: v.union(v.literal("event"), v.literal("player")),
  },
  handler: async (ctx, { code, kind }) => {
    const event =
      kind === "event"
        ? await eventByCode(ctx, code)
        : await eventByLink(ctx, code);
    return (
      event && {
        description: event.description,
        isClosed: event.closedAt !== undefined,
        name: event.name,
      }
    );
  },
  returns: v.union(
    v.null(),
    v.object({
      description: v.string(),
      isClosed: v.boolean(),
      name: v.string(),
    })
  ),
});

export const loginByName = mutation({
  args: { eventCode: v.string(), name: v.string(), pin: v.string() },
  handler: async (ctx, args): Promise<Infer<typeof playerLogin>> => {
    const busy = await limitBySource(ctx);
    if (busy) {
      return busy;
    }
    const event = await eventByCode(ctx, args.eventCode);
    if (!event) {
      return { ok: false, reason: "bad-link" };
    }
    if (event.closedAt !== undefined) {
      return { ok: false, reason: "closed" };
    }
    const key = guardName(args.name);
    const player = await playerByName(ctx, event, key);
    if (!player) {
      // Counted like a real account, so that the answer tells nothing.
      const guard = `unknown:${event._id}:${key}`;
      const failed = await guardLogin(ctx, guard, () => Promise.resolve(false));
      return failed ?? { ok: false, reason: "bad-link" };
    }
    return await loginPlayer(ctx, event, player, args.pin);
  },
  returns: playerLogin,
});

/**
 * From the front page, without a link: the PIN tells which event is meant.
 * Its count is its own, so nobody can shut a person out of their link here.
 */
export const loginAtFront = mutation({
  args: { name: v.string(), pin: v.string() },
  handler: async (ctx, args): Promise<Infer<typeof playerLogin>> => {
    const busy = await limitBySource(ctx);
    if (busy) {
      return busy;
    }
    const key = guardName(args.name);
    const namesakes = await playersNamed(ctx, key);
    let found: Doc<"players">[] = [];
    const failed = await guardLogin(
      ctx,
      `front:${key}`,
      async () => {
        found = await withPin(namesakes, args.pin);
        return found.length > 0;
      },
      { isGrowing: true, isKept: () => !isEveryNamesake(found, namesakes, key) }
    );
    if (failed) {
      return failed;
    }
    const events = await Promise.all(
      found.map((player) => ctx.db.get("events", player.eventId))
    );
    const open = found.flatMap((player, index) => {
      const event = events[index];
      return event && event.closedAt === undefined ? [{ event, player }] : [];
    });
    const [only] = open;
    if (!only) {
      return { ok: false, reason: "closed" };
    }
    return open.length === 1
      ? await startPlayer(ctx, only.event, only.player)
      : { ok: false, reason: "several" };
  },
  returns: playerLogin,
});

export const loginByLink = mutation({
  args: { linkCode: v.string(), pin: v.string() },
  handler: async (ctx, args): Promise<Infer<typeof playerLogin>> => {
    const busy = await limitBySource(ctx);
    if (busy) {
      return busy;
    }
    const player = await playerByLink(ctx, args.linkCode);
    const event = player && (await ctx.db.get("events", player.eventId));
    if (!player || !event) {
      return { ok: false, reason: "bad-link" };
    }
    return event.closedAt === undefined
      ? await loginPlayer(ctx, event, player, args.pin)
      : { ok: false, reason: "closed" };
  },
  returns: playerLogin,
});

/** A backend account, or an organizer as the player they are. */
export const loginAdmin = mutation({
  args: { name: v.string(), pin: v.string() },
  handler: async (ctx, args): Promise<Infer<typeof adminLogin>> => {
    const busy = await limitBySource(ctx);
    if (busy) {
      return busy;
    }
    const key = guardName(args.name);
    const admin = await ctx.db
      .query("admins")
      .withIndex("by_name_key", (q) => q.eq("nameKey", key))
      .unique();
    // Disabled, or no such name: counted and refused like a wrong PIN.
    const account = admin?.disabledAt === undefined ? admin : null;
    const namesakes = await playersNamed(ctx, key);
    const organizers = namesakes.filter(({ isOrganizer }) => isOrganizer);
    let isAccount = false;
    let found: Doc<"players">[] = [];
    const failed = await guardLogin(
      ctx,
      `admin:${key}`,
      async () => {
        isAccount =
          account !== null &&
          (await hashPin(args.pin, account.pinSalt)) === account.pinHash;
        found = isAccount ? [] : await withPin(organizers, args.pin);
        return isAccount || found.length > 0;
      },
      // The same for every name, or it would tell which ones are accounts.
      {
        isGrowing: true,
        isKept: () => !(isAccount || isEveryNamesake(found, organizers, key)),
      }
    );
    if (failed) {
      return failed;
    }
    if (isAccount && account) {
      const token = await startSession(ctx, { adminId: account._id });
      return { ok: true, token };
    }
    const [player] = found;
    const event = player && (await ctx.db.get("events", player.eventId));
    if (!player || !event) {
      return { ok: false, reason: "bad-link" };
    }
    if (found.length > 1) {
      return { ok: false, reason: "several" };
    }
    // Also into a closed event: only its managers can open it again.
    const { eventCode, linkCode, token } = await startPlayer(
      ctx,
      event,
      player
    );
    return {
      ok: true,
      player: { eventCode, eventId: event._id, linkCode },
      token,
    };
  },
  returns: adminLogin,
});

/** Ends this session only. Signing out twice is not an error. */
export const logout = mutation({
  args: { token: v.string() },
  handler: async (ctx, { token }) => {
    await endSession(ctx, token);
    return null;
  },
  returns: v.null(),
});

/** The server's time: a phone's own clock may be wrong. */
export const clock = mutation({
  args: {},
  handler: () => Date.now(),
  returns: v.number(),
});

async function loginPlayer(
  ctx: MutationCtx,
  event: Doc<"events">,
  player: Doc<"players">,
  pin: string
): Promise<Infer<typeof playerLogin>> {
  const failed = await guardLogin(
    ctx,
    `player:${player._id}`,
    async () => (await decryptPin(player.pinCipher)) === pin
  );
  return failed ?? (await startPlayer(ctx, event, player));
}

async function startPlayer(
  ctx: MutationCtx,
  event: Doc<"events">,
  player: Doc<"players">
) {
  return {
    eventCode: event.code,
    linkCode: player.linkCode,
    ok: true as const,
    token: await startSession(ctx, { playerId: player._id }),
  };
}

async function limitBySource(ctx: MutationCtx) {
  const { ip } = await ctx.meta.getRequestMetadata();
  const status = await rateLimiter.limit(ctx, "login", {
    key: ip ?? "unknown",
  });
  return status.ok
    ? null
    : ({ ok: false, reason: "busy", retryAfterMs: status.retryAfter } as const);
}

/** A name as a key. Cut, because a key must not grow with what is typed. */
function guardName(name: string): string {
  return nameKey(name.slice(0, TEXT_MAX.name * 4));
}

async function eventByCode(ctx: QueryCtx, code: string) {
  return isCode(code)
    ? await ctx.db
        .query("events")
        .withIndex("by_code", (q) => q.eq("code", code))
        .unique()
    : null;
}

async function eventByLink(ctx: QueryCtx, code: string) {
  const player = await playerByLink(ctx, code);
  return player && (await ctx.db.get("events", player.eventId));
}

async function playerByLink(ctx: QueryCtx, code: string) {
  return isCode(code)
    ? await ctx.db
        .query("players")
        .withIndex("by_link_code", (q) => q.eq("linkCode", code))
        .unique()
    : null;
}

/** By real name or by display name; no two people of an event share either. */
async function playerByName(ctx: QueryCtx, event: Doc<"events">, key: string) {
  const players = await ctx.db
    .query("players")
    .withIndex("by_event", (q) => q.eq("eventId", event._id))
    .collect();
  return players.find((p) => p.nameKey === key || p.displayKey === key);
}

/** Of every event, by real name or by display name, the latest first. */
async function playersNamed(
  ctx: QueryCtx,
  key: string
): Promise<Doc<"players">[]> {
  const [byName, byDisplayName] = await Promise.all([
    ctx.db
      .query("players")
      .withIndex("by_name_key", (q) => q.eq("nameKey", key))
      .order("desc")
      .take(LOGIN_MAX_NAMESAKES),
    ctx.db
      .query("players")
      .withIndex("by_display_key", (q) => q.eq("displayKey", key))
      .order("desc")
      .take(LOGIN_MAX_NAMESAKES),
  ]);
  return [
    ...byName,
    ...byDisplayName.filter(({ nameKey: real }) => real !== key),
  ];
}

async function withPin(
  players: readonly Doc<"players">[],
  pin: string
): Promise<Doc<"players">[]> {
  const pins = await Promise.all(
    players.map((player) => decryptPin(player.pinCipher))
  );
  return players.filter((_, index) => pins[index] === pin);
}

/**
 * Whether a right PIN may clear the count of wrong ones for this name: only
 * when it is right for everyone who really has the name. Someone who took it
 * for display, or has it too in another event, would clear the count again and
 * again with their own PIN, and so go on guessing at the other's.
 */
function isEveryNamesake(
  found: readonly Doc<"players">[],
  asked: readonly Doc<"players">[],
  key: string
): boolean {
  const real = asked.filter((player) => player.nameKey === key);
  return real.length > 0 && real.every((player) => found.includes(player));
}
