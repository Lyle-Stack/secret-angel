import { register } from "@convex-dev/rate-limiter/test";
import { convexTest } from "convex-test";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { LOGIN_LOCK_MS, LOGIN_LOCKS_MS } from "../shared/limits";
import { api, internal } from "./_generated/api";
import { encryptPin } from "./lib/pins";
import schema from "./schema";

const modules = import.meta.glob(["./**/*.ts", "!./**/*.test.ts"]);

const ADMIN = { name: "藏鏡人", pin: "4827" };

function setup() {
  const t = convexTest({ modules, schema, transactionLimits: true });
  register(t);
  return t;
}

async function seeded() {
  const t = setup();
  await t.mutation(internal.bootstrap.createSuperAdmin, ADMIN);
  const event = await t.mutation(internal.dev.seed, { players: 5 });
  const [player, other] = event.players;
  if (!player || !other) {
    throw new Error("no players");
  }
  return { event, other, player, t, wrong: wrongPin(player.pin) };
}

function linkOf({ linkCode, pin }: { linkCode: string; pin: string }) {
  return { linkCode, pin };
}

function wrongPin(pin: string): string {
  return pin === "0000" ? "0001" : "0000";
}

beforeEach(() => {
  vi.useFakeTimers();
  vi.stubEnv("PIN_KEY", btoa("k".repeat(32)));
  vi.stubEnv("PIN_PEPPER", btoa("p".repeat(32)));
  vi.stubEnv("ALLOW_DEV_SEED", "yes");
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllEnvs();
});

