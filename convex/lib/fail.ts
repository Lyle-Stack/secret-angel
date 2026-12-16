import { ConvexError } from "convex/values";
import type { Value } from "convex/values";

import type { ErrorCode } from "../../shared/errors";
import type { Doc } from "../_generated/dataModel";

/** Refuses a request for a reason a person can read. Undoes the mutation. */
export function fail(code: ErrorCode, data: Record<string, Value> = {}): never {
  throw new ConvexError({ ...data, code });
}

export function requireStatus(
  event: Doc<"events">,
  ...allowed: readonly Doc<"events">["status"][]
): void {
  if (!allowed.includes(event.status)) {
    fail("wrong-state");
  }
}
