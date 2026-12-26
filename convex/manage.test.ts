import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { isPairingComplete } from "../shared/pairing";
import { HOUR_MS } from "../shared/time";
import { api, internal } from "./_generated/api";
import type { Id, TableNames } from "./_generated/dataModel";
import schema from "./schema";
import {
  ADMIN,
  jpeg,
  must,
  newEvent,
  NOW,
  read,
  restoreWorld,
  runningGame,
  stubWorld,
} from "./testing.helper";

/** Closing, deleting, hiding, removing while it runs, and the event admins. */

beforeEach(stubWorld);
afterEach(restoreWorld);

type Game = Awaited<ReturnType<typeof runningGame>>;

/** 甲 guessed and wrote a log with a photo; the results are out. */
async function finished(): Promise<Game> {
  const game = await runningGame();
  const { key, t } = game;
  await writeSomething(game);
  vi.setSystemTime(NOW + 2 * HOUR_MS);
  await t.mutation(api.admin.reveal.begin, key);
  const position = async () => {
    const { reveal } = await t.query(api.reveal.view, key);
    const { shown, stage } = must(reveal).position;
    return { shown, stage };
  };
  // Two rounds, the truth and the summary: three times "everything, next".
  for (const move of [
    "all",
    "stage",
    "all",
    "stage",
    "all",
    "stage",
  ] as const) {
    await t.mutation(api.admin.reveal.move, {
      ...key,
      from: await position(),
      move,
    });
  }
  await t.mutation(api.admin.reveal.finish, key);
  return game;
}

async function writeSomething({ person, round, t }: Game): Promise<void> {
  const { token } = person("甲");
  await t.mutation(api.player.saveGuess, {
    reason: "理由-甲",
    roundId: round(1),
    targetId: person("丙").id,
    token,
  });
  await t.mutation(api.player.saveLog, { text: "紀錄-甲", token });
  await t.mutation(api.player.setLogPhoto, { bytes: jpeg(), token });
  await t.mutation(api.player.setAvatar, { bytes: jpeg(), token });
}

/** How many rows each table holds, and how many files there are. */
function census({ t }: Pick<Game, "t">) {
  return t.run(async (ctx) => {
    const tables = Object.keys(schema.tables) as TableNames[];
    const counts = await Promise.all(
      tables.map(
        async (table) =>
          [table, (await ctx.db.query(table).collect()).length] as const
      )
    );
    const files = await ctx.db.system.query("_storage").collect();
    return { ...Object.fromEntries(counts), files: files.length };
  });
}

describe("closing a finished event", () => {
  it("shuts the players out everywhere, and the admin goes on reading", async () => {
    const { key, person, t } = await finished();
    const { token } = person("甲");
    await t.mutation(api.admin.events.setClosed, { ...key, isClosed: true });

    const refused = [
      () => t.query(api.player.home, { token }),
      () => t.query(api.reveal.view, { eventId: key.eventId, token }),
      () => t.mutation(api.player.saveLog, { text: "", token }),
    ];
    for (const call of refused) {
      await expect(call()).rejects.toThrow("event-closed");
    }
    expect((await t.query(api.reveal.view, key)).results).not.toBeNull();
    expect((await read(t, key)).event.isClosed).toBe(true);
  });

  it("stays open to an organizer, on their player's pages too", async () => {
    const { key, person, t } = await finished();
    const { id, token } = person("甲");
    await t.mutation(api.admin.accounts.setOfEvent, {
      ...key,
      adminIds: [],
      playerIds: [id],
    });
    await t.mutation(api.admin.events.setClosed, { ...key, isClosed: true });
    const { eventId } = key;
    const { me } = await t.query(api.player.home, { token });
    expect(me.name).toBe("甲");
    const { results } = await t.query(api.reveal.view, { eventId, token });
    expect(results).not.toBeNull();
    await expect(
      t.query(api.reveal.view, { eventId, token: person("乙").token })
    ).rejects.toThrow("event-closed");
  });

  it("refuses a login without counting it, and says so on the link", async () => {
    const { key, person, t } = await finished();
    const links = await t.mutation(api.admin.players.credentials, key);
    const link = must(links.find(({ name }) => name === "甲"));
    const { code } = (await read(t, key)).event;
    await t.mutation(api.admin.events.setClosed, { ...key, isClosed: true });

    const closed = { ok: false, reason: "closed" };
    const { linkCode } = link;
    const pin = must(link.pin);
    expect(await t.mutation(api.auth.loginByLink, { linkCode, pin })).toEqual(
      closed
    );
    for (const name of ["甲", "沒有這個人"]) {
      expect(
        await t.mutation(api.auth.loginByName, { eventCode: code, name, pin })
      ).toEqual(closed);
    }
    expect(
      await t.query(api.auth.lookup, { code: linkCode, kind: "player" })
    ).toMatchObject({ isClosed: true });

    // Whoever was signed in still is once it opens again.
    await t.mutation(api.admin.events.setClosed, { ...key, isClosed: false });
    const { token } = person("甲");
    expect((await t.query(api.player.home, { token })).me.name).toBe("甲");
    expect(
      await t.mutation(api.auth.loginByLink, { linkCode, pin })
    ).toMatchObject({ ok: true });
  });

  it("is not for an event that still runs", async () => {
    const { key, t } = await runningGame();
    await expect(
      t.mutation(api.admin.events.setClosed, { ...key, isClosed: true })
    ).rejects.toThrow("wrong-state");
  });
});