describe("a player's login", () => {
  it("works by name and by personal link, and opens their own page", async () => {
    const { event, player, t } = await seeded();
    const byName = await t.mutation(api.auth.loginByName, {
      eventCode: event.code,
      name: ` ${player.name} `,
      pin: player.pin,
    });
    const byLink = await t.mutation(api.auth.loginByLink, linkOf(player));

    for (const login of [byName, byLink]) {
      expect(login).toMatchObject({ eventCode: event.code, ok: true });
      if (login.ok) {
        const home = await t.query(api.player.home, { token: login.token });
        expect(home.me.name).toBe(player.name);
      }
    }
  });

  it("keeps only a hash of the token", async () => {
    const { player, t } = await seeded();
    const login = await t.mutation(api.auth.loginByLink, linkOf(player));
    const stored = await t.run((ctx) => ctx.db.query("sessions").collect());
    expect(stored).toHaveLength(1);
    expect(login.ok && JSON.stringify(stored).includes(login.token)).toBe(
      false
    );
  });

  it("locks on the fifth wrong PIN, for a minute, across both links", async () => {
    const { event, player, t, wrong } = await seeded();
    const byName = (pin: string) =>
      t.mutation(api.auth.loginByName, {
        eventCode: event.code,
        name: player.name,
        pin,
      });
    const byLink = (pin: string) =>
      t.mutation(api.auth.loginByLink, { linkCode: player.linkCode, pin });

    expect(await byName(wrong)).toMatchObject({ remaining: 4 });
    expect(await byLink(wrong)).toMatchObject({ remaining: 3 });
    expect(await byName(wrong)).toMatchObject({ remaining: 2 });
    expect(await byLink(wrong)).toMatchObject({ remaining: 1 });
    expect(await byName(wrong)).toEqual({
      ok: false,
      reason: "locked",
      retryAfterMs: LOGIN_LOCK_MS,
    });

    vi.advanceTimersByTime(LOGIN_LOCK_MS - 1000);
    expect(await byLink(player.pin)).toMatchObject({ reason: "locked" });
    // The test clock may tick between calls, so pass the end by a second.
    vi.advanceTimersByTime(2000);
    expect(await byLink(player.pin)).toMatchObject({ ok: true });
    expect(await byLink(wrong)).toMatchObject({ remaining: 4 });
  });

  it("answers an unknown name exactly like a wrong PIN, up to the lock", async () => {
    const { event, player, t, wrong } = await seeded();
    const login = (name: string) =>
      t.mutation(api.auth.loginByName, {
        eventCode: event.code,
        name,
        pin: wrong,
      });
    for (let attempt = 0; attempt < 6; attempt++) {
      expect(await login("沒有這個人")).toEqual(await login(player.name));
    }
  });

  it("does not let a person into another event", async () => {
    const { player, t } = await seeded();
    const elsewhere = await t.mutation(internal.dev.seed, { players: 3 });
    // Every test event has the same names, so only the PIN tells them apart.
    const sameName = elsewhere.players.find((p) => p.name === player.name);
    const pin =
      sameName?.pin === player.pin ? wrongPin(player.pin) : player.pin;
    expect(
      await t.mutation(api.auth.loginByName, {
        eventCode: elsewhere.code,
        name: player.name,
        pin,
      })
    ).toMatchObject({ ok: false, reason: "wrong" });
  });

  it("says a link is bad, before and at login", async () => {
    const { event, t } = await seeded();
    for (const code of ["BCDFGHJ", "not a code", ""]) {
      expect(
        await t.query(api.auth.lookup, { code, kind: "event" })
      ).toBeNull();
      expect(
        await t.query(api.auth.lookup, { code, kind: "player" })
      ).toBeNull();
      expect(
        await t.mutation(api.auth.loginByLink, { linkCode: code, pin: "0000" })
      ).toEqual({ ok: false, reason: "bad-link" });
    }
    expect(
      await t.query(api.auth.lookup, { code: event.code, kind: "event" })
    ).toMatchObject({ name: "測試活動" });
  });

  it("never tells whose personal link it is", async () => {
    const { player, t } = await seeded();
    const shown = await t.query(api.auth.lookup, {
      code: player.linkCode,
      kind: "player",
    });
    expect(Object.keys(shown ?? {}).toSorted()).toEqual([
      "description",
      "isClosed",
      "name",
    ]);
    expect(JSON.stringify(shown)).not.toContain(player.name);
  });

  it("is slowed down per source address, without counting as a wrong PIN", async () => {
    const { other, player, t, wrong } = await seeded();
    const from = (ip: string) => t.withRequestMetadata({ ip });
    const attempt = (ip: string) =>
      from(ip).mutation(api.auth.loginByLink, {
        linkCode: "BCDFGHJ",
        pin: wrong,
      });
    for (let count = 0; count < 60; count++) {
      expect(await attempt("203.0.113.1")).toMatchObject({
        reason: "bad-link",
      });
    }
    const busy = await from("203.0.113.1").mutation(
      api.auth.loginByLink,
      linkOf(player)
    );
    expect(busy).toMatchObject({ ok: false, reason: "busy" });
    expect(
      await from("203.0.113.2").mutation(api.auth.loginByLink, linkOf(other))
    ).toMatchObject({ ok: true });
  });
});

