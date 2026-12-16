import { Surface } from "@heroui/react";

import type { PublicReveal } from "../../../shared/reveal";
import { nameOf } from "../../lib/people";
import { PublicAvatar } from "./parts";

/** Above this many rows, pictures would push names off a projector. */
const MAX_ROWS_WITH_PICTURE = 20;

/**
 * The leaderboard so far. On a projector nobody can scroll, so there the rows
 * share whatever height there is.
 */
export function Board({
  board,
  isProjected,
  meId,
}: {
  board: PublicReveal["board"];
  isProjected: boolean;
  /** Whose row stands out. */
  meId?: string;
}) {
  const hasPictures = board.length <= MAX_ROWS_WITH_PICTURE;
  return (
    <Surface
      className="flex min-h-0 flex-col gap-2 rounded-3xl p-4"
      render={(props) => <section {...props} aria-label="排行榜" />}
    >
      <h2 className="flex justify-between text-sm text-muted">
        <span>排行榜</span>
        <span>總分（被點名）</span>
      </h2>
      <ol className="flex min-h-0 flex-1 flex-col">
        {board.map(({ namedCount, person, playerId, rank, total }) => (
          <li
            className={`flex items-center gap-2 overflow-hidden leading-tight ${
              isProjected ? "max-h-12 min-h-0 flex-1" : "py-1"
            } ${playerId === meId ? "rounded-lg bg-accent-soft" : ""}`}
            key={playerId}
          >
            <span className="w-6 text-end text-muted tabular-nums">{rank}</span>
            {hasPictures ? <PublicAvatar person={person} size="sm" /> : null}
            <span className="min-w-0 flex-1 truncate">{nameOf(person)}</span>
            <span className="font-semibold tabular-nums">{total}</span>
            <span className="w-10 text-end text-sm text-muted tabular-nums">
              （{namedCount}）
            </span>
          </li>
        ))}
      </ol>
    </Surface>
  );
}
