import { LOGIN_LOCK_MS, LOGIN_MAX_FAILS } from "../../shared/limits";
import type { MutationCtx } from "../_generated/server";

export type LoginFailure =
  | { ok: false; reason: "locked"; retryAfterMs: number }
  | { ok: false; reason: "wrong"; remaining: number };

/**
 * Counts wrong PINs for one account: the fifth locks it for a minute. Answers
 * why the login fails, or `null` when the PIN is right.
 *
 * 🚨 The answer is RETURNED and the caller must return it too. Throwing undoes
 * the whole mutation, this count included, and nothing would ever lock.
 */
export async function guardLogin(
  ctx: MutationCtx,
  key: string,
  isPinRight: () => Promise<boolean>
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
    if (guard) {
      await ctx.db.delete("loginGuards", guard._id);
    }
    return null;
  }

  const fails = (guard?.fails ?? 0) + 1;
  const isLocked = fails >= LOGIN_MAX_FAILS;
  const next = {
    fails: isLocked ? 0 : fails,
    key,
    lockedUntil: isLocked ? now + LOGIN_LOCK_MS : 0,
  };
  await (guard
    ? ctx.db.replace("loginGuards", guard._id, next)
    : ctx.db.insert("loginGuards", next));
  return isLocked
    ? { ok: false, reason: "locked", retryAfterMs: LOGIN_LOCK_MS }
    : { ok: false, reason: "wrong", remaining: LOGIN_MAX_FAILS - fails };
}