describe("a login at the front page", () => {
  async function atFront() {
    const seed = await seeded();
    const login = (name: string, pin: string) =>
      seed.t.mutation(api.auth.loginAtFront, { name, pin });
    return { ...seed, login };
  }

  it("needs no link, by real name or by display name", async () => {
    const { event, login, player, t } = await atFront();
    expect(await login(` ${player.name} `, player.pin)).toMatchObject({
      eventCode: event.code,
      linkCode: player.linkCode,
      ok: true,
    });
    const token = await tokenOf(t, player);
    await t.mutation(api.player.saveDisplayName, {
      displayName: "綽號",
      token,
    });
    const byDisplayName = await login("綽號", player.pin);
    const home = await t.query(api.player.home, {
      token: byDisplayName.ok ? byDisplayName.token : "",
    });
    expect(home.me.name).toBe(player.name);
  });

  it("finds the event by the PIN, where two have the same name", async () => {
    const { event, login, player, t } = await atFront();
    const elsewhere = await t.mutation(internal.dev.seed, { players: 5 });
    const namesake = elsewhere.players.find((p) => p.name === player.name);
    await setPin(t, namesake?.linkCode, wrongPin(player.pin));
    expect(await login(player.name, player.pin)).toMatchObject({
      eventCode: event.code,
    });
    expect(await login(player.name, wrongPin(player.pin))).toMatchObject({
      eventCode: elsewhere.code,
    });
    await setPin(t, namesake?.linkCode, player.pin);
    expect(await login(player.name, player.pin)).toEqual({
      ok: false,
      reason: "several",
    });
    await close(t, elsewhere.code);
    expect(await login(player.name, player.pin)).toMatchObject({
      eventCode: event.code,
    });
    await close(t, event.code);
    expect(await login(player.name, player.pin)).toEqual({
      ok: false,
      reason: "closed",
    });
  });

  it("locks for longer each time, and tells nothing of who exists", async () => {
    const { login, player, wrong } = await atFront();
    for (const lock of [...LOGIN_LOCKS_MS, LOGIN_LOCKS_MS.at(-1) ?? 0]) {
      for (let attempt = 0; attempt < 4; attempt++) {
        expect(await login(player.name, wrong)).toMatchObject({
          remaining: 4 - attempt,
        });
        await login("沒有這個人", wrong);
      }
      const locked = { ok: false, reason: "locked", retryAfterMs: lock };
      expect(await login(player.name, wrong)).toEqual(locked);
      expect(await login("沒有這個人", wrong)).toEqual(locked);
      expect(await login(player.name, player.pin)).toMatchObject({
        reason: "locked",
      });
      vi.advanceTimersByTime(lock + 1000);
    }
    expect(await login(player.name, player.pin)).toMatchObject({ ok: true });
    expect(await login(player.name, wrong)).toMatchObject({ remaining: 4 });
  });

  it("leaves the personal link open while it is locked", async () => {
    const { login, player, t, wrong } = await atFront();
    for (let attempt = 0; attempt < 5; attempt++) {
      await login(player.name, wrong);
    }
    expect(await login(player.name, player.pin)).toMatchObject({
      reason: "locked",
    });
    expect(
      await t.mutation(api.auth.loginByLink, linkOf(player))
    ).toMatchObject({ ok: true });
  });

  it("keeps the count of a name that someone else has taken", async () => {
    const { login, player, t, wrong } = await atFront();
    const elsewhere = await t.mutation(internal.dev.seed, { players: 5 });
    const thief = elsewhere.players.find((p) => p.name !== player.name);
    const namesake = elsewhere.players.find((p) => p.name === player.name);
    if (!thief || !namesake) {
      throw new Error("no players");
    }
    await setPin(t, thief.linkCode, "7777");
    await setPin(t, player.linkCode, "8888");
    await rename(t, namesake.linkCode, "別人");
    await t.mutation(api.player.saveDisplayName, {
      displayName: player.name,
      token: await tokenOf(t, { ...thief, pin: "7777" }),
    });
    expect(await login(player.name, wrong)).toMatchObject({ remaining: 4 });
    expect(await login(player.name, "7777")).toMatchObject({ ok: true });
    expect(await login(player.name, wrong)).toMatchObject({ remaining: 3 });
  });

  it("keeps the count when only a namesake of another event got in", async () => {
    const { login, player, t, wrong } = await atFront();
    const elsewhere = await t.mutation(internal.dev.seed, { players: 5 });
    const namesake = elsewhere.players.find((p) => p.name === player.name);
    if (!namesake) {
      throw new Error("no players");
    }
    await setPin(t, namesake.linkCode, "7777");
    await setPin(t, player.linkCode, "8888");
    expect(await login(player.name, wrong)).toMatchObject({ remaining: 4 });
    expect(await login(player.name, "7777")).toMatchObject({ ok: true });
    expect(await login(player.name, wrong)).toMatchObject({ remaining: 3 });
  });

  it("is not for backend accounts", async () => {
    const { login } = await atFront();
    expect(await login(ADMIN.name, ADMIN.pin)).toMatchObject({
      reason: "wrong",
    });
  });
});

