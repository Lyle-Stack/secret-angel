import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

import { HOUR_MS } from "../shared/time";
import { api, internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import {
  addRound,
  jpeg,
  must,
  NOW,
  read,
  restoreWorld,
  runningGame,
  stubWorld,
} from "./testing.helper";

beforeEach(stubWorld);
afterEach(restoreWorld);

type Game = Awaited<ReturnType<typeof runningGame>>;

/** Who each person names, in round 1 and then in round 2. */
type Guesses = Record<string, readonly (string | null)[]>;

/** 甲 guards 乙, 乙 guards 丙, 丙 guards 丁 and 丁 guards 甲. */
const GUESSES: Guesses = {
  丁: ["丙", "丙"],
  丙: ["甲", null],
  乙: ["丙", "甲"],
  甲: ["丙", "乙"],
};

/** Everyone guessed and wrote a log, and the last round is over. */
async function finishedRounds(guesses: Guesses = GUESSES): Promise<Game> {
  const game = await runningGame();
  const { person, round, t } = game;
  for (const { name, token } of game.people) {
    await t.mutation(api.player.saveLog, { text: `紀錄-${name}`, token });
    await t.mutation(api.player.setLogPhoto, { bytes: jpeg(), token });
  }
  for (const number of [1, 2]) {
    vi.setSystemTime(NOW + (number - 1) * HOUR_MS);
    for (const { name, token } of game.people) {
      const target = guesses[name]?.[number - 1];
      if (target) {
        await t.mutation(api.player.saveGuess, {
          reason: `理由-${name}-${number}`,
          roundId: round(number),
          targetId: person(target).id,
          token,
        });
      }
    }
  }
  vi.setSystemTime(NOW + 2 * HOUR_MS);
  return game;
}

async function begun(guesses?: Guesses): Promise<Game> {
  const game = await finishedRounds(guesses);
  await game.t.mutation(api.admin.reveal.begin, game.key);
  return game;
}

function view({ key, t }: Game) {
  return t.query(api.reveal.view, key);
}

type Move = "all" | "back" | "next" | "stage";

/** Presses a button, standing where the event is. */
async function press(game: Game, ...moves: Move[]): Promise<void> {
  for (const move of moves) {
    const { shown, stage } = must((await view(game)).reveal).position;
    await game.t.mutation(api.admin.reveal.move, {
      ...game.key,
      from: { shown, stage },
      move,
    });
  }
}

const TO_SUMMARY: Move[] = ["all", "stage", "all", "stage", "all", "stage"];

describe("beginning", () => {
  it("is possible from the moment the last round ends", async () => {
    const { key, t } = await finishedRounds();
    vi.setSystemTime(NOW + 2 * HOUR_MS - 1);
    await expect(t.mutation(api.admin.reveal.begin, key)).rejects.toThrow(
      "rounds-not-over"
    );
    vi.setSystemTime(NOW + 2 * HOUR_MS);
    await t.mutation(api.admin.reveal.begin, key);
    await expect(t.mutation(api.admin.reveal.begin, key)).rejects.toThrow(
      "wrong-state"
    );
  });

  it("is possible at once when the rounds are moved to the past", async () => {
    const game = await finishedRounds();
    const { key, round, t } = game;
    vi.setSystemTime(NOW + HOUR_MS);
    await addRound(t, key, -1, 0, round(1));
    await addRound(t, key, 0, 1, round(2));
    await t.mutation(api.admin.reveal.begin, key);
    expect((await view(game)).reveal?.size).toBe(4);
  });

  it("freezes everything the reveal shows, and returning frees it", async () => {
    const { key, person, t } = await begun();
    const { token } = person("甲");
    const attempts = [
      () => t.mutation(api.player.saveLog, { text: "改", token }),
      () => t.mutation(api.player.setLogPhoto, { bytes: null, token }),
      () =>
        t.mutation(api.player.saveDisplayName, { displayName: "新", token }),
      () => t.mutation(api.player.setAvatar, { bytes: null, token }),
      () =>
        t.mutation(api.admin.players.rename, {
          ...key,
          name: "改名",
          playerId: person("甲").id,
        }),
      () => t.mutation(api.admin.rounds.setMaxGuesses, { ...key, max: null }),
      () => addRound(t, key, 5, 6),
    ];
    for (const attempt of attempts) {
      await expect(attempt()).rejects.toThrow("wrong-state");
    }
    await t.mutation(api.admin.reveal.cancel, key);
    for (const attempt of attempts) {
      await attempt();
    }
  });

  it("can be taken back only while nothing was shown", async () => {
    const game = await begun();
    await press(game, "next", "back");
    expect((await view(game)).reveal?.position).toMatchObject({ shown: 0 });
    await expect(
      game.t.mutation(api.admin.reveal.cancel, game.key)
    ).rejects.toThrow("already-revealed");
  });

  it("can be taken back after passing a round without guesses", async () => {
    const game = await begun({ 甲: [null, "乙"] });
    await press(game, "stage");
    expect((await view(game)).reveal?.stage).toEqual({
      kind: "round",
      number: 2,
    });
    await game.t.mutation(api.admin.reveal.cancel, game.key);
    expect((await read(game.t, game.key)).event.status).toBe("active");
  });
});

describe("the public view", () => {
  it("is empty before the reveal", async () => {
    const game = await finishedRounds();
    expect(await view(game)).toMatchObject({ results: null, reveal: null });
  });

  it("is the same for the organizer and for every player", async () => {
    const game = await begun();
    await press(game, "next", "next");
    const shown = await view(game);
    expect(shown.reveal?.items).toHaveLength(1);
    const { eventId } = game.key;
    for (const { token } of game.people) {
      expect(await game.t.query(api.reveal.view, { eventId, token })).toEqual(
        shown
      );
    }
  });

  it("is refused to a player of another event, and to nobody in particular", async () => {
    const game = await begun();
    const { players } = await game.t.mutation(internal.dev.seed, {
      players: 3,
    });
    const login = await game.t.mutation(
      api.auth.loginByLink,
      must(players[0] && { linkCode: players[0].linkCode, pin: players[0].pin })
    );
    const { eventId } = game.key;
    const token = login.ok ? login.token : "";
    await expect(
      game.t.query(api.reveal.view, { eventId, token })
    ).rejects.toThrow("not-found");
    await expect(
      game.t.query(api.reveal.view, { eventId, token: "x" })
    ).rejects.toThrow("signed-out");
  });

  it("gains one step at a time, with no answer before the truth", async () => {
    const game = await begun();
    const reasons = ["甲", "乙", "丙", "丁"].flatMap((name) =>
      [1, 2].map((number) => `理由-${name}-${number}`)
    );
    const seen = new Set<string>();
    for (const size of [4, 3]) {
      for (let shown = 1; shown <= size; shown++) {
        await press(game, "next");
        const text = JSON.stringify(await view(game));
        const onStage = reasons.filter((reason) => text.includes(reason));
        expect(onStage).toHaveLength(1);
        seen.add(must(onStage[0]));
        expect(text).not.toMatch(/紀錄-|任務|photoUrl/u);
      }
      await press(game, "stage");
    }
    expect(seen.size).toBe(7);
    expect(JSON.stringify(await view(game))).not.toMatch(/紀錄-|photoUrl/u);
    await press(game, "next");
    expect(JSON.stringify(await view(game)).match(/紀錄-/gu)).toHaveLength(1);
  });

  it("covers what the organizer hid", async () => {
    const game = await begun();
    const ids = await game.t.run(async (ctx) => ({
      guesses: await ctx.db.query("guesses").collect(),
      logs: await ctx.db.query("adventureLogs").collect(),
    }));
    for (const { _id } of ids.guesses) {
      await game.t.mutation(api.admin.content.setHidden, {
        ...game.key,
        isHidden: true,
        target: { guessId: _id },
      });
    }
    for (const { _id } of ids.logs) {
      await game.t.mutation(api.admin.content.setHidden, {
        ...game.key,
        isHidden: true,
        target: { logId: _id },
      });
    }
    await press(game, "all");
    expect(JSON.stringify(await view(game))).not.toContain("理由-");
    await press(game, "stage", "all", "stage", "all");
    expect(JSON.stringify(await view(game))).not.toMatch(/紀錄-|photoUrl/u);
  });
});

describe("the console", () => {
  it("moves one step when pressed twice from the same place", async () => {
    const game = await begun();
    const twice = { ...game.key, from: { shown: 0, stage: 0 } } as const;
    await game.t.mutation(api.admin.reveal.move, { ...twice, move: "next" });
    await game.t.mutation(api.admin.reveal.move, { ...twice, move: "next" });
    expect((await view(game)).reveal?.position).toMatchObject({ shown: 1 });
  });

  it("previews exactly what comes next", async () => {
    const game = await begun();
    for (const moves of [["next"], ["all", "stage", "all", "stage"]] as const) {
      await press(game, ...moves);
      const next = await game.t.query(api.admin.reveal.preview, game.key);
      await press(game, "next");
      expect((await view(game)).reveal?.items).toEqual([next]);
    }
  });

  it("publishes from the summary only, and for good", async () => {
    const game = await begun();
    const { key, t } = game;
    await expect(t.mutation(api.admin.reveal.finish, key)).rejects.toThrow(
      "wrong-state"
    );
    await press(game, ...TO_SUMMARY);
    const board = must((await view(game)).reveal).board.map(
      ({ rank, total }) => ({ rank, total })
    );
    await t.mutation(api.admin.reveal.finish, key);
    const { results, reveal } = await view(game);
    expect(reveal).toBeNull();
    expect(results?.rows.map(({ rank, total }) => ({ rank, total }))).toEqual(
      board
    );
    await expect(press(game, "back")).rejects.toThrow();
    await expect(t.mutation(api.admin.reveal.cancel, key)).rejects.toThrow(
      "wrong-state"
    );
  });

  it("names a champion among those who tie, and lets them change it", async () => {
    // Each names their own angel once: everyone ends with the same score.
    const game = await begun({
      丁: ["丙"],
      丙: ["乙"],
      乙: ["甲"],
      甲: ["丁"],
    });
    const { key, person, t } = game;
    const name = (playerId: Id<"players"> | null) =>
      t.mutation(api.admin.reveal.setChampion, { ...key, playerId });
    await expect(name(person("甲").id)).rejects.toThrow("stale");
    await press(game, ...TO_SUMMARY);
    expect((await view(game)).reveal?.tiedForFirst).toHaveLength(4);

    await name(person("丙").id);
    await name(person("乙").id);
    expect((await t.query(api.admin.reveal.control, key)).tied).toHaveLength(4);
    const ranks = async () => {
      const { results, reveal } = await view(game);
      return (reveal?.board ?? results?.rows ?? []).map(
        ({ person: who, rank }) =>
          who.kind === "player" ? [who.name, rank] : []
      );
    };
    expect((await ranks())[0]).toEqual(["乙", 1]);
    expect((await ranks()).slice(1).every(([, rank]) => rank === 2)).toBe(true);

    await t.mutation(api.admin.reveal.finish, key);
    expect((await view(game)).results?.isByVote).toBe(true);
    // A champion who leaves is no champion, and the others tie again.
    await t.mutation(api.admin.players.setLeft, {
      ...key,
      countsInScore: true,
      hasLeft: true,
      playerId: person("乙").id,
    });
    expect((await view(game)).results?.isByVote).toBe(false);
    expect((await ranks()).map(([, rank]) => rank)).toEqual([1, 1, 1]);
  });
});

describe("someone who left", () => {
  it("is named nowhere from the reveal on, and takes no score away", async () => {
    const game = await finishedRounds();
    const { key, person, t } = game;
    await t.mutation(api.admin.reveal.begin, key);
    await press(game, ...TO_SUMMARY);
    const scores = async () =>
      new Map(
        must((await view(game)).reveal).board.map(({ playerId, total }) => [
          playerId,
          total,
        ])
      );
    const before = await scores();
    const gone = person("丙");
    await t.mutation(api.admin.players.setLeft, {
      ...key,
      countsInScore: true,
      hasLeft: true,
      playerId: gone.id,
    });
    before.delete(gone.id);
    expect(await scores()).toEqual(before);

    const pages = [await view(game)];
    await t.mutation(api.admin.reveal.finish, key);
    pages.push(await view(game));
    for (const page of pages) {
      const text = JSON.stringify(page);
      expect(text).not.toContain(gone.id);
      expect(text).not.toMatch(/"丙"|-丙/u);
    }
  });

  it("drops out of the reveal when they do not count", async () => {
    const game = await finishedRounds();
    const { key, person, t } = game;
    await t.mutation(api.admin.players.setLeft, {
      ...key,
      countsInScore: false,
      hasLeft: true,
      playerId: person("丙").id,
    });
    await t.mutation(api.admin.reveal.begin, key);
    // Round 1 was 丙 naming 甲, and three naming 丙.
    expect((await view(game)).reveal?.size).toBe(0);
    await press(game, "stage");
    expect((await view(game)).reveal?.size).toBe(2);
  });
});

it("a test event with its rounds over runs to the end", async () => {
  const { key, t } = await runningGame();
  const { code } = await t.mutation(internal.dev.seed, { isOver: true });
  const { events } = await t.query(api.admin.events.list, { token: key.token });
  const event = must(events.find(({ name }) => name.includes("可以揭曉")));
  expect(code).toHaveLength(7);
  const game = {
    key: { eventId: event.id, token: key.token },
    t,
  } as Game;
  await t.mutation(api.admin.reveal.begin, game.key);
  await press(game, ...TO_SUMMARY);
  await t.mutation(api.admin.reveal.finish, game.key);
  const { results } = await view(game);
  expect(results?.rows).toHaveLength(19);
  expect(results?.wall).toHaveLength(19);
});
