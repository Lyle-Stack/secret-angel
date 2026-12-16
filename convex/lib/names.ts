import { nameKey } from "../../shared/text";
import type { Doc } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { fail } from "./fail";
import { listPlayers } from "./rows";

/** Refuses a name that someone else in the event has, as either of theirs. */
export async function requireFreeName(
  ctx: MutationCtx,
  player: Doc<"players">,
  name: string
): Promise<void> {
  const key = nameKey(name);
  const players = await listPlayers(ctx, player.eventId);
  const isTaken = players.some(
    (other) =>
      other._id !== player._id &&
      (other.nameKey === key || other.displayKey === key)
  );
  if (isTaken) {
    fail("name-taken");
  }
}
