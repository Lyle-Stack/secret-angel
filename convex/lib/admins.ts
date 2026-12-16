import type { Doc } from "../_generated/dataModel";
import type { QueryCtx } from "../_generated/server";
import { hashPin, isPin, newSalt } from "./pins";

export async function sealPin(
  pin: string
): Promise<{ pinHash: string; pinSalt: string }> {
  if (!isPin(pin)) {
    throw new Error("The PIN must be 4 digits");
  }
  const pinSalt = newSalt();
  return { pinHash: await hashPin(pin, pinSalt), pinSalt };
}

export function adminByKey(
  ctx: QueryCtx,
  key: string
): Promise<Doc<"admins"> | null> {
  return ctx.db
    .query("admins")
    .withIndex("by_name_key", (q) => q.eq("nameKey", key))
    .unique();
}

/** Players know each other's names, so an admin's may not be one of them. */
export async function isOnAnyRoster(
  ctx: QueryCtx,
  key: string
): Promise<boolean> {
  const [byName, byDisplayName] = await Promise.all([
    ctx.db
      .query("players")
      .withIndex("by_name_key", (q) => q.eq("nameKey", key))
      .first(),
    ctx.db
      .query("players")
      .withIndex("by_display_key", (q) => q.eq("displayKey", key))
      .first(),
  ]);
  return byName !== null || byDisplayName !== null;
}
