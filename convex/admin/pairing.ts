import { v } from "convex/values";

import { dealMissions } from "../../shared/dealing";
import { completePairing, isPairingComplete } from "../../shared/pairing";
import type { Doc, Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { adminMutation } from "../functions";
import { fail, requireStatus } from "../lib/fail";
import { listAssignments, listMissions, pairingOf } from "../lib/rows";

/**
 * A pairing is saved whole, on the version it was drawn up from, so two
 * admins, or two tabs, cannot mix theirs (docs/adr/0006).
 */

interface Row {
  angelId: Id<"players">;
  missionId: Id<"missions"> | null;
  wardId: Id<"players"> | null;
}

/** In a draft it may have gaps. While running it must be complete and legal. */
export const save = adminMutation({
  args: {
    expectedVersion: v.number(),
    rows: v.array(
      v.object({
        angelId: v.id("players"),
        missionId: v.union(v.null(), v.id("missions")),
        wardId: v.union(v.null(), v.id("players")),
      })
    ),
  },
  handler: async (ctx, { expectedVersion, rows }) => {
    requireStatus(ctx.event, "draft", "active");
    const assignments = await takeVersion(ctx, ctx.event, expectedVersion);
    const missions = await listMissions(ctx, ctx.event._id);
    const byAngel = new Map(rows.map((row) => [row.angelId, row]));
    if (
      rows.length !== assignments.length ||
      !assignments.every(({ angelId }) => byAngel.has(angelId)) ||
      !isSound(rows, new Set(missions.map(({ _id }) => _id))) ||
      (ctx.event.status === "active" && !isFull(rows))
    ) {
      fail("pairing-invalid");
    }
    for (const { _id, angelId } of assignments) {
      const row = byAngel.get(angelId);
      await ctx.db.patch("assignments", _id, {
        missionId: row?.missionId ?? undefined,
        wardId: row?.wardId ?? undefined,
      });
    }
    return null;
  },
  returns: v.null(),
});

/** `fill` keeps who is already paired; `all` draws everyone again. */
export const randomize = adminMutation({
  args: {
    expectedVersion: v.number(),
    mode: v.union(v.literal("fill"), v.literal("all")),
  },
  handler: async (ctx, { expectedVersion, mode }) => {
    requireStatus(ctx.event, "draft");
    const assignments = await takeVersion(ctx, ctx.event, expectedVersion);
    const pairing =
      completePairing(
        assignments.map(({ angelId }) => angelId),
        mode === "fill" ? pairingOf(assignments) : new Map()
      ) ?? fail("pairing-impossible");
    for (const { _id, angelId } of assignments) {
      await ctx.db.patch("assignments", _id, {
        wardId: pairing.get(angelId) as Id<"players">,
      });
    }
    return null;
  },
  returns: v.null(),
});

/** Cards for who has none. `repeated`: how many had to be used again. */
export const deal = adminMutation({
  args: { expectedVersion: v.number() },
  handler: async (ctx, { expectedVersion }) => {
    requireStatus(ctx.event, "draft");
    const assignments = await takeVersion(ctx, ctx.event, expectedVersion);
    const missions = await listMissions(ctx, ctx.event._id);
    if (missions.length === 0) {
      fail("no-missions");
    }
    const { dealt, repeated } = dealMissions(
      assignments.flatMap((a) => (a.missionId ? [] : [a._id])),
      missions.map(({ _id }) => _id),
      assignments.flatMap((a) => (a.missionId ? [a.missionId] : []))
    );
    for (const [assignmentId, missionId] of dealt) {
      await ctx.db.patch("assignments", assignmentId, { missionId });
    }
    return { dealt: dealt.size, repeated };
  },
  returns: v.object({ dealt: v.number(), repeated: v.number() }),
});

/** Nobody guards themselves, a stranger, or someone already guarded. */
function isSound(
  rows: readonly Row[],
  cards: ReadonlySet<Id<"missions">>
): boolean {
  const angels = new Set(rows.map(({ angelId }) => angelId));
  const wards = rows.flatMap(({ wardId }) => (wardId ? [wardId] : []));
  return (
    new Set(wards).size === wards.length &&
    wards.every((wardId) => angels.has(wardId)) &&
    rows.every(
      ({ angelId, missionId, wardId }) =>
        wardId !== angelId && (missionId === null || cards.has(missionId))
    )
  );
}

function isFull(rows: readonly Row[]): boolean {
  return (
    rows.every(({ missionId }) => missionId !== null) &&
    isPairingComplete(
      rows.map(({ angelId }) => angelId),
      new Map(
        rows.flatMap(({ angelId, wardId }) =>
          wardId ? [[angelId, wardId] as const] : []
        )
      )
    )
  );
}

async function takeVersion(
  ctx: MutationCtx,
  event: Doc<"events">,
  expected: number
): Promise<Doc<"assignments">[]> {
  if (event.pairingVersion !== expected) {
    fail("stale");
  }
  await ctx.db.patch("events", event._id, { pairingVersion: expected + 1 });
  return await listAssignments(ctx, event._id);
}
