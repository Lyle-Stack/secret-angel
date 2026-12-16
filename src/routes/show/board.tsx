import type { PublicReveal } from "../../../shared/reveal";
import { Frame } from "../../components/frame";
import { useGlide } from "../../lib/glide";
import { nameOf } from "../../lib/people";
import { PublicAvatar } from "./parts";

type Rows = PublicReveal["board"];

/** Above this many rows a projector has no height left for pictures. */
const MAX_ROWS_WITH_PICTURE = 20;

/**
 * The leaderboard so far. Rows glide to their new place. On a projector nobody
 * can scroll, so there two columns share whatever height there is.
 */
export function Board({
  before,
  board,
  isProjected,
  meId,
}: {
  /** One step ago, to tell who has just gained. */
  before: Rows;
  board: Rows;
  isProjected: boolean;
  /** Whose row stands out. */
  meId?: string;
}) {
  const hasPictures = !isProjected || board.length <= MAX_ROWS_WITH_PICTURE;
  const list = useGlide<HTMLOListElement>(
    board.map(({ playerId }) => playerId)
  );
  const perColumn = Math.ceil(board.length / 2);
  return (
    <section
      aria-label="排行榜"
      className="relative flex min-h-0 flex-col bg-secondary px-5 pt-8 pb-6"
    >
      <Frame
        title={
          <>
            <h2 className="inline font-bold text-primary">排行榜</h2>
            <span aria-hidden> ━━ </span>
            <span className="text-foreground">總分（被點名）</span>
          </>
        }
      />
      <ol
        ref={list}
        className={
          isProjected
            ? "grid min-h-0 flex-1 grid-flow-col grid-cols-2 gap-x-5"
            : "flex flex-col"
        }
        style={
          isProjected
            ? { gridTemplateRows: `repeat(${perColumn}, minmax(0, 3.5rem))` }
            : undefined
        }
      >
        {board.map(({ namedCount, person, playerId, rank, total }) => {
          const was = before.find((row) => row.playerId === playerId);
          const gained = total - (was?.total ?? total);
          const risen = (was?.rank ?? rank) - rank;
          return (
            <li
              className={`flex min-w-0 items-center gap-2 border-b border-border px-1 leading-tight ${
                isProjected ? "" : "min-h-12 py-1"
              } ${playerId === meId ? "bg-accent" : ""}`}
              key={playerId}
            >
              <span
                className={`w-[2ch] shrink-0 text-end ${
                  rank === 1
                    ? "font-bold text-primary"
                    : "text-muted-foreground"
                }`}
              >
                {rank}
              </span>
              {hasPictures ? <PublicAvatar person={person} size="sm" /> : null}
              <span className="min-w-0 flex-1">
                <span className="block truncate">{nameOf(person)}</span>
                {hasPictures && gained > 0 && risen > 0 ? (
                  <span className="block text-success">↑ {risen} 名</span>
                ) : null}
              </span>
              {gained > 0 ? (
                <span
                  className="animate-appear bg-primary px-1 font-bold text-primary-foreground motion-reduce:animate-none"
                  key={total}
                >
                  +{gained}
                </span>
              ) : null}
              <span className="shrink-0 font-bold">
                {total}
                <span className="font-normal text-muted-foreground">
                  （{namedCount}）
                </span>
              </span>
            </li>
          );
        })}
      </ol>
    </section>
  );
}
