import rateLimiter from "@convex-dev/rate-limiter/convex.config.js";
import staticHosting from "@convex-dev/static-hosting/convex.config";
import { defineApp } from "convex/server";
import { v } from "convex/values";

const app = defineApp({
  env: {
    /** Only where test events may be made. Never set in production. */
    ALLOW_DEV_SEED: v.optional(v.literal("yes")),
    /** 32 random bytes, base64. Encrypts the players' PINs. */
    PIN_KEY: v.string(),
    /** 32 random bytes, base64. Keys the hash of the admins' PINs. */
    PIN_PEPPER: v.string(),
  },
  // The site owns the root, so an HTTP endpoint of ours would sit under /api.
  httpPrefix: "/api",
});

app.use(rateLimiter);
app.use(staticHosting, { httpPrefix: "/" });

export default app;