describe("deleting an event", () => {
  it("leaves nothing behind but the admins", async () => {
    const game = await finished();
    const { key, t } = game;
    const { missions, event } = await read(t, key);
    await t.run(async (ctx) => {
      await ctx.db.patch("missions", must(missions[0]).id, {
        imageId: await ctx.storage.store(new Blob(["x"])),
      });
    });
    // A wrong PIN for someone real, and one for nobody.
    for (const name of ["甲", "沒有這個人"]) {
      await t.mutation(api.auth.loginByName, {
        eventCode: event.code,
        name,
        pin: "x",
      });
    }
    await t.mutation(api.admin.accounts.create, {
      eventIds: [key.eventId],
      name: "小幫手",
      token: key.token,
    });
    const before = await census(game);
    expect(Object.entries(before).filter(([, count]) => count === 0)).toEqual(
      []
    );

    await expect(
      t.mutation(api.admin.events.remove, { ...key, name: "聖" })
    ).rejects.toThrow("name-mismatch");
    expect(await census(game)).toEqual(before);

    await t.mutation(api.admin.events.remove, { ...key, name: " 聖誕 " });
    const left = Object.entries(await census(game)).filter(
      ([, count]) => count > 0
    );
    expect(Object.fromEntries(left)).toEqual({ admins: 2, sessions: 1 });
  });

  it("does not touch another event", async () => {
    const game = await runningGame();
    await writeSomething(game);
    const { key, person, t } = game;
    const before = await census(game);
    const other = await t.mutation(internal.dev.seed, {
      isOver: true,
      players: 5,
    });
    const eventId = await t.run(async (ctx) => {
      const events = await ctx.db.query("events").collect();
      return must(events.find(({ code }) => code === other.code))._id;
    });
    const name = must(
      await t.query(api.auth.lookup, { code: other.code, kind: "event" })
    ).name;
    await t.mutation(api.admin.events.remove, {
      eventId,
      name,
      token: key.token,
    });
    expect(await census(game)).toEqual(before);
    const { token } = person("甲");
    await expect(t.query(api.player.home, { token })).resolves.toBeDefined();
  });
});

describe("hiding a text", () => {
  it("lists what was written, and hides one of this event only", async () => {
    const game = await runningGame();
    await writeSomething(game);
    const { key, person, t } = game;
    const list = () => t.query(api.admin.content.list, key);
    const { guesses, logs } = await list();
    expect(guesses).toMatchObject([
      { guesserId: person("甲").id, isHidden: false, reason: "理由-甲" },
    ]);
    expect(logs).toMatchObject([
      { angelId: person("甲").id, isHidden: false, text: "紀錄-甲" },
    ]);

    const targets = [
      { guessId: must(guesses[0]).id },
      { logId: must(logs[0]).id },
    ];
    const otherEvent = await t.mutation(api.admin.events.create, {
      description: "",
      name: "別場",
      token: key.token,
    });
    for (const target of targets) {
      await expect(
        t.mutation(api.admin.content.setHidden, {
          eventId: otherEvent,
          isHidden: true,
          target,
          token: key.token,
        })
      ).rejects.toThrow("not-found");
      await t.mutation(api.admin.content.setHidden, {
        ...key,
        isHidden: true,
        target,
      });
    }
    const after = await list();
    expect([after.guesses[0]?.isHidden, after.logs[0]?.isHidden]).toEqual([
      true,
      true,
    ]);
  });
});

