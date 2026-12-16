import { v } from "convex/values";

import { nameKey, parseName } from "../shared/text";
import { internalMutation } from "./_generated/server";
import type { MutationCtx } from "./_generated/server";
import { hashPin, isPin, newSalt } from "./lib/pins";
import { endSessions } from "./lib/sessions";

/** Run by the developer, from the command line or the Convex dashboard. */

export const createSuperAdmin = internalMutation({
  args: { name: v.string(), pin: v.string() },
  handler: async (ctx, args) => {
    const name = parseName(args.name);
    if (!name) {
      throw new Error("The name must hold 1 to 20 characters");
    }
    const key = nameKey(name);
    const existing = await adminByKey(ctx, key);
    if (existing) {
      throw new Error("An admin already has this name");
    }
    if (await isOnAnyRoster(ctx, key)) {
      // Players know each other's names, so this one would be half the login.
      throw new Error("A player has this name; choose one nobody knows");
    }
    await ctx.db.insert("admins", {
      ...(await sealPin(args.pin)),
      name,
      nameKey: key,
      role: "super",
    });
    return null;
  },
  returns: v.null(),
});

/** A new PIN for an admin who forgot theirs. Signs them out everywhere. */
export const resetAdminPin = internalMutation({
  args: { name: v.string(), pin: v.string() },
  handler: async (ctx, args) => {
    const admin = await adminByKey(ctx, nameKey(args.name));
    if (!admin) {
      throw new Error("No admin has this name");
    }
    await ctx.db.patch("admins", admin._id, await sealPin(args.pin));
    await endSessions(ctx, { adminId: admin._id });
    return null;
  },
  returns: v.null(),
});

async function sealPin(
  pin: string
): Promise<{ pinHash: string; pinSalt: string }> {
  if (!isPin(pin)) {
    throw new Error("The PIN must be 4 digits");
  }
  const pinSalt = newSalt();
  return { pinHash: await hashPin(pin, pinSalt), pinSalt };
}

async function adminByKey(ctx: MutationCtx, key: string) {
  return await ctx.db
    .query("admins")
    .withIndex("by_name_key", (q) => q.eq("nameKey", key))
    .unique();
}

async function isOnAnyRoster(ctx: MutationCtx, key: string): Promise<boolean> {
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
