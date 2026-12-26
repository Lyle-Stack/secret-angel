import {
  LOGIN_LOCK_MS,
  LOGIN_LOCKS_MS,
  LOGIN_MAX_FAILS,
} from "../../shared/limits";
import type { MutationCtx } from "../_generated/server";

export type LoginFailure =
  | { ok: false; reason: "locked"; retryAfterMs: number }
  | { ok: false; reason: "wrong"; remaining: number };

/**
 * Counts wrong PINs for one account: the fifth locks it for a minute, or for
 * longer each time when `isGrowing`. Answers why the login fails, or `null`
 * when the PIN is right, which forgets the count unless `isKept` then says so.
 *
 * 🚨 The answer is RETURNED and the caller must return it too. Throwing undoes
 * the whole mutation, this count included, and nothing would ever lock.
 */
export async function guardLogin(
  ctx: MutationCtx,
  key: string,
  isPinRight: () => Promise<boolean>,
  {
    isGrowing = false,
    isKept = () => false,
  }: { isGrowing?: boolean; isKept?: () => boolean } = {}
): Promise<LoginFailure | null> {
  const guard = await ctx.db
    .query("loginGuards")
    .withIndex("by_key", (q) => q.eq("key", key))
    .unique();
  const now = Date.now();

  // While locked even the right PIN is refused, and the lock is not extended.
  if (guard && guard.lockedUntil > now) {
    return {
      ok: false,
      reason: "locked",
      retryAfterMs: guard.lockedUntil - now,
    };
  }

  if (await isPinRight()) {
    if (guard && !isKept()) {
      await ctx.db.delete("loginGuards", guard._id);
    }
    return null;
  }

  const fails = (guard?.fails ?? 0) + 1;
  const isLocked = fails >= LOGIN_MAX_FAILS;
  const locks = guard?.locks ?? 0;
  const lockMs = isGrowing ? lockAfter(locks) : LOGIN_LOCK_MS;
  const next = {
    fails: isLocked ? 0 : fails,
    key,
    lockedUntil: isLocked ? now + lockMs : 0,
    ...(isGrowing ? { locks: isLocked ? locks + 1 : locks } : {}),
  };
  await (guard
    ? ctx.db.replace("loginGuards", guard._id, next)
    : ctx.db.insert("loginGuards", next));
  return isLocked
    ? { ok: false, reason: "locked", retryAfterMs: lockMs }
    : { ok: false, reason: "wrong", remaining: LOGIN_MAX_FAILS - fails };
}

/** A new PIN starts with a clean count: a lock was for guessing at the old. */
export async function forgetGuard(
  ctx: MutationCtx,
  key: string
): Promise<void> {
  const guard = await ctx.db
    .query("loginGuards")
    .withIndex("by_key", (q) => q.eq("key", key))
    .unique();
  if (guard) {
    await ctx.db.delete("loginGuards", guard._id);
  }
}

function lockAfter(locks: number): number {
  const last = LOGIN_LOCKS_MS.length - 1;
  return LOGIN_LOCKS_MS[Math.min(locks, last)] ?? LOGIN_LOCK_MS;
}
