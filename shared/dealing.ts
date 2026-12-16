/**
 * A random card for each angel: cards nobody has come first, and a card is
 * repeated only once every card is in use. `repeated` counts those.
 *
 * Call it inside a handler: Convex fixes `Math.random` at module level.
 */
export function dealMissions<A extends string, M extends string>(
  angelIds: readonly A[],
  missionIds: readonly M[],
  inUse: readonly M[]
): { dealt: Map<A, M>; repeated: number } {
  const uses = new Map<M, number>(missionIds.map((id) => [id, 0]));
  for (const id of inUse) {
    uses.set(id, (uses.get(id) ?? 0) + 1);
  }
  const dealt = new Map<A, M>();
  let repeated = 0;
  for (const angelId of angelIds) {
    const fewest = Math.min(...uses.values());
    const choices = missionIds.filter((id) => uses.get(id) === fewest);
    const pick = choices[Math.floor(Math.random() * choices.length)];
    if (pick === undefined) {
      break;
    }
    uses.set(pick, fewest + 1);
    dealt.set(angelId, pick);
    repeated += fewest > 0 ? 1 : 0;
  }
  return { dealt, repeated };
}
