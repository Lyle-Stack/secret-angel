import {
  allSteps,
  angelOfWard,
  isGuessValid,
  must,
  rankScores,
  scoreAfter,
  tiedForFirst,
} from "./scoring";
import type { Game, GameGuess, GamePlayer, RankedScore } from "./scoring";

/**
 * Where the reveal stands. Stages 0 to N−1 are the rounds, N is the truth and
 * N+1 the summary; `shown` counts what is public within the stage.
 */
export interface Position {
  shown: number;
  stage: number;
  view: "all" | "single";
}

export type Move = "all" | "back" | "next" | "stage";

export const START: Position = { shown: 0, stage: 0, view: "single" };

/** How many steps each stage holds, the summary (none) included. */
export function stageSizes(
  game: Pick<Game, "guessOrder" | "truthOrder">
): number[] {
  return [
    ...game.guessOrder.map(({ guessIds }) => guessIds.length),
    game.truthOrder.length,
    0,
  ];
}

/** The position after a move, or `null` when the move is not possible there. */
export function movePosition(
  { shown, stage }: Position,
  move: Move,
  sizes: readonly number[]
): Position | null {
  const size = must(sizes[stage], "stage");
  switch (move) {
    case "next": {
      return shown < size ? { shown: shown + 1, stage, view: "single" } : null;
    }
    case "all": {
      return shown < size ? { shown: size, stage, view: "all" } : null;
    }
    case "stage": {
      return shown === size && stage < sizes.length - 1
        ? { shown: 0, stage: stage + 1, view: "single" }
        : null;
    }
    case "back": {
      if (shown > 0) {
        return { shown: shown - 1, stage, view: "single" };
      }
      return stage > 0
        ? { shown: sizes[stage - 1] ?? 0, stage: stage - 1, view: "single" }
        : null;
    }
    default: {
      throw new Error("reveal: unknown move");
    }
  }
}

// ── What the public sees ────────────────────────────────────────────────────

export interface RevealPlayer extends GamePlayer {
  avatarUrl: string | null;
}

export interface RevealGuess extends GameGuess {
  isHidden: boolean;
  reason: string;
}

export interface RevealMission {
  body: string;
  imageUrl: string | null;
  title: string;
}

export interface RevealLog {
  isHidden: boolean;
  photoUrl: string | null;
  text: string;
}

export interface RevealGame extends Game {
  guesses: ReadonlyMap<string, RevealGuess>;
  /** By angel. Without an entry, nothing was written. */
  logs: ReadonlyMap<string, RevealLog>;
  /** By angel. */
  missions: ReadonlyMap<string, RevealMission>;
  players: ReadonlyMap<string, RevealPlayer>;
}

/** Someone who left has no id either: an id could be matched to a name. */
export type PublicPerson =
  | { avatarUrl: string | null; id: string; kind: "player"; name: string }
  | { kind: "left" };

/** Content that its writer's leaving, or the organizer, can cover. */
export type Covered<T> =
  | { content: T; kind: "shown" }
  | { kind: "hidden" }
  | { kind: "left" };

export interface GuessItem {
  guesser: PublicPerson;
  kind: "guess";
  /** The C the target holds until the truth. */
  points: number;
  reason: Covered<string>;
  target: PublicPerson;
}

/** What an angel was asked to do for whom, and what came of it. */
export interface Deed {
  angel: PublicPerson;
  log: Covered<{ photoUrl: string | null; text: string } | null>;
  mission: Covered<RevealMission | null>;
  ward: PublicPerson;
}

export interface TruthItem extends Deed {
  /** One per round, in order. `null`: no guess, or one that does not count. */
  checks: (GuessCheck | null)[];
  kind: "truth";
}

export interface GuessCheck {
  isCorrect: boolean;
  pointsCorrect: number;
  pointsDecoy: number;
  pointsRecognised: number;
  target: PublicPerson;
}

export interface PublicReveal {
  board: (RankedScore & { person: PublicPerson })[];
  /** What is on stage: the last step, or the whole stage in the list view. */
  items: (GuessItem | TruthItem)[];
  position: Position;
  size: number;
  stage: { kind: "round"; number: number } | { kind: "summary" | "truth" };
  /** At the summary: who still waits for a champion to be named. */
  tiedForFirst: string[];
}

/**
 * Everything that may leave the server at `position`, and nothing else.
 * Phones and the projector read this same value.
 */