describe("removing someone while the game runs", () => {
  const remove = ({ key, t }: Game, playerId: Id<"players">) =>
    t.mutation(api.admin.players.remove, { ...key, playerId });

  it("closes the ring again, and takes their log along", async () => {
    const game = await runningGame();
    const { key, person, t } = game;
    const { id, token } = person("丁");
    await t.mutation(api.player.saveLog, { text: "紀錄", token });
    await t.mutation(api.player.setLogPhoto, { bytes: jpeg(), token });
    const { pairing } = await read(t, key);
    await remove(game, id);

    const after = await read(t, key);
    const wards = new Map(
      must(after.answers).map((a) => [a.angelId, must(a.wardId)])
    );
    expect(
      isPairingComplete(
        after.players.map((p) => p.id),
        wards
      )
    ).toBe(true);
    expect(wards.get(person("丙").id)).toBe(person("甲").id);
    expect(after.pairing.version).toBeGreaterThan(pairing.version);
    expect(await census(game)).toMatchObject({ adventureLogs: 0, files: 0 });
    await expect(t.query(api.player.home, { token })).rejects.toThrow(
      "signed-out"
    );
  });

  it("refuses who guessed, who was guessed, and the third last", async () => {
    const game = await runningGame();
    const { person } = game;
    await writeSomething(game);
    await expect(remove(game, person("甲").id)).rejects.toThrow("has-guesses");
    await expect(remove(game, person("丙").id)).rejects.toThrow("has-guesses");
    await remove(game, person("乙").id);
    await expect(remove(game, person("丁").id)).rejects.toThrow(
      "too-few-players"
    );
  });
});

