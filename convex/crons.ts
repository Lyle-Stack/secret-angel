import { cronJobs } from "convex/server";

import { internal } from "./_generated/api";

const crons = cronJobs();

// 04:00 in Taipei.
crons.daily(
  "forget login attempts",
  { hourUTC: 20, minuteUTC: 0 },
  internal.cleanup.forgetAttempts
);

export default crons;
