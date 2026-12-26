import { v } from "convex/values";

import { nameKey, parseName } from "../shared/text";
import { internalMutation } from "./_generated/server";
import { adminByKey, isOnAnyRoster, sealPin } from "./lib/admins";
import { forgetGuard } from "./lib/loginGuard";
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
    await forgetGuard(ctx, `admin:${admin.nameKey}`);
    return null;
  },
  returns: v.null(),
});
