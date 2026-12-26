import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import {
  ADD_MAX_PICTURES,
  IMAGE_MAX_BYTES,
  MAX_MISSIONS,
  TEXT_MAX,
} from "../shared/limits";
import { HOUR_MS } from "../shared/time";
import { api } from "./_generated/api";
import {
  addRound,
  ADMIN,
  jpeg,
  must,
  newEvent,
  NOW,
  read,
  repairWithOtherAngel,
  restoreWorld,
  runningGame,
  stubWorld,
} from "./testing.helper";
import type { Backend, Key } from "./testing.helper";

beforeEach(stubWorld);
afterEach(restoreWorld);

function add(t: Backend, key: Key, ...names: string[]) {
  return t.mutation(api.admin.players.importRows, {
    ...key,
    rows: names.map((name) => ({ name })),
  });
}

function addMission(t: Backend, key: Key, title = "任務") {
  return t.mutation(api.admin.missions.save, {
    ...key,
    body: "",
    missionId: null,
    title,
  });
}

function filesOf(t: Backend) {
  return t.run(
    async (ctx) => (await ctx.db.system.query("_storage").collect()).length
  );
}

describe("importing", () => {
  it("gives everyone their own link and PIN, and an empty assignment", async () => {
    const { key, t } = await newEvent();
    await t.mutation(api.admin.players.importRows, {
      ...key,
      rows: [{ displayName: "大明", name: "王大明" }, { name: "李小美" }],
    });
    const links = await t.mutation(api.admin.players.credentials, key);
    expect(new Set(links.map(({ pin }) => pin)).size).toBe(2);
    expect(new Set(links.map(({ linkCode }) => linkCode)).size).toBe(2);
    expect(await read(t, key)).toMatchObject({
      answers: [{ wardId: null }, { wardId: null }],
      players: [{ displayName: "大明", name: "王大明" }, { name: "李小美" }],
    });
  });

  it("writes nothing when one row is wrong", async () => {
    const { key, t } = await newEvent();
    await add(t, key, "王大明");
    expect(await add(t, key, "李小美", " 王大明 ", ADMIN.name)).toEqual({
      added: 0,
      problems: [
        { index: 1, problem: "duplicate" },
        { index: 2, problem: "reserved" },
      ],
    });
    expect((await read(t, key)).players).toHaveLength(1);
  });

  it("is over once the game runs", async () => {
    const { key, t } = await runningGame();
    await expect(add(t, key, "戊")).rejects.toThrow("wrong-state");
  });
});