describe("an organizer at the backend's login", () => {
  async function withOrganizer() {
    const seed = await seeded();
    const { event, player, t } = seed;
    await t.run(async (ctx) => {
      const found = await ctx.db
        .query("players")
        .withIndex("by_link_code", (q) => q.eq("linkCode", player.linkCode))
        .unique();
      if (found) {
        await ctx.db.patch("players", found._id, { isOrganizer: true });
      }
    });
    const login = (name: string, pin: string) =>
      t.mutation(api.auth.loginAdmin, { name, pin });
    return { ...seed, eventId: await idOf(t, event.code), login };
  }

  it("gets into their event and into the game by one login", async () => {
    const { event, eventId, login, player, t } = await withOrganizer();
    const signedIn = await login(player.name, player.pin);
    expect(signedIn).toMatchObject({
      ok: true,
      player: { eventCode: event.code, eventId, linkCode: player.linkCode },
    });
    const token = signedIn.ok ? signedIn.token : "";
    const { events } = await t.query(api.admin.events.list, { token });
    expect(events.map(({ id }) => id)).toEqual([eventId]);
    const home = await t.query(api.player.home, { token });
    expect(home.me.name).toBe(player.name);
  });

  it("gets into a closed event, to open it again", async () => {
    const { event, login, player, t } = await withOrganizer();
    await close(t, event.code);
    expect(await login(player.name, player.pin)).toMatchObject({ ok: true });
  });

  it("is refused like a wrong PIN when they only play", async () => {
    const { login, other } = await withOrganizer();
    expect(await login(other.name, other.pin)).toEqual({
      ok: false,
      reason: "wrong",
      remaining: 4,
    });
  });

  it("keeps the count when only an organizer of another event got in", async () => {
    const { login, player, t, wrong } = await withOrganizer();
    const elsewhere = await t.mutation(internal.dev.seed, { players: 5 });
    const namesake = elsewhere.players.find((p) => p.name === player.name);
    if (!namesake) {
      throw new Error("no players");
    }
    await setPin(t, namesake.linkCode, "7777");
    await setPin(t, player.linkCode, "8888");
    await t.run(async (ctx) => {
      const found = await ctx.db
        .query("players")
        .withIndex("by_link_code", (q) => q.eq("linkCode", namesake.linkCode))
        .unique();
      if (found) {
        await ctx.db.patch("players", found._id, { isOrganizer: true });
      }
    });
    expect(await login(player.name, wrong)).toMatchObject({ remaining: 4 });
    expect(await login(player.name, "7777")).toMatchObject({ ok: true });
    expect(await login(player.name, wrong)).toMatchObject({ remaining: 3 });
  });

  it("cannot find an admin's name, nor clear its count", async () => {
    const { login, player, t, wrong } = await withOrganizer();
    const token = await tokenOf(t, player);
    const attempts = async (displayName: string) => {
      await t.mutation(api.player.saveDisplayName, { displayName, token });
      return [
        await login(displayName, wrong),
        (await login(displayName, player.pin)).ok,
        await login(displayName, wrong),
      ];
    };
    const nobody = await attempts("沒有這個人");
    expect(nobody).toMatchObject([{ remaining: 4 }, true, { remaining: 3 }]);
    expect(await attempts(ADMIN.name)).toEqual(nobody);
    expect(await t.mutation(api.auth.loginAdmin, ADMIN)).toMatchObject({
      ok: true,
    });
  });
});

