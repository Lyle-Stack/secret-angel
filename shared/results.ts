import { ringsOf } from "./pairing";
import { deedFor, personOf, reasonOf } from "./reveal";
import type { Covered, Deed, PublicPerson, RevealGame } from "./reveal";
import {
  allSteps,
  angelOfWard,
  must,
  rankScores,
  scoreAfter,
  tiedForFirst,
} from "./scoring";
import type { RankedScore } from "./scoring";

export interface ResultRow extends RankedScore {
  angel: PublicPerson;
  /** Their own guesses that count, by round. */
  guessed: {
    isCorrect: boolean;
    reason: Covered<string>;
    round: number;
    target: PublicPerson;
  }[];
  /** Everyone who named them, once each, with the rounds. */
  namedBy: { person: PublicPerson; rounds: number[] }[];
  person: PublicPerson;
}

export interface PublicResults {
  /** Who guards whom, ring by ring. */
  chains: PublicPerson[][];
  /** First place was shared, and the organizer named the champion. */
  isByVote: boolean;
  rows: ResultRow[];
  wall: Deed[];
}

/** Everything an event publishes once it is over. Masks as the reveal does. */
export function projectResults(
  game: RevealGame,
  championId?: string
): PublicResults {
  const scores = scoreAfter(game, allSteps(game));
  const tied = tiedForFirst(rankScores(scores, game.players));
  const counted = game.guessOrder.flatMap(({ guessIds }, index) =>
    guessIds.map((id) => ({
      guess: must(game.guesses.get(id), "guess"),
      round: index + 1,
    }))
  );

  function namersOf(id: string): [string, number[]][] {
    const named = counted.filter(({ guess }) => guess.targetId === id);
    const namers = new Set(named.map(({ guess }) => guess.guesserId));
    return [...namers].map((namer) => [
      namer,
      named
        .filter(({ guess }) => guess.guesserId === namer)
        .map(({ round }) => round),
    ]);
  }

  return {
    chains: ringsOf(
      game.truthOrder,
      new Map([...game.angelOf].map(([ward, angel]) => [angel, ward]))
    ).map((ring) => ring.map((id) => personOf(game.players, id))),
    isByVote: championId !== undefined && tied.includes(championId),
    rows: rankScores(scores, game.players, championId).map((score) => ({
      ...score,
      angel: personOf(game.players, angelOfWard(game, score.playerId)),
      guessed: counted
        .filter(({ guess }) => guess.guesserId === score.playerId)
        .map(({ guess, round }) => ({
          isCorrect: guess.targetId === angelOfWard(game, score.playerId),
          reason: reasonOf(game, guess),
          round,
          target: personOf(game.players, guess.targetId),
        })),
      namedBy: namersOf(score.playerId).map(([id, rounds]) => ({
        person: personOf(game.players, id),
        rounds,
      })),
      person: personOf(game.players, score.playerId),
    })),
    wall: game.truthOrder.map((wardId) => deedFor(game, wardId)),
  };
}
