import { v } from "convex/values";

import {
  DEFAULT_POINTS,
  MAX_PLAYERS,
  MAX_ROUNDS,
  MIN_PLAYERS,
  MIN_ROUNDS,
} from "../shared/limits";
import { completePairing } from "../shared/pairing";
import { nameKey } from "../shared/text";
import { HOUR_MS, hourOf } from "../shared/time";
import type { Id } from "./_generated/dataModel";
import { env, internalMutation } from "./_generated/server";
import { newEventCode, newLinkCode } from "./lib/codes";
import { encryptPin, newPin } from "./lib/pins";

/**
 * A running test event: everyone paired and with a mission, the first round
 * open from this hour. Answers the codes and PINs to log in with, so it only
 * runs where `ALLOW_DEV_SEED` is set, which production never is.
 */
export const seed = internalMutation({
  args: {
    players: v.optional(v.number()),
    rounds: v.optional(v.number()),
  },
  handler: async (ctx, { players: people = 19, rounds = 2 }) => {
    if (env.ALLOW_DEV_SEED !== "yes") {
      throw new Error("Test events are only made where ALLOW_DEV_SEED=yes");
    }
    if (!isWithin(people, MIN_PLAYERS, MAX_PLAYERS)) {
      throw new Error(`players: ${MIN_PLAYERS} to ${MAX_PLAYERS}`);
    }
    if (!isWithin(rounds, MIN_ROUNDS, MAX_ROUNDS)) {
      throw new Error(`rounds: ${MIN_ROUNDS} to ${MAX_ROUNDS}`);
    }

    const code = await newEventCode(ctx);
    const eventId = await ctx.db.insert("events", {
      code,
      description: "開發用的測試活動",
      name: "測試活動",
      pairingVersion: 1,
      status: "active",
    });

    const thisHour = hourOf(Date.now());
    for (let index = 0; index < rounds; index++) {
      await ctx.db.insert("rounds", {
        ...DEFAULT_POINTS,
        endsAt: thisHour + (index + 1) * HOUR_MS,
        eventId,
        number: index + 1,
        startsAt: thisHour + index * HOUR_MS,
      });
    }

    const pins = new Set<string>();
    const roster: {
      id: Id<"players">;
      linkCode: string;
      name: string;
      pin: string;
    }[] = [];
    for (let index = 1; index <= people; index++) {
      const name = `組員${String(index).padStart(2, "0")}`;
      const pin = newPin(pins);
      pins.add(pin);
      const linkCode = await newLinkCode(ctx);
      const id = await ctx.db.insert("players", {
        countsInScore: true,
        eventId,
        hasLeft: false,
        linkCode,
        name,
        nameKey: nameKey(name),
        pinCipher: await encryptPin(pin),
      });
      roster.push({ id, linkCode, name, pin });
    }

    const pairing = completePairing(roster.map(({ id }) => id));
    if (!pairing) {
      throw new Error("No pairing for this many people");
    }
    for (const [index, { id }] of roster.entries()) {
      const missionId = await ctx.db.insert("missions", {
        body: "在不被發現的情況下，為你的小主人做一件貼心的事。",
        eventId,
        title: `測試任務 ${index + 1}`,
      });
      await ctx.db.insert("assignments", {
        angelId: id,
        eventId,
        missionId,
        track: 1,
        wardId: pairing.get(id) as Id<"players">,
      });
    }

    return {
      code,
      players: roster.map(({ linkCode, name, pin }) => ({
        linkCode,
        name,
        pin,
      })),
    };
  },
  returns: v.object({
    code: v.string(),
    players: v.array(
      v.object({ linkCode: v.string(), name: v.string(), pin: v.string() })
    ),
  }),
});

function isWithin(value: number, min: number, max: number): boolean {
  return Number.isInteger(value) && value >= min && value <= max;
}
