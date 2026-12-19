/** Every limit of the product, in one place. */

export const MIN_PLAYERS = 3;
export const MAX_PLAYERS = 30;
export const MIN_ROUNDS = 1;
export const MAX_ROUNDS = 4;

/** Cards per event: enough for one each and as many spare. */
export const MAX_MISSIONS = 60;
/** Tags on one task of the library. */
export const MAX_TASK_TAGS = 3;
export const POINTS_MAX = 99;

export const CODE_LENGTH = 7;
export const PIN_LENGTH = 4;

export const LOGIN_MAX_FAILS = 5;
export const LOGIN_LOCK_MS = 60_000;

export const IMAGE_MAX_BYTES = 500_000;
/**
 * Pictures sent with one call that adds cards. A call has a size that the
 * backend accepts, and this stays well below it.
 */
export const ADD_MAX_BYTES = 3_000_000;

export const DEFAULT_POINTS = {
  pointsCorrect: 2,
  pointsDecoy: 2,
  pointsRecognised: 3,
} as const;

/** Longest text per field, counted as a person counts: one 字 or emoji is one. */
export const TEXT_MAX = {
  eventDescription: 500,
  eventName: 40,
  logText: 500,
  missionBody: 1000,
  missionTitle: 40,
  name: 20,
  reason: 300,
  tag: 8,
} as const;

export const REASON_MIN_VISIBLE = 2;
