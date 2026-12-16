import { describe, expect, it } from "vitest";

import { projectResults } from "./results";
import { projectReveal, stageSizes } from "./reveal";
import type { RevealGame } from "./reveal";
import {
  BASE,
  gameOfVector,
  LEFT_COUNTED,
  LEFT_NOT_COUNTED,
  randomGame,
  TIE,
} from "./testing";

const base = gameOfVector(BASE);

function summaryOf(game: RevealGame, championId?: string) {
  const stage = stageSizes(game).length - 1;
  return projectReveal(game, { shown: 0, stage, view: "single" }, championId);
}

describe("the results", () => {
  it("rank as the reveal ended", () => {
    for (const game of [base, randomGame(), randomGame(), randomGame()]) {
      const { rows } = projectResults(game);
      expect(
        rows.map(({ angel: _a, guessed: _g, namedBy: _n, ...score }) => score)
      ).toEqual(summaryOf(game).board);
    }
  });

  it("list whoever named someone once, with their rounds", () => {
    for (const game of [base, randomGame(), randomGame()]) {
      for (const row of projectResults(game).rows) {
        expect(row.namedBy).toHaveLength(row.namedPeople);
        expect(row.namedBy.flatMap(({ rounds }) => rounds)).toHaveLength(
          row.namedCount
        );
        expect(row.guessed.filter((guess) => guess.isCorrect)).toHaveLength(
          row.correctCount
        );
      }
    }
    const row = projectResults(base).rows.find(
      ({ playerId }) => playerId === "阿宏"
    );
    expect(row?.namedBy).toContainEqual({
      person: expect.objectContaining({ id: "小明" }),
      rounds: [1, 2],
    });
    expect(row?.angel).toMatchObject({ id: "小美" });
  });

  it("hold everyone once in the chains and on the wall", () => {
    const { chains, wall } = projectResults(base);
    expect(chains.map((chain) => chain.length)).toEqual([3, 3]);
    const angels = wall.map(({ angel }) => angel.kind === "player" && angel.id);
    expect(new Set(angels)).toEqual(new Set(base.players.keys()));
  });

  it.each([
    ["counted", gameOfVector(LEFT_COUNTED)],
    ["not counted", gameOfVector(LEFT_NOT_COUNTED)],
  ])("never name who left (%s)", (_, game) => {
    const results = projectResults(game);
    expect(JSON.stringify(results)).not.toContain("大衛");
    expect(results.rows).toHaveLength(5);
    expect(results.wall).toHaveLength(6);
  });

  it("cover hidden content", () => {
    const results = projectResults({
      ...base,
      guesses: new Map(
        [...base.guesses].map(([id, g]) => [id, { ...g, isHidden: true }])
      ),
      logs: new Map(
        [...base.logs].map(([id, log]) => [id, { ...log, isHidden: true }])
      ),
    });
    expect(JSON.stringify(results)).not.toMatch(/reason:|log:|photo:/u);
  });

  it("say that a vote decided, only where first place was shared", () => {
    const tie = gameOfVector(TIE);
    const [first, second] = summaryOf(tie).tiedForFirst;
    expect(projectResults(tie).isByVote).toBe(false);
    const voted = projectResults(tie, second);
    expect(voted.isByVote).toBe(true);
    expect(voted.rows[0]).toMatchObject({ playerId: second, rank: 1 });
    expect(voted.rows[1]).toMatchObject({ playerId: first, rank: 2 });
    expect(projectResults(base, "小美").isByVote).toBe(false);
  });
});
