/** Why a person cannot be picked. Never hints at who guards whom. */
export type TargetBlock = "left" | "limit" | "self";

export interface GuessChoice {
  guesserId: string;
  /** Absent: no limit. */
  maxPerTarget?: number | undefined;
  /** Who the guesser already named in this round, if anyone. */
  present?: string | undefined;
  /** Who the guesser named in the other rounds. */
  others: readonly string[];
}

/** Phone and server ask the same question, so they cannot disagree. */
export function targetBlock(
  target: { hasLeft: boolean; id: string },
  { guesserId, maxPerTarget, others, present }: GuessChoice
): TargetBlock | null {
  if (target.id === guesserId) {
    return "self";
  }
  // Only the reason changes, so nothing new is picked.
  if (target.id === present) {
    return null;
  }
  if (target.hasLeft) {
    return "left";
  }
  const times = others.filter((id) => id === target.id).length;
  return maxPerTarget !== undefined && times >= maxPerTarget ? "limit" : null;
}

/** The most often any one guesser named the same person. */
export function mostRepeated(
  guesses: readonly { guesserId: string; targetId: string }[]
): number {
  const times = new Map<string, number>();
  for (const { guesserId, targetId } of guesses) {
    const key = `${guesserId}:${targetId}`;
    times.set(key, (times.get(key) ?? 0) + 1);
  }
  return Math.max(0, ...times.values());
}
