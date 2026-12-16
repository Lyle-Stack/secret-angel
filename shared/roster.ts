import { MAX_PLAYERS } from "./limits";
import { nameKey, parseName } from "./text";

export interface RosterRow {
  displayName?: string;
  name: string;
}

/**
 * - `comma`: more than a name and a display name; probably several people
 * - `duplicate`: someone else in the event has this name
 * - `invalid`: empty or too long
 * - `over-limit`: the event is full before this row
 * - `reserved`: the server alone answers this: an admin signs in by it
 */
export type RosterProblem =
  | "comma"
  | "duplicate"
  | "invalid"
  | "over-limit"
  | "reserved";

/** One person per line: `姓名`, or `姓名, 顯示名稱`. */
export function parseRoster(text: string): RosterRow[] {
  return text
    .split(/\r?\n/u)
    .filter((line) => line.trim() !== "")
    .map((line) => {
      const at = line.search(/[,，]/u);
      const name = (at === -1 ? line : line.slice(0, at)).trim();
      const displayName = at === -1 ? "" : line.slice(at + 1).trim();
      return displayName === "" ? { name } : { displayName, name };
    });
}

/** The keys a person takes up. Their own two names may be the same. */
export function keysOf({ displayName, name }: RosterRow): Set<string> {
  return new Set([
    nameKey(name),
    ...(displayName === undefined ? [] : [nameKey(displayName)]),
  ]);
}

/**
 * What is wrong with each row, by index. Both rows of a duplicate are marked,
 * because either may be the one to rename.
 */
export function rosterProblems(
  rows: readonly RosterRow[],
  present: readonly RosterRow[]
): Map<number, RosterProblem> {
  const uses = new Map<string, number>();
  for (const person of [...present, ...rows]) {
    for (const key of keysOf(person)) {
      uses.set(key, (uses.get(key) ?? 0) + 1);
    }
  }
  const problems = new Map<number, RosterProblem>();
  for (const [index, row] of rows.entries()) {
    const problem = problemOf(row, uses, present.length + index);
    if (problem) {
      problems.set(index, problem);
    }
  }
  return problems;
}

function problemOf(
  row: RosterRow,
  uses: ReadonlyMap<string, number>,
  before: number
): RosterProblem | null {
  if (row.displayName !== undefined && /[,，]/u.test(row.displayName)) {
    return "comma";
  }
  if (
    parseName(row.name) === null ||
    (row.displayName !== undefined && parseName(row.displayName) === null)
  ) {
    return "invalid";
  }
  if ([...keysOf(row)].some((key) => (uses.get(key) ?? 0) > 1)) {
    return "duplicate";
  }
  return before >= MAX_PLAYERS ? "over-limit" : null;
}
