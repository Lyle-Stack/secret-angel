import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx, QueryCtx } from "../_generated/server";
import { toHex, utf8 } from "./bytes";

type Owner = { adminId: Id<"admins"> } | { playerId: Id<"players"> };

/** Starts a session that never expires. Only the browser holds the token. */
export async function startSession(
  ctx: MutationCtx,
  owner: Owner
): Promise<string> {
  const token = toHex(crypto.getRandomValues(new Uint8Array(32)));
  await ctx.db.insert("sessions", {
    ...owner,
    tokenHash: await hashToken(token),
  });
  return token;
}

export async function findSession(
  ctx: QueryCtx,
  token: string
): Promise<Doc<"sessions"> | null> {
  const tokenHash = await hashToken(token);
  return await ctx.db
    .query("sessions")
    .withIndex("by_token", (q) => q.eq("tokenHash", tokenHash))
    .unique();
}

export async function endSession(
  ctx: MutationCtx,
  token: string
): Promise<void> {
  const session = await findSession(ctx, token);
  if (session) {
    await ctx.db.delete("sessions", session._id);
  }
}

/** Signs a person out everywhere: a new PIN, a disabled admin, a deletion. */
export async function endSessions(
  ctx: MutationCtx,
  owner: Owner
): Promise<void> {
  const sessions =
    "adminId" in owner
      ? ctx.db
          .query("sessions")
          .withIndex("by_admin", (q) => q.eq("adminId", owner.adminId))
      : ctx.db
          .query("sessions")
          .withIndex("by_player", (q) => q.eq("playerId", owner.playerId));
  for await (const session of sessions) {
    await ctx.db.delete("sessions", session._id);
  }
}

async function hashToken(token: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", utf8(token));
  return toHex(new Uint8Array(digest));
}