describe("event admins", () => {
  async function withHelper() {
    const { key, t } = await newEvent();
    const { pin } = await t.mutation(api.admin.accounts.create, {
      eventIds: [key.eventId],
      name: "小幫手",
      token: key.token,
    });
    const login = (name: string, code: string) =>
      t.mutation(api.auth.loginAdmin, { name, pin: code });
    const first = await login("小幫手", pin);
    if (!first.ok) {
      throw new Error("login failed");
    }
    const admins = await t.query(api.admin.accounts.list, {
      token: key.token,
    });
    const helper = admins.find(({ role }) => role === "event");
    return {
      adminId: must(helper).id,
      key,
      login,
      pin,
      t,
      theirs: { eventId: key.eventId, token: first.token },
    };
  }

  it("manage the events they were given, and only those", async () => {
    const { adminId, key, t, theirs } = await withHelper();
    expect((await read(t, theirs)).event.name).toBe("聖誕");
    const list = await t.query(api.admin.events.list, { token: theirs.token });
    expect(list).toMatchObject({
      admin: { role: "event" },
      events: [{ admins: ["小幫手"] }],
    });
    const me = (token: string) => t.query(api.admin.accounts.me, { token });
    expect(await me(theirs.token)).toEqual({ name: "小幫手", role: "event" });
    expect(await me(key.token)).toEqual({ name: ADMIN.name, role: "super" });
    await expect(me("nobody")).rejects.toThrow("signed-out");
    await t.mutation(api.admin.accounts.setEvents, {
      adminId,
      eventIds: [],
      token: key.token,
    });
    await expect(read(t, theirs)).rejects.toThrow("not-found");
  });

  it("have a list to go back to only with a second event", async () => {
    const { adminId, key, t, theirs } = await withHelper();
    expect((await read(t, theirs)).hasOtherEvents).toBe(false);
    // The super admin's list is where events are made, so it is never skipped.
    expect((await read(t, key)).hasOtherEvents).toBe(true);
    const other = await t.mutation(api.admin.events.create, {
      description: "",
      name: "另一場",
      token: key.token,
    });
    await t.mutation(api.admin.accounts.setEvents, {
      adminId,
      eventIds: [key.eventId, other],
      token: key.token,
    });
    expect((await read(t, theirs)).hasOtherEvents).toBe(true);
  });

  it("are listed after the super admins, and given from the event too", async () => {
    const { adminId, key, t, theirs } = await withHelper();
    const { eventId, token } = key;
    const list = await t.query(api.admin.accounts.list, { token });
    expect(list).toMatchObject([
      { eventIds: [], isMe: true, name: ADMIN.name, role: "super" },
      { eventIds: [eventId], isMe: false, name: "小幫手", role: "event" },
    ]);
    const assign = (adminIds: Id<"admins">[]) =>
      t.mutation(api.admin.accounts.setOfEvent, {
        adminIds,
        eventId,
        playerIds: [],
        token,
      });
    await assign([]);
    await expect(read(t, theirs)).rejects.toThrow("not-found");
    await assign([adminId, adminId]);
    expect((await read(t, theirs)).event.name).toBe("聖誕");
    // A super admin has every event already, and the refusal changes nothing.
    await expect(assign([must(list[0]).id])).rejects.toThrow("not-found");
    expect((await read(t, theirs)).event.name).toBe("聖誕");
  });

  it("cannot do what is a super admin's", async () => {
    const { adminId, t, theirs } = await withHelper();
    const { eventId, token } = theirs;
    const calls = [
      () => t.query(api.admin.accounts.list, { token }),
      () =>
        t.mutation(api.admin.accounts.create, {
          eventIds: [],
          name: "另一位",
          token,
        }),
      () => t.mutation(api.admin.accounts.resetPin, { adminId, token }),
      () =>
        t.mutation(api.admin.accounts.setDisabled, {
          adminId,
          isDisabled: false,
          token,
        }),
      () =>
        t.mutation(api.admin.accounts.setEvents, {
          adminId,
          eventIds: [eventId],
          token,
        }),
      () =>
        t.mutation(api.admin.accounts.setOfEvent, {
          adminIds: [adminId],
          eventId,
          playerIds: [],
          token,
        }),
      () =>
        t.mutation(api.admin.events.remove, { eventId, name: "聖誕", token }),
    ];
    for (const call of calls) {
      await expect(call()).rejects.toThrow("not-found");
    }
  });

  it("are signed out by a new PIN and by being disabled", async () => {
    const { adminId, key, login, pin, t, theirs } = await withHelper();
    const { token } = key;
    for (let attempt = 0; attempt < 5; attempt++) {
      await login("小幫手", "x");
    }
    expect(await login("小幫手", pin)).toMatchObject({ reason: "locked" });
    const next = await t.mutation(api.admin.accounts.resetPin, {
      adminId,
      token,
    });
    await expect(read(t, theirs)).rejects.toThrow("signed-out");
    if (next.pin !== pin) {
      expect(await login("小幫手", pin)).toMatchObject({ reason: "wrong" });
    }
    expect(await login("小幫手", next.pin)).toMatchObject({ ok: true });

    const disable = (isDisabled: boolean) =>
      t.mutation(api.admin.accounts.setDisabled, {
        adminId,
        isDisabled,
        token,
      });
    await disable(true);
    expect(await login("小幫手", next.pin)).toMatchObject({ reason: "wrong" });
    await disable(false);
    expect(await login("小幫手", next.pin)).toMatchObject({ ok: true });
  });

  it("have a name nobody else has, and no super admin is changed", async () => {
    const { key, t } = await withHelper();
    const { token } = key;
    await t.mutation(api.admin.players.importRows, {
      ...key,
      rows: [{ displayName: "大明", name: "王大明" }],
    });
    for (const name of ["小幫手", ADMIN.name, "王大明", "大明"]) {
      await expect(
        t.mutation(api.admin.accounts.create, { eventIds: [], name, token })
      ).rejects.toThrow("name-taken");
    }
    const superId = await t.run(async (ctx) => {
      const admins = await ctx.db.query("admins").collect();
      return must(admins.find(({ role }) => role === "super"))._id;
    });
    await expect(
      t.mutation(api.admin.accounts.setDisabled, {
        adminId: superId,
        isDisabled: true,
        token,
      })
    ).rejects.toThrow("not-found");
  });
});

