import { v } from "convex/values";
import type { Validator } from "convex/values";

/** What the reveal and the results send: the types of `shared/`, as validators. */

const url = v.union(v.null(), v.string());

const person = v.union(
  v.object({
    avatarUrl: url,
    id: v.string(),
    kind: v.literal("player"),
    name: v.string(),
  }),
  v.object({ kind: v.literal("left") })
);

function covered<T extends Validator<unknown, "required", string>>(content: T) {
  return v.union(
    v.object({ content, kind: v.literal("shown") }),
    v.object({ kind: v.literal("hidden") }),
    v.object({ kind: v.literal("left") })
  );
}

const score = {
  correct: v.number(),
  correctCount: v.number(),
  decoy: v.number(),
  decoyCount: v.number(),
  namedCount: v.number(),
  namedPeople: v.number(),
  person,
  playerId: v.string(),
  rank: v.number(),
  recognised: v.number(),
  recognisedCount: v.number(),
  total: v.number(),
};

const deed = {
  angel: person,
  log: covered(
    v.union(v.null(), v.object({ photoUrl: url, text: v.string() }))
  ),
  mission: covered(
    v.union(
      v.null(),
      v.object({ body: v.string(), imageUrl: url, title: v.string() })
    )
  ),
  ward: person,
};

export const revealItem = v.union(
  v.object({
    guesser: person,
    kind: v.literal("guess"),
    points: v.number(),
    reason: covered(v.string()),
    target: person,
  }),
  v.object({
    ...deed,
    checks: v.array(
      v.union(
        v.null(),
        v.object({
          isCorrect: v.boolean(),
          pointsCorrect: v.number(),
          pointsDecoy: v.number(),
          pointsRecognised: v.number(),
          target: person,
        })
      )
    ),
    kind: v.literal("truth"),
  })
);

export const publicReveal = v.object({
  board: v.array(v.object(score)),
  items: v.array(revealItem),
  position: v.object({
    shown: v.number(),
    stage: v.number(),
    view: v.union(v.literal("all"), v.literal("single")),
  }),
  size: v.number(),
  stage: v.union(
    v.object({ kind: v.literal("round"), number: v.number() }),
    v.object({ kind: v.union(v.literal("summary"), v.literal("truth")) })
  ),
  tiedForFirst: v.array(v.string()),
});

export const publicResults = v.object({
  chains: v.array(v.array(person)),
  isByVote: v.boolean(),
  rows: v.array(
    v.object({
      ...score,
      angel: person,
      guessed: v.array(
        v.object({
          isCorrect: v.boolean(),
          reason: covered(v.string()),
          round: v.number(),
          target: person,
        })
      ),
      namedBy: v.array(v.object({ person, rounds: v.array(v.number()) })),
    })
  ),
  wall: v.array(v.object(deed)),
});
