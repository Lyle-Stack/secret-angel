import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { HOUR_MS } from "../shared/time";
import { api } from "./_generated/api";
import type { Doc } from "./_generated/dataModel";
import {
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

beforeEach(stubWorld);
afterEach(restoreWorld);

type Game = Awaited<ReturnType<typeof runningGame>>;

function guess(
  { person, round, t }: Game,
  who: string,
  target: string,
  { number = 1, reason = "直覺" } = {}
) {
  return t.mutation(api.player.saveGuess, {
    reason,
    roundId: round(number),
    targetId: person(target).id,
    token: person(who).token,
  });
}

function homeOf({ person, t }: Game, who: string) {
  return t.query(api.player.home, { token: person(who).token });
}

function setStatus({ key, t }: Game, status: Doc<"events">["status"]) {
  return t.run((ctx) => ctx.db.patch("events", key.eventId, { status }));
}

function leave(
  { key, person, t }: Game,
  who: string,
  { countsInScore = true, hasLeft = true } = {}
) {
  return t.mutation(api.admin.players.setLeft, {
    ...key,
    countsInScore,
    hasLeft,
    playerId: person(who).id,
  });
}

describe("a player's home", () => {
  it("holds nothing of the game in a draft", async () => {
    const { key, t } = await newEvent();
    await t.mutation(api.admin.players.importRows, {
      ...key,
      rows: [{ name: "甲" }],
    });
    const [link] = await t.mutation(api.admin.players.credentials, key);
    const login = await t.mutation(api.auth.loginByLink, {
      linkCode: must(link).linkCode,
      pin: must(must(link).pin),
    });
    const home = await t.query(api.player.home, {
      token: login.ok ? login.token : "",
    });
    expect(home).toMatchObject({ event: { status: "draft" }, game: null });
  });

  it("shows the ward and the card, and everyone else by display name", async () => {
    const game = await runningGame(["丙", "Bob", "甲", "Amy"]);
    const home = must((await homeOf(game, "丙")).game);
    expect(home.ward).toMatchObject({ displayName: "Bob", name: "Bob" });
    expect(home.mission).toMatchObject({ body: "內容", title: "任務" });
    const names = home.people.map(({ displayName }) => displayName);
    expect(names).toHaveLength(3);
    expect(names).not.toContain("丙");
    expect(names).toEqual(
      names.toSorted((a, b) => a.localeCompare(b, "zh-Hant"))
    );
  });

  // The strongest form of "does not tell": change the secret, and not one
  // character of the page changes.
  for (const status of ["active", "reveal", "finished"] as const) {
    it(`is the same whoever their angel is and whoever guessed them (${status})`, async () => {
      const game = await runningGame();
      await guess(game, "甲", "丁");
      const homeWhile = async () => {
        await setStatus(game, status);
        const home = await homeOf(game, "甲");
        await setStatus(game, "active");
        return home;
      };
      const before = await homeWhile();

      await repairWithOtherAngel(game);
      await guess(game, "乙", "甲", { reason: "秘密理由" });
      await guess(game, "丙", "甲");
      expect(await homeWhile()).toEqual(before);
      expect(must(before.game).people).toHaveLength(
        status === "active" ? 3 : 0
      );
    });
  }

  it("names who left while the game runs, and masks them afterwards", async () => {
    const game = await runningGame();
    await guess(game, "甲", "乙");
    await leave(game, "乙", { countsInScore: false });
    const before = must((await homeOf(game, "甲")).game);
    expect(before.people.find((p) => p.displayName === "乙")).toMatchObject({
      hasLeft: true,
    });
    expect(before.ward).toMatchObject({ name: "乙" });

    await setStatus(game, "reveal");
    const after = await homeOf(game, "甲");
    expect(must(after.game).ward).toEqual({ kind: "left" });
    expect(must(after.game).guesses[0]?.target).toEqual({ kind: "left" });
    expect(JSON.stringify(after)).not.toContain(game.person("乙").id);
    // They still see their own page.
    expect((await homeOf(game, "乙")).me).toMatchObject({ name: "乙" });
  });
});

describe("guessing", () => {
  it("keeps one guess per round, changed as often as they like", async () => {
    const game = await runningGame();
    await guess(game, "甲", "乙", { reason: "第一次" });
    await guess(game, "甲", "丙", { reason: " 第二次 " });
    expect(must((await homeOf(game, "甲")).game).guesses).toMatchObject([
      { reason: "第二次", target: { displayName: "丙" } },
    ]);
  });

  it("is open from the first moment of a round to just before its end", async () => {
    const game = await runningGame();
    await expect(guess(game, "甲", "乙", { number: 2 })).rejects.toThrow(
      "round-not-open"
    );
    vi.setSystemTime(NOW + HOUR_MS - 1000);
    await expect(guess(game, "甲", "乙")).resolves.toBeNull();
    vi.setSystemTime(NOW + HOUR_MS);
    await expect(guess(game, "甲", "丙")).rejects.toThrow("round-closed");
    await expect(guess(game, "甲", "丙", { number: 2 })).resolves.toBeNull();
  });

  it("is refused outside a running game", async () => {
    const game = await runningGame();
    await setStatus(game, "reveal");
    await expect(guess(game, "甲", "乙")).rejects.toThrow("wrong-state");
  });

  it("refuses oneself, a thin reason, and someone of another event", async () => {
    const game = await runningGame();
    await expect(guess(game, "甲", "甲")).rejects.toThrow("target-unavailable");
    await expect(guess(game, "甲", "乙", { reason: " 一 " })).rejects.toThrow(
      "invalid-text"
    );
    const eventId = await game.t.mutation(api.admin.events.create, {
      description: "",
      name: "別場",
      token: game.key.token,
    });
    const elsewhere = { eventId, token: game.key.token };
    await game.t.mutation(api.admin.players.importRows, {
      ...elsewhere,
      rows: [{ name: "外人" }],
    });
    const [stranger] = (await read(game.t, elsewhere)).players;
    await expect(
      game.t.mutation(api.player.saveGuess, {
        reason: "直覺",
        roundId: game.round(1),
        targetId: must(stranger).id,
        token: game.person("甲").token,
      })
    ).rejects.toThrow("target-unavailable");
  });

  it("holds to the limit on naming the same person", async () => {
    const game = await runningGame();
    await game.t.mutation(api.admin.rounds.setMaxGuesses, {
      ...game.key,
      max: 1,
    });
    await guess(game, "甲", "乙");
    vi.setSystemTime(NOW + HOUR_MS);
    await expect(guess(game, "甲", "乙", { number: 2 })).rejects.toThrow(
      "target-limit"
    );
  });

  it("stops for who left, and for naming them, but keeps what was sent", async () => {
    const game = await runningGame();
    await guess(game, "甲", "乙", { reason: "原本的" });
    await leave(game, "乙");
    await expect(guess(game, "乙", "甲")).rejects.toThrow("you-left");
    await expect(guess(game, "丙", "乙")).rejects.toThrow("target-unavailable");
    // The reason alone may still change.
    await expect(
      guess(game, "甲", "乙", { reason: "新理由" })
    ).resolves.toBeNull();
  });
});

describe("their own things", () => {
  it("keep the log when the ward changes", async () => {
    const game = await runningGame();
    const { key, person, t } = game;
    const { token } = person("甲");
    await t.mutation(api.player.saveLog, { text: " 送了早餐 ", token });
    await t.mutation(api.player.setLogPhoto, { bytes: jpeg(), token });
    const { answers, pairing } = await read(t, key);
    const [a, b, c, d] = must(answers);
    if (!a || !b || !c || !d) {
      throw new Error("four people");
    }
    // The ring the other way round.
    await t.mutation(api.admin.pairing.save, {
      ...key,
      expectedVersion: pairing.version,
      rows: [
        { ...a, wardId: d.angelId },
        { ...b, wardId: a.angelId },
        { ...c, wardId: b.angelId },
        { ...d, wardId: c.angelId },
      ],
    });
    const home = must((await homeOf(game, "甲")).game);
    expect(home.ward).toMatchObject({ name: "丁" });
    expect(home.log).toMatchObject({ text: "送了早餐" });
    expect(must(home.log).photoUrl).not.toBeNull();

    await t.mutation(api.player.setLogPhoto, { bytes: null, token });
    const after = must((await homeOf(game, "甲")).game);
    expect(after.log).toMatchObject({ photoUrl: null, text: "送了早餐" });
  });

  it("refuse a display name somebody has, as either of their names", async () => {
    const { person, t } = await runningGame();
    const rename = (who: string, displayName: string) =>
      t.mutation(api.player.saveDisplayName, {
        displayName,
        token: person(who).token,
      });
    await rename("甲", "Ａngel");
    await expect(rename("乙", "angel")).rejects.toThrow("name-taken");
    await expect(rename("乙", "丙")).rejects.toThrow("name-taken");
    await expect(rename("甲", "甲")).resolves.toBeNull();
  });

  it("can still change for who left, until the reveal", async () => {
    const game = await runningGame();
    const { person, t } = game;
    const { token } = person("甲");
    await leave(game, "甲");
    await t.mutation(api.player.saveLog, { text: "離開前做的", token });
    await t.mutation(api.player.setLogPhoto, { bytes: jpeg(), token });
    await t.mutation(api.player.setAvatar, { bytes: jpeg(), token });
    await t.mutation(api.player.saveDisplayName, { displayName: "新", token });
    const { game: mine, me } = await homeOf(game, "甲");
    expect(must(mine).log).toMatchObject({ text: "離開前做的" });
    expect(me.displayName).toBe("新");
    await setStatus(game, "reveal");
    await expect(
      t.mutation(api.player.saveLog, { text: "晚了", token })
    ).rejects.toThrow("wrong-state");
  });

  it("cannot change once the reveal began", async () => {
    const game = await runningGame();
    const { token } = game.person("甲");
    await setStatus(game, "reveal");
    const { t } = game;
    await expect(
      t.mutation(api.player.saveDisplayName, { displayName: "新", token })
    ).rejects.toThrow("wrong-state");
    await expect(
      t.mutation(api.player.saveLog, { text: "新", token })
    ).rejects.toThrow("wrong-state");
    await expect(
      t.mutation(api.player.setAvatar, { bytes: jpeg(), token })
    ).rejects.toThrow("wrong-state");
  });

  it("are limited in how often they are sent", async () => {
    const { person, t } = await runningGame();
    const { token } = person("甲");
    const send = () =>
      t.mutation(api.player.setAvatar, { bytes: jpeg(), token });
    for (let index = 0; index < 5; index++) {
      await send();
    }
    await expect(send()).rejects.toThrow("too-fast");
  });
});
