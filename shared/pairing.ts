/** Who each angel guards. An angel missing from the map guards nobody yet. */
export type Pairing = ReadonlyMap<string, string>;

export interface PairingProblems {
  /** Two people guarding each other, one entry per pair. */
  mutual: [string, string][];
  /** People nobody guards. */
  withoutAngel: string[];
  /** Angels who guard nobody. */
  withoutWard: string[];
}

/**
 * What keeps a pairing from being complete and legal.
 *
 * A pairing that breaks what no screen can produce (someone outside the event,
 * guarding oneself, two angels for one person) is a defect, so it throws.
 */
export function pairingProblems(
  playerIds: readonly string[],
  pairing: Pairing
): PairingProblems {
  const known = new Set(playerIds);
  const guarded = new Set<string>();
  for (const [angel, ward] of pairing) {
    if (!known.has(angel) || !known.has(ward)) {
      throw new Error("pairing: a person outside the event");
    }
    if (angel === ward) {
      throw new Error("pairing: a person guards themselves");
    }
    if (guarded.has(ward)) {
      throw new Error("pairing: a person has two angels");
    }
    guarded.add(ward);
  }
  return {
    mutual: [...pairing].filter(
      ([angel, ward]) => angel < ward && pairing.get(ward) === angel
    ),
    withoutAngel: playerIds.filter((id) => !guarded.has(id)),
    withoutWard: playerIds.filter((id) => !pairing.has(id)),
  };
}

export function isPairingComplete(
  playerIds: readonly string[],
  pairing: Pairing
): boolean {
  const { mutual, withoutAngel, withoutWard } = pairingProblems(
    playerIds,
    pairing
  );
  return mutual.length + withoutAngel.length + withoutWard.length === 0;
}

/**
 * The pairing after `angel` takes `ward`, or nobody. Whoever guarded that ward
 * gets the angel's former one in exchange, so nobody is left out by a change.
 */
export function withWard<T extends string>(
  pairing: ReadonlyMap<T, T>,
  angel: T,
  ward: T | null
): Map<T, T> {
  const next = new Map(pairing);
  const former = next.get(angel);
  next.delete(angel);
  if (ward === null) {
    return next;
  }
  const other = [...next].find(([, theirs]) => theirs === ward)?.[0];
  if (other !== undefined) {
    next.delete(other);
    if (former !== undefined && former !== other) {
      next.set(other, former);
    }
  }
  next.set(angel, ward);
  return next;
}

/**
 * A complete pairing after `gone` left it: whoever guarded them takes their
 * ward. Where those two would then guard each other, one more link at random
 * is opened to let both in. `null` when nobody is left to do that with.
 */
export function withoutPerson<T extends string>(
  pairing: ReadonlyMap<T, T>,
  gone: T
): Map<T, T> | null {
  const next = new Map(pairing);
  const ward = next.get(gone);
  const angel = [...next].find(([, theirs]) => theirs === gone)?.[0];
  if (ward === undefined || angel === undefined) {
    throw new Error("pairing: incomplete");
  }
  next.delete(gone);
  if (next.get(ward) !== angel) {
    return next.set(angel, ward);
  }
  next.delete(angel);
  const [other] = shuffle([...next].filter(([from]) => from !== ward));
  return other ? next.set(other[0], ward).set(angel, other[1]) : null;
}

/**
 * The pairing after `person` moved to right before or after `target`, as in a
 * list where everyone guards the next one. The two they were between join up.
 */
export function movedInChain<T extends string>(
  pairing: ReadonlyMap<T, T>,
  person: T,
  target: T,
  side: "after" | "before"
): Map<T, T> {
  const next = new Map(pairing);
  if (person === target) {
    return next;
  }
  const angelOf = (id: T) => [...next].find(([, ward]) => ward === id)?.[0];

  const former = angelOf(person);
  const ward = next.get(person);
  next.delete(person);
  if (former !== undefined) {
    next.delete(former);
    if (ward !== undefined && ward !== former) {
      next.set(former, ward);
    }
  }

  const before = side === "after" ? target : angelOf(target);
  const after = side === "after" ? next.get(target) : target;
  if (before !== undefined) {
    next.set(before, person);
  }
  if (after !== undefined) {
    next.set(person, after);
  }
  return next;
}

/**
 * Everyone, each followed by whom they guard: first the chains that are still
 * open, then the rings.
 */
export function chainsOf<T extends string>(
  playerIds: readonly T[],
  pairing: ReadonlyMap<T, T>
): T[][] {
  const guarded = new Set(pairing.values());
  const seen = new Set<T>();
  const chains: T[][] = [];
  for (const first of [
    ...playerIds.filter((id) => !guarded.has(id)),
    ...playerIds,
  ]) {
    const chain: T[] = [];
    let at: T | undefined = first;
    while (at !== undefined && !seen.has(at)) {
      seen.add(at);
      chain.push(at);
      at = pairing.get(at);
    }
    if (chain.length > 0) {
      chains.push(chain);
    }
  }
  return chains;
}

/** The closed rings of a complete pairing, each starting at its first person. */
export function ringsOf(
  playerIds: readonly string[],
  pairing: Pairing
): string[][] {
  return chainsOf(playerIds, pairing);
}

/** A search this long has no answer worth waiting for; 30 people need about 30. */
const SEARCH_LIMIT = 20_000;

/**
 * A random complete pairing that keeps every link of `fixed`, or `null` when
 * the people left over cannot be paired legally.
 *
 * Call it inside a handler: Convex fixes `Math.random` at module level.
 */
export function completePairing(
  playerIds: readonly string[],
  fixed: Pairing = new Map()
): Map<string, string> | null {
  const pairing = new Map(fixed);
  const guarded = new Set(fixed.values());
  const free = shuffle(playerIds.filter((id) => !fixed.has(id)));
  let steps = 0;

  function place(index: number): boolean {
    const angel = free[index];
    if (angel === undefined) {
      return true;
    }
    steps += 1;
    if (steps > SEARCH_LIMIT) {
      return false;
    }
    const wards = playerIds.filter(
      (id) => id !== angel && !guarded.has(id) && pairing.get(id) !== angel
    );
    for (const ward of shuffle(wards)) {
      pairing.set(angel, ward);
      guarded.add(ward);
      if (place(index + 1)) {
        return true;
      }
      pairing.delete(angel);
      guarded.delete(ward);
    }
    return false;
  }

  return place(0) && isPairingComplete(playerIds, pairing) ? pairing : null;
}

/** A shuffled copy (Fisher–Yates). */
export function shuffle<T>(items: readonly T[]): T[] {
  const out = [...items];
  for (let last = out.length - 1; last > 0; last--) {
    const pick = Math.floor(Math.random() * (last + 1));
    const moved = out[last] as T;
    out[last] = out[pick] as T;
    out[pick] = moved;
  }
  return out;
}