describe("an organizer, who is a player too", () => {
  async function withOrganizer() {
    const game = await runningGame();
    const { key, person, t } = game;
    const { eventId } = key;
    const who = person("甲");
    const choose = (playerIds: Id<"players">[]) =>
      t.mutation(api.admin.accounts.setOfEvent, {
        ...key,
        adminIds: [],
        playerIds,
      });
    const open = (token: string, adminToken: string | null = null) =>
      t.mutation(api.player.openAdmin, { adminToken, token });
    await choose([who.id]);
    const token = must(await open(who.token));
    return { ...game, choose, mine: { eventId, token }, open, who };
  }

  it("manages their event without another login, and only theirs", async () => {
    const { key, mine, t, who } = await withOrganizer();
    expect(await read(t, mine)).toMatchObject({
      event: { name: "聖誕" },
      hasOtherEvents: false,
    });
    const other = await t.mutation(api.admin.events.create, {
      description: "",
      name: "另一場",
      token: key.token,
    });
    await expect(read(t, { ...mine, eventId: other })).rejects.toThrow(
      "not-found"
    );
    const list = await t.query(api.admin.events.list, { token: mine.token });
    expect(list).toMatchObject({
      admin: { name: "甲", role: "event" },
      events: [{ admins: ["甲"], name: "聖誕" }],
    });
    expect(await t.query(api.admin.accounts.me, { token: mine.token })).toEqual(
      { name: "甲", role: "event" }
    );
    const { me } = await t.query(api.player.home, { token: who.token });
    expect(me.isOrganizer).toBe(true);
    await t.mutation(api.admin.events.update, {
      ...mine,
      description: "",
      name: "改名",
    });
  });

  it("cannot do what is a super admin's", async () => {
    const { mine, t, who } = await withOrganizer();
    await expect(
      t.query(api.admin.accounts.list, { token: mine.token })
    ).rejects.toThrow("not-found");
    await expect(
      t.mutation(api.admin.accounts.setOfEvent, {
        ...mine,
        adminIds: [],
        playerIds: [who.id],
      })
    ).rejects.toThrow("not-found");
  });

  it("is chosen one by one: the others manage nothing", async () => {
    const { key, mine, open, person, t } = await withOrganizer();
    const { token } = person("乙");
    await expect(open(token)).rejects.toThrow("not-found");
    await expect(read(t, { ...key, token })).rejects.toThrow("signed-out");
    const { me } = await t.query(api.player.home, { token });
    expect(me.isOrganizer).toBe(false);
    expect((await read(t, mine)).players.map((p) => p.isOrganizer)).toEqual([
      true,
      false,
      false,
      false,
    ]);
  });

  it("stops at once, and still plays", async () => {
    const { choose, mine, t, who } = await withOrganizer();
    await choose([]);
    await expect(read(t, mine)).rejects.toThrow("signed-out");
    const { me } = await t.query(api.player.home, { token: who.token });
    expect(me.isOrganizer).toBe(false);
  });

  it("keeps the admin login that the browser has, if it is enough", async () => {
    const { key, mine, open, person, who } = await withOrganizer();
    expect(await open(who.token, key.token)).toBeNull();
    expect(await open(who.token, mine.token)).toBeNull();
    expect(await open(who.token, person("乙").token)).not.toBeNull();
    expect(await open(who.token, "nobody")).not.toBeNull();
  });

  it("is signed out everywhere by a new PIN", async () => {
    const { key, mine, t, who } = await withOrganizer();
    await t.mutation(api.admin.players.resetPin, { ...key, playerId: who.id });
    await expect(read(t, mine)).rejects.toThrow("signed-out");
  });

  it("is never someone from another event", async () => {
    const { choose, key, mine, t, who } = await withOrganizer();
    const other = await t.mutation(api.admin.events.create, {
      description: "",
      name: "另一場",
      token: key.token,
    });
    await expect(
      t.mutation(api.admin.accounts.setOfEvent, {
        adminIds: [],
        eventId: other,
        playerIds: [who.id],
        token: key.token,
      })
    ).rejects.toThrow("not-found");
    await choose([who.id]);
    expect((await read(t, mine)).event.name).toBe("聖誕");
  });
});
