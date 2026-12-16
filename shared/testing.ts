import rawVectors from "../docs/fixtures/scoring-vectors.json";
import { completePairing, shuffle } from "./pairing";
import type { RevealGame, RevealGuess } from "./reveal";
import { isGuessValid } from "./scoring";

/** A leaderboard row as `docs/fixtures/scoring-vectors.json` writes it. */
export interface VectorRow {
  correct: number;
  decoy: number;
  name: string;
  namedCount: number;
  namedPeople: number;
  rank: number;
  recognised: number;
  total: number;
}

export interface Vector {
  champion?: VectorRow[];
  championLeft?: VectorRow[];
  checkpoints?: { at: string; board: VectorRow[]; cursor: number }[];
  final?: VectorRow[];
  guesses: { by: string; id: string; round: number; target: string }[];
  left?: string[];
  notCounted?: string[];
  pairing: Record<string, string>;
  rounds: { A: number; B: number; C: number; n: number }[];
  title: string;
}

const vectors = rawVectors as Vector[];

/** The worked examples of `docs/SCORING.md`, by their place in the file. */
export const VECTORS = vectors;
export const [BASE, LEFT_COUNTED, LEFT_NOT_COUNTED] = vectors as [
  Vector,
  Vector,
  Vector,
];
export const TIE = vectors.find((vector) => vector.final) as Vector;

/** A worked example as a game; a person's id is their name. */
export function gameOfVector(vector: Vector): RevealGame {
  return buildGame({
    guesses: vector.guesses.map((g) => ({
      guesserId: g.by,
      id: g.id,
      roundId: `round-${g.round}`,
      targetId: g.target,
    })),
    left: vector.left ?? [],
    notCounted: vector.notCounted ?? [],
    pairing: new Map(Object.entries(vector.pairing)),
    rounds: vector.rounds.map((r) => ({
      id: `round-${r.n}`,
      pointsCorrect: r.A,
      pointsDecoy: r.C,
      pointsRecognised: r.B,
    })),
  });
}

/** A random event of 3–30 people and 1–4 rounds. */
export function randomGame(): RevealGame {
  const ids = Array.from({ length: between(3, 30) }, (_, i) => `p${i}`);
  const pairing = completePairing(ids);
  if (!pairing) {
    throw new Error("testing: no pairing");
  }
  const rounds = Array.from({ length: between(1, 4) }, (_, i) => {
    const pointsDecoy = between(1, 4);
    return {
      id: `round-${i + 1}`,
      pointsCorrect: between(1, 5),
      pointsDecoy,
      pointsRecognised: pointsDecoy + between(0, 3),
    };
  });
  return buildGame({
    guesses: rounds.flatMap((round) =>
      ids
        .filter(() => Math.random() < 0.85)
        .map((guesserId) => ({
          guesserId,
          id: `${round.id}-${guesserId}`,
          roundId: round.id,
          targetId: pick(ids.filter((id) => id !== guesserId)),
        }))
    ),
    left: [],
    notCounted: ids.filter(() => Math.random() < 0.05),
    pairing,
    rounds,
  });
}

interface GameParts {
  guesses: {
    guesserId: string;
    id: string;
    roundId: string;
    targetId: string;
  }[];
  left: string[];
  notCounted: string[];
  pairing: ReadonlyMap<string, string>;
  rounds: {
    id: string;
    pointsCorrect: number;
    pointsDecoy: number;
    pointsRecognised: number;
  }[];
}

/** Every private text is unique, so a test can search an output for a leak. */
function buildGame(parts: GameParts): RevealGame {
  const ids = [...parts.pairing.keys()];
  const players = new Map(
    ids.map((id) => [
      id,
      {
        avatarUrl: `avatar:${id}`,
        countsInScore: !parts.notCounted.includes(id),
        hasLeft: parts.left.includes(id) || parts.notCounted.includes(id),
        id,
        name: id,
      },
    ])
  );
  const guesses = new Map<string, RevealGuess>(
    parts.guesses.map((guess) => [
      guess.id,
      { ...guess, isHidden: false, reason: `reason:${guess.id};` },
    ])
  );
  return {
    angelOf: new Map([...parts.pairing].map(([angel, ward]) => [ward, angel])),
    guessOrder: parts.rounds.map((round) => ({
      guessIds: shuffle(
        [...guesses.values()]
          .filter((g) => g.roundId === round.id && isGuessValid(g, players))
          .map((g) => g.id)
      ),
      roundId: round.id,
    })),
    guesses,
    logs: new Map(
      ids.map((id) => [
        id,
        { isHidden: false, photoUrl: `photo:${id};`, text: `log:${id};` },
      ])
    ),
    missions: new Map(
      ids.map((id) => [
        id,
        { body: `body:${id};`, imageUrl: null, title: `mission:${id};` },
      ])
    ),
    players,
    rounds: new Map(parts.rounds.map((round) => [round.id, round])),
    truthOrder: ids,
  };
}

export function between(min: number, max: number): number {
  return min + Math.floor(Math.random() * (max - min + 1));
}

export function pick<T>(items: readonly T[]): T {
  return items[between(0, items.length - 1)] as T;
}
