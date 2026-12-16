import { MAX_PLAYERS, MIN_PLAYERS } from "./limits";
import { pairingProblems } from "./pairing";
import type { Pairing } from "./pairing";
import { arePointsValid, areRoundsOver } from "./rounds";
import type { RoundPoints, RoundTime } from "./rounds";

/** One thing still missing, with how many people or pairs it concerns. */
export interface StartProblem {
  count: number;
  kind:
    | "mission"
    | "mutual"
    | "players"
    | "points"
    | "rounds"
    | "rounds-over"
    | "ward";
}

/** Everything that keeps an event from starting. Empty: it may start. */
export function startProblems({
  now,
  pairing,
  playerIds,
  rounds,
  withMission,
}: {
  now: number;
  pairing: Pairing;
  playerIds: readonly string[];
  rounds: readonly (RoundPoints & RoundTime)[];
  withMission: ReadonlySet<string>;
}): StartProblem[] {
  const { mutual, withoutWard } = pairingProblems(playerIds, pairing);
  const isSizeValid =
    playerIds.length >= MIN_PLAYERS && playerIds.length <= MAX_PLAYERS;
  const all: (StartProblem | false)[] = [
    !isSizeValid && { count: playerIds.length, kind: "players" },
    rounds.length === 0 && { count: 0, kind: "rounds" },
    areRoundsOver(rounds, now) && { count: 0, kind: "rounds-over" },
    !rounds.every(arePointsValid) && { count: 0, kind: "points" },
    withoutWard.length > 0 && { count: withoutWard.length, kind: "ward" },
    mutual.length > 0 && { count: mutual.length, kind: "mutual" },
    withMission.size < playerIds.length && {
      count: playerIds.length - withMission.size,
      kind: "mission",
    },
  ];
  return all.filter((problem) => problem !== false);
}
