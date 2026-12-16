import { v } from "convex/values";

import { playerQuery } from "./functions";
import schema from "./schema";

/** What a player's own page reads. What each state may show: docs/DATA-MODEL.md. */
export const home = playerQuery({
  args: {},
  handler: ({ event, player }) => ({
    event: {
      code: event.code,
      description: event.description,
      name: event.name,
      status: event.status,
    },
    me: { displayName: player.displayName ?? player.name, name: player.name },
  }),
  returns: v.object({
    event: v.object({
      code: v.string(),
      description: v.string(),
      name: v.string(),
      status: schema.tables.events.validator.fields.status,
    }),
    me: v.object({ displayName: v.string(), name: v.string() }),
  }),
});
