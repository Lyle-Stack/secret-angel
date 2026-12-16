import { describe, expect, it } from "vitest";

import { completePairing, shuffle } from "./pairing";
import {
  allSteps,
  isGuessValid,
  rankScores,
  scoreAfter,
  tiedForFirst,
} from "./scoring";
import type { Game, RankedScore } from "./scoring";
import {
  between,
  gameOfVector,
  pick,
  randomGame,
  TIE,
  VECTORS,
} from "./testing";
import type { VectorRow } from "./testing";

const RUNS = 1000;

function row(score: RankedScore): VectorRow {
  return {
    correct: score.correct,
    decoy: score.decoy,
    name: score.playerId,
    namedCount: score.namedCount,
    namedPeople: score.namedPeople,
    rank: score.rank,
    recognised: score.recognised,
    total: score.total,
  };
}

describe("the worked examples of SCORING.md", () => {
  for (const vector of VECTORS) {
    for (const point of vector.checkpoints ?? []) {
      it(`${vector.title}：${point.at}`, () => {
        const game = gameOfVector(vector);
        const steps = allSteps(game).slice(0, point.cursor);
        const ranked = rankScores(scoreAfter(game, steps), game.players);
        expect(ranked.map(row)).toEqual(point.board);
      });
    }
  }

  it("a tie for first, and the champion that settles it", () => {
    const game = gameOfVector(TIE);
    const scores = scoreAfter(game, allSteps(game));
    const ranked = rankScores(scores, game.players);
    expect(ranked.map(row)).toEqual(TIE.final);
    expect(tiedForFirst(ranked)).toEqual(["佳佳", "大衛"]);

    const decided = rankScores(scores, game.players, "大衛");
    expect(decided.slice(0, 3).map(row)).toEqual(TIE.champion);
    expect(tiedForFirst(decided)).toEqual([]);
  });

  it("a champion outside the tie, or who left, changes nothing", () => {
    const game = gameOfVector(TIE);
    const scores = scoreAfter(game, allSteps(game));
    expect(rankScores(scores, game.players, "小明")).toEqual(
      rankScores(scores, game.players)
    );

    const afterLeaving = gameOfVector({ ...TIE, left: ["大衛"] });
    const ranked = rankScores(scores, afterLeaving.players, "大衛");
    expect(ranked.slice(0, 2).map(row)).toEqual(TIE.championLeft);
  });
});

describe("properties, over random events", () => {
  it("the end equals the direct formula, and the three columns the total", () => {
    for (let run = 0; run < RUNS; run++) {
      const game = randomGame();
      const steps = allSteps(game);
      const direct = directTotals(game);
      for (const score of scoreAfter(game, steps)) {
        expect(score.total).toBe(direct.get(score.playerId));
      }
      const some = steps.slice(0, between(0, steps.length));
      for (const score of scoreAfter(game, some)) {
        expect(score.total).toBe(
          score.correct + score.recognised + score.decoy
        );
      }
    }
  });

  it("phase A is the same whatever the pairing: it cannot leak the answer", () => {
    for (let run = 0; run < RUNS; run++) {
      const game = randomGame();
      const other = completePairing([...game.players.keys()]) ?? new Map();
      const swapped = {
        ...game,
        angelOf: new Map([...other].map(([angel, ward]) => [ward, angel])),
      };
      const guesses = allSteps(game).filter((step) => step.kind === "guess");
      const some = guesses.slice(0, between(0, guesses.length));
      expect(scoreAfter(game, some)).toEqual(scoreAfter(swapped, some));
    }
  });

  it("the order of the truth does not change the end", () => {
    for (let run = 0; run < RUNS; run++) {
      const game = randomGame();
      const other = { ...game, truthOrder: shuffle(game.truthOrder) };
      expect(scoreAfter(game, allSteps(game))).toEqual(
        scoreAfter(other, allSteps(other))
      );
    }
  });

  it("not counting someone equals removing every guess by or about them", () => {
    for (let run = 0; run < RUNS; run++) {
      const game = randomGame();
      const out = pick([...game.players.keys()]);
      const players = new Map(
        [...game.players].map(([id, player]) => [
          id,
          id === out ? { ...player, countsInScore: false } : player,
        ])
      );
      const guesses = new Map(
        [...game.guesses].filter(
          ([, guess]) => guess.guesserId !== out && guess.targetId !== out
        )
      );
      const uncounted = withValidOrder({ ...game, players });
      const removed = withValidOrder({ ...game, guesses });
      const scores = scoreAfter(uncounted, allSteps(uncounted));
      expect(scores).toEqual(scoreAfter(removed, allSteps(removed)));
      expect(scores.find((score) => score.playerId === out)?.total).toBe(0);
    }
  });
});

function withValidOrder<T extends Game>(game: T): T {
  return {
    ...game,
    guessOrder: game.guessOrder.map(({ guessIds, roundId }) => ({
      guessIds: guessIds.filter((id) => {
        const guess = game.guesses.get(id);
        return guess !== undefined && isGuessValid(guess, game.players);
      }),
      roundId,
    })),
  };
}

/** The scoring table read literally, with no steps. */
function directTotals(game: Game): Map<string, number> {
  const totals = new Map([...game.players.keys()].map((id) => [id, 0]));
  const add = (id: string, points: number) =>
    totals.set(id, (totals.get(id) ?? 0) + points);
  for (const guess of game.guesses.values()) {
    const points = game.rounds.get(guess.roundId);
    if (!points || !isGuessValid(guess, game.players)) {
      continue;
    }
    if (game.angelOf.get(guess.guesserId) === guess.targetId) {
      add(guess.guesserId, points.pointsCorrect);
      add(guess.targetId, points.pointsRecognised);
    } else {
      add(guess.targetId, points.pointsDecoy);
    }
  }
  return totals;
}