export function projectReveal(
  game: RevealGame,
  position: Position,
  championId?: string
): PublicReveal {
  const sizes = stageSizes(game);
  const size = must(sizes[position.stage], "stage");
  const before = sizes
    .slice(0, position.stage)
    .reduce((sum, count) => sum + count, 0);
  const publicSteps = allSteps(game).slice(0, before + position.shown);
  const ofStage = publicSteps.slice(before);
  const onStage = position.view === "all" ? ofStage : ofStage.slice(-1);
  const isSummary = position.stage === sizes.length - 1;

  const ranked = rankScores(
    scoreAfter(game, publicSteps),
    game.players,
    isSummary ? championId : undefined
  );

  return {
    board: ranked.map((score) => ({
      ...score,
      person: personOf(game.players, score.playerId),
    })),
    items: onStage.map((step) =>
      step.kind === "guess"
        ? guessItem(game, step.guessId)
        : truthItem(game, step.wardId)
    ),
    position,
    size,
    stage: stageOf(position.stage, sizes.length),
    tiedForFirst: isSummary ? tiedForFirst(ranked) : [],
  };
}

/** What 「揭曉下一筆」 would show. For the organizer alone. */
export function nextItem(
  game: RevealGame,
  position: Position
): GuessItem | TruthItem | null {
  const next = movePosition(position, "next", stageSizes(game));
  return next && (projectReveal(game, next).items[0] ?? null);
}

/**
 * A person as others see them from the reveal on. The one place that masks
 * who left, so every query shares it.
 */
export function personOf(
  players: RevealGame["players"],
  id: string
): PublicPerson {
  const player = must(players.get(id), "player");
  return player.hasLeft
    ? { kind: "left" }
    : {
        avatarUrl: player.avatarUrl,
        id,
        kind: "player",
        name: player.name,
      };
}

function stageOf(stage: number, stages: number): PublicReveal["stage"] {
  if (stage === stages - 1) {
    return { kind: "summary" };
  }
  return stage === stages - 2
    ? { kind: "truth" }
    : { kind: "round", number: stage + 1 };
}

function guessItem(game: RevealGame, guessId: string): GuessItem {
  const guess = must(game.guesses.get(guessId), "guess");
  return {
    guesser: personOf(game.players, guess.guesserId),
    kind: "guess",
    points: must(game.rounds.get(guess.roundId), "round").pointsDecoy,
    reason: reasonOf(game, guess),
    target: personOf(game.players, guess.targetId),
  };
}

export function reasonOf(
  game: RevealGame,
  guess: RevealGuess
): Covered<string> {
  return cover(game, guess.guesserId, guess.isHidden, guess.reason);
}

function truthItem(game: RevealGame, wardId: string): TruthItem {
  const angelId = angelOfWard(game, wardId);
  return {
    ...deedFor(game, wardId),
    checks: game.guessOrder.map(({ roundId }) =>
      checkOf(game, roundId, wardId, angelId)
    ),
    kind: "truth",
  };
}

export function deedFor(game: RevealGame, wardId: string): Deed {
  const angelId = angelOfWard(game, wardId);
  const log = game.logs.get(angelId);
  return {
    angel: personOf(game.players, angelId),
    log: cover(
      game,
      angelId,
      log?.isHidden ?? false,
      log ? { photoUrl: log.photoUrl, text: log.text } : null
    ),
    mission: cover(game, angelId, false, game.missions.get(angelId) ?? null),
    ward: personOf(game.players, wardId),
  };
}

function checkOf(
  game: RevealGame,
  roundId: string,
  wardId: string,
  angelId: string
): GuessCheck | null {
  const guess = [...game.guesses.values()].find(
    (each) => each.roundId === roundId && each.guesserId === wardId
  );
  if (!guess || !isGuessValid(guess, game.players)) {
    return null;
  }
  const { pointsCorrect, pointsDecoy, pointsRecognised } = must(
    game.rounds.get(roundId),
    "round"
  );
  return {
    isCorrect: guess.targetId === angelId,
    pointsCorrect,
    pointsDecoy,
    pointsRecognised,
    target: personOf(game.players, guess.targetId),
  };
}

function cover<T>(
  game: RevealGame,
  writerId: string,
  isHidden: boolean,
  content: T
): Covered<T> {
  if (must(game.players.get(writerId), "player").hasLeft) {
    return { kind: "left" };
  }
  return isHidden ? { kind: "hidden" } : { content, kind: "shown" };
}