describe("the roster", () => {
  it("refuses a taken name, and frees everything of who is removed", async () => {
    const { key, t } = await newEvent();
    await add(t, key, "甲", "乙", "丙");
    const { pairing, players } = await read(t, key);
    const [first, second] = players.map(({ id }) => id);
    await expect(
      t.mutation(api.admin.players.rename, {
        ...key,
        name: "乙",
        playerId: must(first),
      })
    ).rejects.toThrow("name-taken");

    await t.mutation(api.admin.pairing.randomize, {
      ...key,
      expectedVersion: pairing.version,
      mode: "all",
    });
    await t.mutation(api.admin.players.remove, {
      ...key,
      playerId: must(second),
    });
    const after = await read(t, key);
    expect(after.players).toHaveLength(2);
    expect(after.answers).toHaveLength(2);
    expect(after.pairing.withoutWard).toBe(1);
  });

  it("signs a person out everywhere with a new PIN", async () => {
    const { key, person, t } = await runningGame();
    const { id, token } = person("甲");
    await t.mutation(api.admin.players.resetPin, { ...key, playerId: id });
    await expect(t.query(api.player.home, { token })).rejects.toThrow(
      "signed-out"
    );
  });

  it("opens a locked link with a new PIN", async () => {
    const { key, person, t } = await runningGame();
    const { id } = person("甲");
    const mine = async () =>
      must(
        (await t.mutation(api.admin.players.credentials, key)).find(
          ({ playerId }) => playerId === id
        )
      );
    const login = async (pin: string) =>
      await t.mutation(api.auth.loginByLink, {
        linkCode: (await mine()).linkCode,
        pin,
      });
    for (let attempt = 0; attempt < 5; attempt++) {
      await login("x");
    }
    expect(await login(must((await mine()).pin))).toMatchObject({
      reason: "locked",
    });
    await t.mutation(api.admin.players.resetPin, { ...key, playerId: id });
    expect(await login(must((await mine()).pin))).toMatchObject({ ok: true });
  });

  it("comes back from a lost key, one new PIN at a time", async () => {
    const { key, person, t } = await runningGame();
    const { id } = person("甲");
    const roster = () => t.mutation(api.admin.players.credentials, key);
    const mine = async () =>
      must((await roster()).find(({ playerId }) => playerId === id));
    const { linkCode, name, pin: old } = await mine();
    const pin = must(old);
    vi.stubEnv("PIN_KEY", btoa("n".repeat(32)));

    // No error: one would leave the wrong tries uncounted.
    expect(
      await t.mutation(api.auth.loginByLink, { linkCode, pin })
    ).toMatchObject({ reason: "wrong" });
    expect(
      await t.mutation(api.auth.loginAtFront, { name, pin })
    ).toMatchObject({ reason: "wrong" });
    expect((await roster()).every((one) => one.pin === null)).toBe(true);

    await t.mutation(api.admin.players.resetPin, { ...key, playerId: id });
    expect(
      await t.mutation(api.auth.loginByLink, {
        linkCode,
        pin: must((await mine()).pin),
      })
    ).toMatchObject({ ok: true });
    expect((await roster()).filter((one) => one.pin !== null)).toHaveLength(1);
  });

  it("does not touch a person of another event", async () => {
    const { key, person, t } = await runningGame();
    const eventId = await t.mutation(api.admin.events.create, {
      description: "",
      name: "別場",
      token: key.token,
    });
    await expect(
      t.mutation(api.admin.players.resetPin, {
        eventId,
        playerId: person("甲").id,
        token: key.token,
      })
    ).rejects.toThrow("not-found");
  });

  it("has nobody who left before the start: they are deleted", async () => {
    const { key, t } = await newEvent();
    await t.mutation(api.admin.players.importRows, {
      ...key,
      rows: [{ name: "甲" }],
    });
    const { players } = await read(t, key);
    await expect(
      t.mutation(api.admin.players.setLeft, {
        ...key,
        countsInScore: true,
        hasLeft: true,
        playerId: must(players[0]).id,
      })
    ).rejects.toThrow("wrong-state");
  });

  it("tells that a PIN is new, so that an invite shown elsewhere is not used", async () => {
    const { key, person, t } = await runningGame();
    const { id } = person("甲");
    const live = async () =>
      new Map(
        (await read(t, key, false)).players.map((p) => [p.id, p.pinChangedAt])
      );
    const invites = await t.mutation(api.admin.players.credentials, key);
    const before = await live();
    expect(
      invites.every((one) => one.pinChangedAt === before.get(one.playerId))
    ).toBe(true);
    await t.mutation(api.admin.players.resetPin, { ...key, playerId: id });
    const after = await live();
    const stale = invites.filter(
      (one) => one.pinChangedAt !== after.get(one.playerId)
    );
    expect(stale.map(({ playerId }) => playerId)).toEqual([id]);
  });

  it("counts someone again when they come back", async () => {
    const { key, person, t } = await runningGame();
    const playerId = person("甲").id;
    const set = (hasLeft: boolean, countsInScore: boolean) =>
      t.mutation(api.admin.players.setLeft, {
        ...key,
        countsInScore,
        hasLeft,
        playerId,
      });
    const row = async () =>
      (await read(t, key)).players.find(({ id }) => id === playerId);
    await set(true, false);
    expect(await row()).toMatchObject({ countsInScore: false, hasLeft: true });
    await set(false, false);
    expect(await row()).toMatchObject({ countsInScore: true, hasLeft: false });
  });

  it("no longer changes what counts once the reveal began", async () => {
    const { key, person, t } = await runningGame();
    await t.run((ctx) =>
      ctx.db.patch("events", key.eventId, { status: "reveal" })
    );
    const set = (hasLeft: boolean, countsInScore: boolean) =>
      t.mutation(api.admin.players.setLeft, {
        ...key,
        countsInScore,
        hasLeft,
        playerId: person("甲").id,
      });
    await expect(set(true, false)).rejects.toThrow("wrong-state");
    await expect(set(true, true)).resolves.toBeNull();
    await expect(set(false, true)).resolves.toBeNull();
  });
});

