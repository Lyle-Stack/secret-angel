import { describe, expect, it } from "vitest";

import { movePosition, projectReveal, stageSizes, START } from "./reveal";
import type { Position, RevealGame } from "./reveal";
import {
  BASE,
  gameOfVector,
  LEFT_COUNTED,
  LEFT_NOT_COUNTED,
  randomGame,
  TIE,
} from "./testing";

const base = gameOfVector(BASE);

/** Every position from the first to the summary, one step at a time. */
function walk(game: RevealGame): Position[] {
  const sizes = stageSizes(game);
  const positions = [START];
  let at: Position | null = START;
  while (at) {
    at = movePosition(at, "next", sizes) ?? movePosition(at, "stage", sizes);
    if (at) {
      positions.push(at);
    }
  }
  return positions;
}

describe("moving", () => {
  const sizes = [2, 0, 3, 0];
  const single = (stage: number, shown: number): Position => ({
    shown,
    stage,
    view: "single",
  });

  it("advances, opens all, and only leaves a finished stage", () => {
    expect(movePosition(START, "stage", sizes)).toBeNull();
    expect(movePosition(START, "next", sizes)).toEqual(single(0, 1));
    const all: Position = { shown: 2, stage: 0, view: "all" };
    expect(movePosition(START, "all", sizes)).toEqual(all);
    expect(movePosition(all, "next", sizes)).toBeNull();
    expect(movePosition(all, "stage", sizes)).toEqual(single(1, 0));
  });

  it("passes a round without guesses, and stops at the summary", () => {
    expect(movePosition(single(1, 0), "stage", sizes)).toEqual(single(2, 0));
    for (const move of ["next", "all", "stage"] as const) {
      expect(movePosition(single(3, 0), move, sizes)).toBeNull();
    }
  });

  it("goes back across stages, and not before the start", () => {
    expect(movePosition(START, "back", sizes)).toBeNull();
    expect(movePosition(single(3, 0), "back", sizes)).toEqual(single(2, 3));
  });

  it("walks every step of a real event once", () => {
    // The start, 12 guesses, 6 truths, and 3 changes of stage.
    expect(walk(base)).toHaveLength(1 + 12 + 6 + 3);
  });
});

describe("what leaves the server", () => {
  it("starts with nothing but the count", () => {
    const view = projectReveal(base, START);
    expect(view.items).toEqual([]);
    expect(view.size).toBe(6);
    expect(view.board.every((score) => score.total === 0)).toBe(true);
    expect(JSON.stringify(view)).not.toMatch(/reason:|log:|mission:|photo:/u);
  });

  it("is the same for another pairing until the truth, and holds no mission or log", () => {
    const wards = [...base.angelOf.keys()];
    const angels = [...base.angelOf.values()];
    const other = {
      ...base,
      angelOf: new Map(
        wards.map((ward, i) => [ward, angels.at(i - 1) as string])
      ),
    };
    for (const position of walk(base).filter(({ stage }) => stage < 2)) {
      const view = projectReveal(base, position);
      expect(JSON.stringify(view)).not.toMatch(/log:|mission:|photo:/u);
      expect(view).toEqual(projectReveal(other, position));
    }
    const truth: Position = { shown: 6, stage: 2, view: "all" };
    expect(projectReveal(base, truth)).not.toEqual(projectReveal(other, truth));
  });

  it("holds no reason and no log beyond what was reached, in either view", () => {
    for (const game of [base, randomGame(), randomGame()]) {
      const sizes = stageSizes(game);
      const secrets = [
        ...game.guessOrder.flatMap(({ guessIds }) =>
          guessIds.map((id) => `reason:${id};`)
        ),
        ...game.truthOrder.map((ward) => `log:${game.angelOf.get(ward)};`),
      ];
      for (const { shown, stage } of walk(game)) {
        const done = sizes.slice(0, stage).reduce((a, b) => a + b, shown);
        for (const view of ["single", "all"] as const) {
          const text = JSON.stringify(
            projectReveal(game, { shown, stage, view })
          );
          for (const secret of secrets.slice(done)) {
            expect(text).not.toContain(secret);
          }
        }
      }
    }
  });

  it("covers hidden content without its words or its picture", () => {
    const game = {
      ...base,
      guesses: new Map(
        [...base.guesses].map(([id, g]) => [id, { ...g, isHidden: true }])
      ),
      logs: new Map(
        [...base.logs].map(([id, log]) => [id, { ...log, isHidden: true }])
      ),
    };
    for (const stage of [0, 1, 2]) {
      const view = projectReveal(game, { shown: 6, stage, view: "all" });
      expect(view.items).toHaveLength(6);
      expect(JSON.stringify(view)).not.toMatch(/reason:|log:|photo:/u);
    }
  });
});

describe("someone who left", () => {
  const counted = gameOfVector(LEFT_COUNTED);
  const uncounted = gameOfVector(LEFT_NOT_COUNTED);

  it.each([
    ["counted", counted],
    ["not counted", uncounted],
  ])("%s: no name, picture, text or id anywhere", (_, game) => {
    for (const { shown, stage } of walk(game)) {
      for (const view of ["single", "all"] as const) {
        const text = JSON.stringify(
          projectReveal(game, { shown, stage, view })
        );
        expect(text).not.toContain("大衛");
      }
    }
  });

  it("keeps every step when counted, and drops only the void guesses when not", () => {
    expect(stageSizes(counted)).toEqual([6, 6, 6, 0]);
    expect(stageSizes(uncounted)).toEqual([5, 4, 6, 0]);
  });

  it("a correct guess that does not count reads as no guess", () => {
    const view = projectReveal(uncounted, { shown: 6, stage: 2, view: "all" });
    const item = view.items.find(
      (each) =>
        each.kind === "truth" &&
        each.ward.kind === "player" &&
        each.ward.id === "小雨"
    );
    expect(item).toMatchObject({
      angel: { kind: "left" },
      checks: [{ isCorrect: false }, null],
      log: { kind: "left" },
      mission: { kind: "left" },
    });
  });
});

describe("the summary", () => {
  const tie = gameOfVector(TIE);
  const summary: Position = { shown: 0, stage: 2, view: "single" };

  it("names who waits for a champion, until one is named", () => {
    expect(projectReveal(tie, summary).tiedForFirst).toEqual(["佳佳", "大衛"]);
    const decided = projectReveal(tie, summary, "大衛");
    expect(decided.tiedForFirst).toEqual([]);
    expect(decided.board[0]).toMatchObject({ playerId: "大衛", rank: 1 });
  });

  it("uses the champion only there", () => {
    const truth: Position = { shown: 6, stage: 1, view: "single" };
    expect(projectReveal(tie, truth, "大衛")).toEqual(
      projectReveal(tie, truth)
    );
  });
});