describe("a session", () => {
  it("ends at logout, and only that one", async () => {
    const { player, t } = await seeded();
    const first = await t.mutation(api.auth.loginByLink, linkOf(player));
    const second = await t.mutation(api.auth.loginByLink, linkOf(player));
    if (!first.ok || !second.ok) {
      throw new Error("login failed");
    }
    await t.mutation(api.auth.logout, { token: first.token });
    await t.mutation(api.auth.logout, { token: first.token });
    await expect(
      t.query(api.player.home, { token: first.token })
    ).rejects.toThrow("signed-out");
    await expect(
      t.query(api.player.home, { token: second.token })
    ).resolves.toBeDefined();
  });
});

describe("an admin", () => {
  it("logs in, and is signed out everywhere by a new PIN", async () => {
    const { event, t } = await seeded();
    const login = await t.mutation(api.auth.loginAdmin, ADMIN);
    if (!login.ok) {
      throw new Error("login failed");
    }
    const eventId = await idOf(t, event.code);
    const read = () =>
      t.query(api.admin.events.get, {
        showAnswers: false,
        eventId,
        token: login.token,
      });
    expect(await read()).toMatchObject({ event: { code: event.code } });

    await t.mutation(internal.bootstrap.resetAdminPin, {
      name: ADMIN.name,
      pin: "1111",
    });
    await expect(read()).rejects.toThrow("signed-out");
    expect(await t.mutation(api.auth.loginAdmin, ADMIN)).toMatchObject({
      reason: "wrong",
    });
  });

  it("locks like a player, whether or not the name exists", async () => {
    const { t } = await seeded();
    const login = (name: string) =>
      t.mutation(api.auth.loginAdmin, { name, pin: "0000" });
    for (let attempt = 0; attempt < 6; attempt++) {
      expect(await login(ADMIN.name)).toEqual(await login("nobody"));
    }
    expect(await t.mutation(api.auth.loginAdmin, ADMIN)).toMatchObject({
      reason: "locked",
    });
  });

  it("is locked for longer each time, like at the front page", async () => {
    const { t } = await seeded();
    const login = (pin: string) =>
      t.mutation(api.auth.loginAdmin, { name: ADMIN.name, pin });
    for (const lock of LOGIN_LOCKS_MS) {
      for (let attempt = 0; attempt < 4; attempt++) {
        await login("0000");
      }
      expect(await login("0000")).toMatchObject({ retryAfterMs: lock });
      vi.advanceTimersByTime(lock + 1000);
    }
    expect(await login(ADMIN.pin)).toMatchObject({ ok: true });
  });

  it("is refused once disabled, at login and with an old session", async () => {
    const { event, t } = await seeded();
    const login = await t.mutation(api.auth.loginAdmin, ADMIN);
    await t.run(async (ctx) => {
      const admin = await ctx.db.query("admins").unique();
      if (admin) {
        await ctx.db.patch("admins", admin._id, { disabledAt: Date.now() });
      }
    });
    const eventId = await idOf(t, event.code);
    await expect(
      t.query(api.admin.events.get, {
        showAnswers: false,
        eventId,
        token: login.ok ? login.token : "",
      })
    ).rejects.toThrow("signed-out");
    expect(await t.mutation(api.auth.loginAdmin, ADMIN)).toMatchObject({
      reason: "wrong",
    });
  });

  it("of one event finds no other, as if it did not exist", async () => {
    const { event, t } = await seeded();
    const elsewhere = await t.mutation(internal.dev.seed, { players: 3 });
    const [mine, theirs] = [
      await idOf(t, event.code),
      await idOf(t, elsewhere.code),
    ];
    await t.run(async (ctx) => {
      const admin = await ctx.db.query("admins").unique();
      if (admin) {
        await ctx.db.patch("admins", admin._id, { role: "event" });
        await ctx.db.insert("eventAdmins", {
          adminId: admin._id,
          eventId: mine,
        });
      }
    });
    const login = await t.mutation(api.auth.loginAdmin, ADMIN);
    const token = login.ok ? login.token : "";
    await expect(
      t.query(api.admin.events.get, {
        showAnswers: false,
        eventId: mine,
        token,
      })
    ).resolves.toBeDefined();
    await expect(
      t.query(api.admin.events.get, {
        showAnswers: false,
        eventId: theirs,
        token,
      })
    ).rejects.toThrow("not-found");
  });

  it("cannot use a player's session, nor a player an admin's", async () => {
    const { event, player, t } = await seeded();
    const asPlayer = await t.mutation(api.auth.loginByLink, linkOf(player));
    const asAdmin = await t.mutation(api.auth.loginAdmin, ADMIN);
    const eventId = await idOf(t, event.code);
    if (!asPlayer.ok || !asAdmin.ok) {
      throw new Error("login failed");
    }
    await expect(
      t.query(api.admin.events.get, {
        showAnswers: false,
        eventId,
        token: asPlayer.token,
      })
    ).rejects.toThrow("signed-out");
    await expect(
      t.query(api.player.home, { token: asAdmin.token })
    ).rejects.toThrow("signed-out");
  });
});