describe("without showing answers", () => {
  it("the page is the same whatever the pairing and whoever was guessed", async () => {
    const game = await runningGame();
    const { key, person, round, t } = game;
    const guess = (target: string) =>
      t.mutation(api.player.saveGuess, {
        reason: "直覺猜的",
        roundId: round(1),
        targetId: person(target).id,
        token: person("甲").token,
      });
    const hidden = async () => {
      const { pairing, ...rest } = await read(t, key, false);
      return { ...rest, pairing: { ...pairing, version: 0 } };
    };
    await guess("丁");
    const before = await hidden();
    expect(before.answers).toBeNull();

    await guess("乙");
    await repairWithOtherAngel(game);
    expect(await hidden()).toEqual(before);
    expect((await read(t, key)).answers).not.toBeNull();
  });

  it("never sends a PIN or a personal link in the live query", async () => {
    const { key, t } = await runningGame();
    const links = await t.mutation(api.admin.players.credentials, key);
    const text = JSON.stringify(await read(t, key));
    for (const { linkCode, pin } of links) {
      expect(text).not.toContain(linkCode);
      expect(text).not.toContain(`"${pin}"`);
    }
  });
});

describe("pairing", () => {
  it("pairs, deals, and refuses what was drawn up from an older version", async () => {
    const { key, t } = await newEvent();
    await add(t, key, "甲", "乙", "丙", "丁", "戊");
    const { version } = (await read(t, key)).pairing;
    await expect(
      t.mutation(api.admin.pairing.deal, { ...key, expectedVersion: version })
    ).rejects.toThrow("no-missions");
    await addMission(t, key, "一");
    await addMission(t, key, "二");

    const draw = (expectedVersion: number) =>
      t.mutation(api.admin.pairing.randomize, {
        ...key,
        expectedVersion,
        mode: "fill",
      });
    await draw(version);
    await expect(draw(version)).rejects.toThrow("stale");
    expect(
      await t.mutation(api.admin.pairing.deal, {
        ...key,
        expectedVersion: version + 1,
      })
    ).toEqual({ dealt: 5, repeated: 3 });
    expect((await read(t, key)).pairing).toMatchObject({
      mutual: 0,
      rings: [5],
      withoutMission: 0,
      withoutWard: 0,
    });
  });

  it("says so when the people left over cannot be paired", async () => {
    const { key, t } = await newEvent();
    await add(t, key, "甲", "乙", "丙", "丁", "戊");
    const { pairing, players } = await read(t, key);
    const [a, b, c, d, e] = players.map(({ id }) => must(id));
    const ring = new Map([
      [a, b],
      [b, c],
      [c, a],
    ]);
    await t.mutation(api.admin.pairing.save, {
      ...key,
      expectedVersion: pairing.version,
      rows: [a, b, c, d, e].map((angelId) => ({
        angelId: must(angelId),
        missionId: null,
        wardId: ring.get(angelId) ?? null,
      })),
    });
    await expect(
      t.mutation(api.admin.pairing.randomize, {
        ...key,
        expectedVersion: pairing.version + 1,
        mode: "fill",
      })
    ).rejects.toThrow("pairing-impossible");
  });

  it("stays complete and legal while the game runs", async () => {
    const { key, t } = await runningGame();
    const { answers, pairing } = await read(t, key);
    const rows = must(answers);
    const save = (next: typeof rows) =>
      t.mutation(api.admin.pairing.save, {
        ...key,
        expectedVersion: pairing.version,
        rows: next,
      });
    const [first, second, third, last] = rows;
    if (!first || !second || !third || !last) {
      throw new Error("four people");
    }
    await expect(
      save([{ ...first, wardId: null }, second, third, last])
    ).rejects.toThrow("pairing-invalid");
    await expect(
      save([{ ...first, missionId: null }, second, third, last])
    ).rejects.toThrow("pairing-invalid");
    await expect(save([second, third, last])).rejects.toThrow(
      "pairing-invalid"
    );
    // 甲 ↔ 乙 and 丙 ↔ 丁
    await expect(
      save([
        { ...first, wardId: second.angelId },
        { ...second, wardId: first.angelId },
        { ...third, wardId: last.angelId },
        { ...last, wardId: third.angelId },
      ])
    ).rejects.toThrow("pairing-invalid");
    // A refusal did not use up the version.
    await expect(save(rows)).resolves.toBeNull();
  });
});

