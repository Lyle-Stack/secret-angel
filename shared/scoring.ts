import type { RoundPoints } from "./rounds";

/** What scoring reads. Frozen from 「開始揭曉」 on, apart from `hasLeft`. */
export interface Game {
  /** Ward → angel, for everyone: a running event's pairing is complete. */
  angelOf: ReadonlyMap<string, string>;
  /** Per round, in order: the guesses that count, in the order they are shown. */
  guessOrder: readonly { guessIds: readonly string[]; roundId: string }[];
  guesses: ReadonlyMap<string, GameGuess>;
  players: ReadonlyMap<string, GamePlayer>;
  rounds: ReadonlyMap<string, RoundPoints>;
  /** Everyone, in the order their angel is shown. */
  truthOrder: readonly string[];
}

export interface GamePlayer {
  countsInScore: boolean;
  hasLeft: boolean;
  id: string;
  /** The name others see. Orders people who tie. */
  name: string;
}

export interface GameGuess {
  guesserId: string;
  id: string;
  roundId: string;
  targetId: string;
}

/** One thing made public: a guess (phase A), or someone's angel (phase B). */
export type Step =
  | { guessId: string; kind: "guess" }
  | { kind: "truth"; wardId: string };

export interface Score {
  correct: number;
  correctCount: number;
  decoy: number;
  decoyCount: number;
  /** Times named, by valid guesses. */
  namedCount: number;
  /** Different people who named them. */
  namedPeople: number;
  playerId: string;
  recognised: number;
  recognisedCount: number;
  total: number;
}

export interface RankedScore extends Score {
  rank: number;
}

/** A guess is void when either person is not counted. Having left is not enough. */
export function isGuessValid(
  guess: Pick<GameGuess, "guesserId" | "targetId">,
  players: Game["players"]
): boolean {
  return [guess.guesserId, guess.targetId].every(
    (id) => players.get(id)?.countsInScore === true
  );
}

/** Every step of the reveal, in order. */
export function allSteps(
  game: Pick<Game, "guessOrder" | "truthOrder">
): Step[] {
  return [
    ...game.guessOrder.flatMap(({ guessIds }) =>
      guessIds.map((guessId) => ({ guessId, kind: "guess" }) as const)
    ),
    ...game.truthOrder.map((wardId) => ({ kind: "truth", wardId }) as const),
  ];
}

/** The valid guesses of one person that named their own angel. */
function correctGuesses(game: Game, wardId: string): GameGuess[] {
  const angelId = angelOfWard(game, wardId);
  return [...game.guesses.values()].filter(
    (guess) =>
      guess.guesserId === wardId &&
      guess.targetId === angelId &&
      isGuessValid(guess, game.players)
  );
}

export function angelOfWard(game: Game, wardId: string): string {
  return must(game.angelOf.get(wardId), "angel");
}

/**
 * Everyone's score once `steps` are public. Always computed from the start:
 * a score is never stored, so going back needs no subtraction.
 */
export function scoreAfter(game: Game, steps: readonly Step[]): Score[] {
  const scores = new Map<string, Score>(
    [...game.players.keys()].map((id) => [id, emptyScore(id)])
  );
  const namers = new Map<string, Set<string>>();

  for (const step of steps) {
    if (step.kind === "guess") {
      const guess = must(game.guesses.get(step.guessId), "guess");
      const { pointsDecoy } = must(game.rounds.get(guess.roundId), "round");
      const target = must(scores.get(guess.targetId), "player");
      target.decoy += pointsDecoy;
      target.decoyCount += 1;
      target.namedCount += 1;
      const names = namers.get(guess.targetId) ?? new Set();
      namers.set(guess.targetId, names.add(guess.guesserId));
    } else {
      const ward = must(scores.get(step.wardId), "player");
      const angel = must(scores.get(angelOfWard(game, step.wardId)), "player");
      for (const guess of correctGuesses(game, step.wardId)) {
        const points = must(game.rounds.get(guess.roundId), "round");
        ward.correct += points.pointsCorrect;
        ward.correctCount += 1;
        // The C given in phase A becomes B.
        angel.decoy -= points.pointsDecoy;
        angel.decoyCount -= 1;
        angel.recognised += points.pointsRecognised;
        angel.recognisedCount += 1;
      }
    }
  }

  return [...scores.values()].map((score) => ({
    ...score,
    namedPeople: namers.get(score.playerId)?.size ?? 0,
    total: score.correct + score.recognised + score.decoy,
  }));
}

/**
 * The leaderboard: total, then people, then times named; equal on all three is
 * the same rank, and the next rank skips. Whoever left is not ranked.
 *
 * `championId` takes effect only while that person ties for first.
 */
export function rankScores(
  scores: readonly Score[],
  players: Game["players"],
  championId?: string
): RankedScore[] {
  const nameOf = (score: Score) =>
    must(players.get(score.playerId), "player").name;
  const ordered = scores
    .filter((score) => players.get(score.playerId)?.hasLeft === false)
    .toSorted(
      (a, b) => compareScores(a, b) || (nameOf(a) < nameOf(b) ? -1 : 1)
    );

  const ranked: RankedScore[] = [];
  for (const [index, score] of ordered.entries()) {
    const above = ranked[index - 1];
    const ties = above !== undefined && compareScores(above, score) === 0;
    ranked.push({ ...score, rank: ties ? above.rank : index + 1 });
  }

  if (!tiedForFirst(ranked).includes(championId ?? "")) {
    return ranked;
  }
  return ranked
    .map((score) =>
      score.rank === 1 && score.playerId !== championId
        ? { ...score, rank: 2 }
        : score
    )
    .toSorted((a, b) => a.rank - b.rank);
}

/** Who shares first place; empty when one person holds it alone. */
export function tiedForFirst(ranked: readonly RankedScore[]): string[] {
  const first = ranked.filter((score) => score.rank === 1);
  return first.length > 1 ? first.map((score) => score.playerId) : [];
}

function compareScores(a: Score, b: Score): number {
  return (
    b.total - a.total ||
    b.namedPeople - a.namedPeople ||
    b.namedCount - a.namedCount
  );
}

function emptyScore(playerId: string): Score {
  return {
    correct: 0,
    correctCount: 0,
    decoy: 0,
    decoyCount: 0,
    namedCount: 0,
    namedPeople: 0,
    playerId,
    recognised: 0,
    recognisedCount: 0,
    total: 0,
  };
}

/** The game was checked when the reveal began, so a gap here is a defect. */
export function must<T>(value: T | undefined, what: string): T {
  if (value === undefined) {
    throw new Error(`game: missing ${what}`);
  }
  return value;
}