describe("making the first admin", () => {
  it("refuses a bad PIN, a taken name, and a name on a roster", async () => {
    const { player, t } = await seeded();
    const create = (name: string, pin: string) =>
      t.mutation(internal.bootstrap.createSuperAdmin, { name, pin });
    await expect(create("新的人", "12345")).rejects.toThrow("4 digits");
    await expect(create(ADMIN.name, "1234")).rejects.toThrow("already");
    await expect(create(player.name, "1234")).rejects.toThrow("A player has");
  });
});

describe("the test event", () => {
  it("is refused unless the deployment allows it", async () => {
    vi.stubEnv("ALLOW_DEV_SEED", "");
    const t = setup();
    await expect(t.mutation(internal.dev.seed, {})).rejects.toThrow(
      "ALLOW_DEV_SEED"
    );
  });

  it("holds 19 people, each with a PIN, a link and a code of their own", async () => {
    const t = setup();
    const { players } = await t.mutation(internal.dev.seed, {});
    expect(players).toHaveLength(19);
    for (const field of ["pin", "linkCode", "name"] as const) {
      expect(new Set(players.map((p) => p[field])).size).toBe(19);
    }
    const ciphers = await t.run(async (ctx) =>
      (await ctx.db.query("players").collect()).map((p) => p.pinCipher)
    );
    expect(new Set(ciphers).size).toBe(19);
  });
});

type Backend = ReturnType<typeof setup>;

async function tokenOf(
  t: Backend,
  player: { linkCode: string; pin: string }
): Promise<string> {
  const login = await t.mutation(api.auth.loginByLink, linkOf(player));
  if (!login.ok) {
    throw new Error("login failed");
  }
  return login.token;
}

async function patchPlayer(
  t: Backend,
  linkCode: string | undefined,
  change: { name: string; nameKey: string } | { pinCipher: string }
) {
  await t.run(async (ctx) => {
    const player = await ctx.db
      .query("players")
      .withIndex("by_link_code", (q) => q.eq("linkCode", linkCode ?? ""))
      .unique();
    if (!player) {
      throw new Error("no player");
    }
    await ctx.db.patch("players", player._id, change);
  });
}

async function setPin(t: Backend, linkCode: string | undefined, pin: string) {
  await patchPlayer(t, linkCode, { pinCipher: await encryptPin(pin) });
}

async function rename(t: Backend, linkCode: string, name: string) {
  await patchPlayer(t, linkCode, { name, nameKey: name });
}

async function close(t: Backend, code: string) {
  const eventId = await idOf(t, code);
  await t.run((ctx) =>
    ctx.db.patch("events", eventId, { closedAt: Date.now() })
  );
}

async function idOf(t: ReturnType<typeof setup>, code: string) {
  const event = await t.run((ctx) =>
    ctx.db
      .query("events")
      .withIndex("by_code", (q) => q.eq("code", code))
      .unique()
  );
  if (!event) {
    throw new Error("no event");
  }
  return event._id;
}
