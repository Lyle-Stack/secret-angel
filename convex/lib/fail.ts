import { ConvexError } from "convex/values";

import type { ErrorCode } from "../../shared/errors";

/** Refuses a request for a reason a person can read. Undoes the mutation. */
export function fail(code: ErrorCode): never {
  throw new ConvexError({ code });
}