describe("cards", () => {
  it("cannot be removed while somebody has them", async () => {
    const { key, t } = await runningGame();
    const { missions } = await read(t, key);
    await expect(
      t.mutation(api.admin.missions.remove, {
        ...key,
        missionId: must(missions[0]).id,
      })
    ).rejects.toThrow("in-use");
  });

  it("take a real picture only, and leave no file behind", async () => {
    const { key, t } = await newEvent();
    const missionId = await addMission(t, key);
    const set = (bytes: ArrayBuffer | null) =>
      t.mutation(api.admin.missions.setImage, { ...key, bytes, missionId });

    await set(jpeg());
    await set(jpeg());
    expect(await filesOf(t)).toBe(1);
    await expect(set(jpeg(IMAGE_MAX_BYTES + 1))).rejects.toThrow("bad-image");
    await expect(
      set(new TextEncoder().encode("<svg></svg>").buffer as ArrayBuffer)
    ).rejects.toThrow("bad-image");
    expect(await filesOf(t)).toBe(1);

    await t.mutation(api.admin.missions.remove, { ...key, missionId });
    expect(await filesOf(t)).toBe(0);
  });
});

describe("cards added together", () => {
  const cards = (count: number, from = 0) =>
    Array.from({ length: count }, (_, at) => ({
      body: " 說明 ",
      title: `任務 ${from + at + 1}`,
    }));

  it("come in the order given, with their text cleaned", async () => {
    const { key, t } = await newEvent();
    await addMission(t, key, "原本的");
    expect(
      await t.mutation(api.admin.missions.addMany, { ...key, cards: cards(2) })
    ).toBe(2);
    const { missions } = await read(t, key);
    expect(missions.map(({ body, title }) => [title, body])).toEqual([
      ["原本的", ""],
      ["任務 1", "說明"],
      ["任務 2", "說明"],
    ]);
  });

  it("are all refused when one is wrong or there is no room", async () => {
    const { key, t } = await newEvent();
    const addCards = (list: { body: string; title: string }[]) =>
      t.mutation(api.admin.missions.addMany, { ...key, cards: list });

    await expect(addCards([])).rejects.toThrow("limit-reached");
    await expect(addCards(cards(MAX_MISSIONS + 1))).rejects.toThrow(
      "limit-reached"
    );
    await expect(
      addCards([...cards(2), { body: "", title: " " }])
    ).rejects.toThrow("invalid-text");
    await expect(
      addCards([{ body: "字".repeat(TEXT_MAX.missionBody + 1), title: "太長" }])
    ).rejects.toThrow("invalid-text");
    expect((await read(t, key)).missions).toHaveLength(0);

    await addCards(cards(MAX_MISSIONS - 1));
    await expect(addCards(cards(2, MAX_MISSIONS))).rejects.toThrow(
      "limit-reached"
    );
    expect((await read(t, key)).missions).toHaveLength(MAX_MISSIONS - 1);
    await expect(addCards(cards(1, MAX_MISSIONS))).resolves.toBe(1);
  });

  it("leave out what the event already has, at no cost", async () => {
    const { key, t } = await newEvent();
    const addCards = (
      list: { body: string; image?: ArrayBuffer; title: string }[]
    ) => t.mutation(api.admin.missions.addMany, { ...key, cards: list });
    const first = { body: "", image: jpeg(), title: "有圖" };
    const second = { body: "", image: jpeg(), title: "也有圖" };

    await expect(addCards([first])).resolves.toBe(1);
    // The same again, as from another tab: nothing, and not a refusal.
    await expect(addCards([first])).resolves.toBe(0);
    // With spaces around it, it is still the same title.
    await expect(addCards([{ ...first, title: " 有圖 " }])).resolves.toBe(0);
    await expect(addCards([first, second, second])).resolves.toBe(1);
    const { missions } = await read(t, key);
    expect(missions.map(({ title }) => title)).toEqual(["有圖", "也有圖"]);
    expect(await filesOf(t)).toBe(2);

    // What is left out counts neither towards the ten pictures nor the room.
    const many = Array.from({ length: ADD_MAX_PICTURES }, (_, at) => ({
      body: "",
      image: jpeg(),
      title: `更多 ${at}`,
    }));
    await expect(addCards([first, second, ...many])).resolves.toBe(
      ADD_MAX_PICTURES
    );
    expect(await filesOf(t)).toBe(ADD_MAX_PICTURES + 2);
  });

  it("bring their pictures, each a file of the event's own", async () => {
    const { key, t } = await newEvent();
    await t.mutation(api.admin.missions.addMany, {
      ...key,
      cards: [
        { body: "", image: jpeg(), title: "有圖" },
        { body: "", title: "沒圖" },
        { body: "", image: jpeg(), title: "也有圖" },
      ],
    });
    const { missions } = await read(t, key);
    expect(missions.map(({ imageUrl }) => imageUrl !== null)).toEqual([
      true,
      false,
      true,
    ]);
    expect(await filesOf(t)).toBe(2);

    await t.mutation(api.admin.missions.remove, {
      ...key,
      missionId: must(missions[0]).id,
    });
    expect(await filesOf(t)).toBe(1);
  });

  it("leave nothing behind when one picture is refused", async () => {
    const { key, t } = await newEvent();
    const withPicture = (image: ArrayBuffer) =>
      t.mutation(api.admin.missions.addMany, {
        ...key,
        cards: [
          { body: "", image: jpeg(), title: "好的" },
          { body: "", image, title: "不行的" },
        ],
      });
    await expect(withPicture(jpeg(IMAGE_MAX_BYTES + 1))).rejects.toThrow(
      "bad-image"
    );
    // What a server may answer for a path without a file: a page, not a picture.
    await expect(
      withPicture(
        new TextEncoder().encode("<!doctype html>").buffer as ArrayBuffer
      )
    ).rejects.toThrow("bad-image");
    expect((await read(t, key)).missions).toHaveLength(0);
    expect(await filesOf(t)).toBe(0);
  });

  it("take ten pictures a call, which is all that Convex stores at once", async () => {
    const { key, t } = await newEvent();
    const addCards = (
      list: { body: string; image?: ArrayBuffer; title: string }[]
    ) => t.mutation(api.admin.missions.addMany, { ...key, cards: list });
    const withPictures = (count: number, from = 0) =>
      Array.from({ length: count }, (_, at) => ({
        body: "",
        image: jpeg(),
        title: `有圖 ${from + at}`,
      }));

    await expect(addCards(withPictures(ADD_MAX_PICTURES + 1))).rejects.toThrow(
      "limit-reached"
    );
    expect(await filesOf(t)).toBe(0);
    // Cards without a picture do not count towards the ten.
    await expect(
      addCards([...withPictures(ADD_MAX_PICTURES), ...cards(5)])
    ).resolves.toBe(ADD_MAX_PICTURES + 5);
    expect(await filesOf(t)).toBe(ADD_MAX_PICTURES);
  });

  it("take a whole event of pictures in a row, and not much more", async () => {
    const { key, t } = await newEvent();
    const addPictures = (count: number, from: number) =>
      t.mutation(api.admin.missions.addMany, {
        ...key,
        cards: Array.from({ length: count }, (_, at) => ({
          body: "",
          image: jpeg(),
          title: `任務 ${from + at}`,
        })),
      });
    for (let from = 0; from < MAX_MISSIONS; from += ADD_MAX_PICTURES) {
      await addPictures(ADD_MAX_PICTURES, from);
    }
    expect(await filesOf(t)).toBe(MAX_MISSIONS);
    // Room for two more, which the limit of cards would refuse otherwise.
    for (const { id } of (await read(t, key)).missions.slice(0, 2)) {
      await t.mutation(api.admin.missions.remove, { ...key, missionId: id });
    }
    await expect(addPictures(2, MAX_MISSIONS)).rejects.toThrow("too-fast");
    // Neither are the ones that are here already, however many are sent.
    await expect(addPictures(ADD_MAX_PICTURES, 2)).resolves.toBe(0);
    // Cards without a picture are not counted.
    await expect(
      t.mutation(api.admin.missions.addMany, {
        ...key,
        cards: cards(2, MAX_MISSIONS),
      })
    ).resolves.toBe(2);
  });

  it("are refused once the event has been revealed", async () => {
    const { key, t } = await runningGame();
    await expect(
      t.mutation(api.admin.missions.addMany, { ...key, cards: cards(1) })
    ).resolves.toBe(1);
    await t.run(async (ctx) => {
      await ctx.db.patch("events", key.eventId, { status: "reveal" });
    });
    await expect(
      t.mutation(api.admin.missions.addMany, { ...key, cards: cards(1) })
    ).rejects.toThrow("wrong-state");
  });
});

