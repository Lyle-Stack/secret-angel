import { v } from "convex/values";

import { adminQuery } from "./functions";
import schema from "./schema";

export const event = adminQuery({
  args: {},
  handler: (ctx) => ({
    code: ctx.event.code,
    description: ctx.event.description,
    name: ctx.event.name,
    status: ctx.event.status,
  }),
  returns: v.object({
    code: v.string(),
    description: v.string(),
    name: v.string(),
    status: schema.tables.events.validator.fields.status,
  }),
});
