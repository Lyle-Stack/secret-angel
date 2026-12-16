import { MAX_ROUNDS, MIN_ROUNDS, POINTS_MAX } from "./limits";
import { isWholeHour } from "./time";

/** A round's time: from `startsAt`, up to but not including `endsAt`. */
export interface RoundTime {
  endsAt: number;
  startsAt: number;
}

export interface RoundPoints {
  /** A: the guesser names their own angel. */
  pointsCorrect: number;
  /** C: someone named by mistake. */
  pointsDecoy: number;
  /** B: the angel is named by their own ward. */
  pointsRecognised: number;
}

export type RoundsProblem =
  | "round-count"
  | "round-hour"
  | "round-length"
  | "round-order"
  | "round-overlap";

/**
 * The rounds in order of time, so that an index + 1 is a round's number; or
 * what is wrong with them.
 *
 * `keepOrder`: the rounds are given by their present number and a change of
 * time may not swap two of them. For a running event.
 */
export function orderRounds<T extends RoundTime>(
  rounds: readonly T[],
  { keepOrder }: { keepOrder: boolean }
): { ok: true; rounds: T[] } | { ok: false; problem: RoundsProblem } {
  if (rounds.length < MIN_ROUNDS || rounds.length > MAX_ROUNDS) {
    return { ok: false, problem: "round-count" };
  }
  if (!rounds.every((r) => isWholeHour(r.startsAt) && isWholeHour(r.endsAt))) {
    return { ok: false, problem: "round-hour" };
  }
  if (rounds.some((r) => r.endsAt <= r.startsAt)) {
    return { ok: false, problem: "round-length" };
  }
  const ordered = rounds.toSorted((a, b) => a.startsAt - b.startsAt);
  for (const [index, round] of ordered.entries()) {
    const next = ordered[index + 1];
    if (next && next.startsAt < round.endsAt) {
      return { ok: false, problem: "round-overlap" };
    }
  }
  if (keepOrder && ordered.some((round, index) => round !== rounds[index])) {
    return { ok: false, problem: "round-order" };
  }
  return { ok: true, rounds: ordered };
}

/** Whole positive points, and B ≥ C so that the truth never takes points away. */
export function arePointsValid(points: RoundPoints): boolean {
  const { pointsCorrect, pointsDecoy, pointsRecognised } = points;
  return (
    [pointsCorrect, pointsDecoy, pointsRecognised].every(
      (value) => Number.isInteger(value) && value > 0 && value <= POINTS_MAX
    ) && pointsRecognised >= pointsDecoy
  );
}

export function roundPhase(
  round: RoundTime,
  now: number
): "upcoming" | "open" | "closed" {
  if (now < round.startsAt) {
    return "upcoming";
  }
  return now < round.endsAt ? "open" : "closed";
}

/**
 * When a phase last changed, or -Infinity before the first. At that time every
 * round is in the phase that it is in now.
 */
export function lastChange(rounds: readonly RoundTime[], now: number): number {
  return Math.max(
    ...rounds
      .flatMap(({ endsAt, startsAt }) => [startsAt, endsAt])
      .filter((time) => time <= now)
  );
}

/** 「開始揭曉」 is possible from the moment the last round ends. */
export function areRoundsOver(
  rounds: readonly RoundTime[],
  now: number
): boolean {
  return rounds.length > 0 && rounds.every((round) => now >= round.endsAt);
}