describe("once the reveal began", () => {
  it.each(["reveal", "finished"] as const)(
    "nothing that the score comes from can change (%s)",
    async (status) => {
      const { key, person, round, t } = await runningGame();
      const { answers, missions, pairing } = await read(t, key);
      const { id: missionId } = must(missions[0]);
      const playerId = person("甲").id;
      const { token } = person("甲");
      await t.run((ctx) => ctx.db.patch("events", key.eventId, { status }));
      const { missions: cards, pairing: pairs, players, rounds } = api.admin;
      const card = { body: "", title: "新的" };
      const version = { ...key, expectedVersion: pairing.version };
      const calls = [
        () => t.mutation(pairs.save, { ...version, rows: must(answers) }),
        () => t.mutation(pairs.randomize, { ...version, mode: "all" }),
        () => t.mutation(pairs.deal, version),
        () => t.mutation(players.importRows, { ...key, rows: [] }),
        () => t.mutation(players.remove, { ...key, playerId }),
        () => t.mutation(players.rename, { ...key, name: "戊", playerId }),
        () => t.mutation(cards.save, { ...key, ...card, missionId }),
        () => t.mutation(cards.setImage, { ...key, bytes: null, missionId }),
        () => t.mutation(cards.remove, { ...key, missionId }),
        () => addRound(t, key, 3, 4),
        () => t.mutation(rounds.remove, { ...key, roundId: round(2) }),
        () => t.mutation(rounds.setMaxGuesses, { ...key, max: null }),
        () => t.mutation(api.player.saveLog, { text: "晚了", token }),
        () => t.mutation(api.player.setLogPhoto, { bytes: null, token }),
        () => t.mutation(api.player.setAvatar, { bytes: null, token }),
        () =>
          t.mutation(api.player.saveDisplayName, { displayName: "戊", token }),
        () =>
          t.mutation(api.player.saveGuess, {
            reason: "理由",
            roundId: round(1),
            targetId: person("丙").id,
            token,
          }),
      ];
      for (const call of calls) {
        await expect(call()).rejects.toThrow("wrong-state");
      }
    }
  );
});

