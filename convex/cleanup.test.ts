import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { LOGIN_MAX_FAILS } from "../shared/limits";
import { HOUR_MS } from "../shared/time";
import { api, internal } from "./_generated/api";
import { ADMIN, newEvent, restoreWorld, stubWorld } from "./testing.helper";

const OVER_A_DAY_MS = 25 * HOUR_MS;

beforeEach(stubWorld);
afterEach(restoreWorld);

async function failAs(
  t: Awaited<ReturnType<typeof newEvent>>["t"],
  name: string
) {
  return await t.mutation(api.auth.loginAdmin, { name, pin: "0000" });
}

describe("forgetAttempts", () => {
  it("forgets invented names after a day, and nothing younger", async () => {
    const { t } = await newEvent();
    await failAs(t, "亂猜的人");
    vi.setSystemTime(Date.now() + OVER_A_DAY_MS);
    await failAs(t, "今天的人");
    await t.mutation(internal.cleanup.forgetAttempts, {});
    const left = await t.run((ctx) => ctx.db.query("loginGuards").collect());
    expect(left.map(({ key }) => key)).toEqual(["admin:今天的人"]);
  });

  it("opens no account that is locked", async () => {
    const { t } = await newEvent();
    await failAs(t, ADMIN.name);
    vi.setSystemTime(Date.now() + OVER_A_DAY_MS);
    for (let count = 1; count < LOGIN_MAX_FAILS; count++) {
      await failAs(t, ADMIN.name);
    }
    await t.mutation(internal.cleanup.forgetAttempts, {});
    expect(await t.mutation(api.auth.loginAdmin, ADMIN)).toMatchObject({
      ok: false,
      reason: "locked",
    });
  });
});
