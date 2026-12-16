import { v } from "convex/values";
import type { Infer } from "convex/values";

import { isCode } from "../shared/ids";
import { TEXT_MAX } from "../shared/limits";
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
    reason: v.union(v.literal("bad-link"), v.literal("closed")),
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
  v.object({ ok: v.literal(true), token: v.string() }),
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
    const failed = await guardLogin(
      ctx,
      `admin:${key}`,
      async () =>
        account !== null &&
        (await hashPin(args.pin, account.pinSalt)) === account.pinHash
    );
    if (failed || !account) {
      return failed ?? { ok: false, reason: "bad-link" };
    }
    const token = await startSession(ctx, { adminId: account._id });
    return { ok: true, token };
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
  if (failed) {
    return failed;
  }
  const token = await startSession(ctx, { playerId: player._id });
  return {
    eventCode: event.code,
    linkCode: player.linkCode,
    ok: true,
    token,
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