describe("rounds", () => {
  it("are numbered by time, and refused where they overlap", async () => {
    const { key, t } = await newEvent();
    await addRound(t, key, 5, 6);
    await addRound(t, key, 1, 2);
    const { rounds } = await read(t, key);
    expect(rounds.map(({ number, startsAt }) => [number, startsAt])).toEqual([
      [1, NOW + HOUR_MS],
      [2, NOW + 5 * HOUR_MS],
    ]);
    await expect(addRound(t, key, 1, 3)).rejects.toThrow("round-overlap");
    await expect(addRound(t, key, 2, 2)).rejects.toThrow("round-length");
    await expect(addRound(t, key, 2, 2.5)).rejects.toThrow("round-hour");
  });

  it("keep their order while the game runs, though times may move", async () => {
    const { key, round, t } = await runningGame();
    await expect(addRound(t, key, 5, 6, round(1))).rejects.toThrow(
      "round-order"
    );
    await expect(addRound(t, key, -3, -2, round(1))).resolves.toBeNull();
    await expect(addRound(t, key, 4, 5)).resolves.toBeNull();
    expect((await read(t, key)).rounds).toHaveLength(3);
  });

  it("cannot be removed with a guess in them, nor the last one", async () => {
    const { key, person, round, t } = await runningGame();
    await t.mutation(api.player.saveGuess, {
      reason: "直覺",
      roundId: round(1),
      targetId: person("乙").id,
      token: person("甲").token,
    });
    const remove = (number: number) =>
      t.mutation(api.admin.rounds.remove, { ...key, roundId: round(number) });
    await expect(remove(1)).rejects.toThrow("in-use");
    await expect(remove(2)).resolves.toBeNull();
    await t.run(async (ctx) => {
      for (const { _id } of await ctx.db.query("guesses").collect()) {
        await ctx.db.delete("guesses", _id);
      }
    });
    await expect(remove(1)).rejects.toThrow("round-count");
  });

  it("cannot limit guesses below what somebody did", async () => {
    const { key, person, round, t } = await runningGame();
    const guess = (number: number) =>
      t.mutation(api.player.saveGuess, {
        reason: "直覺",
        roundId: round(number),
        targetId: person("乙").id,
        token: person("甲").token,
      });
    await guess(1);
    vi.setSystemTime(NOW + HOUR_MS);
    await guess(2);
    const limit = (max: number | null) =>
      t.mutation(api.admin.rounds.setMaxGuesses, { ...key, max });
    await expect(limit(1)).rejects.toThrow("max-too-low");
    await expect(limit(2)).resolves.toBeNull();
    await expect(limit(null)).resolves.toBeNull();
  });
});

describe("starting", () => {
  it("answers all that is missing, and stays a draft", async () => {
    const { key, t } = await newEvent();
    await add(t, key, "甲", "乙");
    expect(await t.mutation(api.admin.events.start, key)).toEqual({
      missing: [
        { count: 2, kind: "players" },
        { count: 0, kind: "rounds" },
        { count: 2, kind: "ward" },
        { count: 2, kind: "mission" },
      ],
    });
    expect((await read(t, key)).event.status).toBe("draft");
  });

  it("happens once", async () => {
    const { key, t } = await runningGame();
    expect((await read(t, key)).event.status).toBe("active");
    await expect(t.mutation(api.admin.events.start, key)).rejects.toThrow(
      "wrong-state"
    );
  });
});
