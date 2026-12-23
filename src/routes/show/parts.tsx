import type { ReactNode } from "react";

import type { Covered, Deed, PublicPerson } from "../../../shared/reveal";
import { PersonAvatar } from "../../components/person";
import { Photo, Picture } from "../../components/photo";
import { nameOf } from "../../lib/people";

export function PublicAvatar({
  className,
  isReveal,
  person,
  size,
}: {
  className?: string;
  isReveal?: boolean;
  person: PublicPerson;
  size?: "lg" | "md" | "sm";
}) {
  return person.kind === "left" ? (
    <PersonAvatar className={className} id={null} size={size} url={null} />
  ) : (
    <PersonAvatar
      className={className}
      id={person.id}
      isReveal={isReveal}
      size={size}
      url={person.avatarUrl}
    />
  );
}

/** Large, with the name below: who is on stage. */
export function Portrait({ person }: { person: PublicPerson }) {
  return (
    <div className="flex min-w-0 flex-col items-center gap-2 text-center">
      <PublicAvatar
        className="size-20 sm:size-28"
        isReveal
        person={person}
        size="lg"
      />
      <span className="text-xl font-bold wrap-anywhere">{nameOf(person)}</span>
    </div>
  );
}

/** Content, or why it is not shown. */
export function Uncover<T>({
  children,
  covered,
}: {
  children: (content: T) => ReactNode;
  covered: Covered<T>;
}) {
  if (covered.kind === "shown") {
    return children(covered.content);
  }
  return (
    <p className="text-muted-foreground">
      {covered.kind === "hidden"
        ? "此內容已由主辦人隱藏"
        : "這位夥伴已離開，內容不顯示"}
    </p>
  );
}

/**
 * A picture with its words. A projector has no scrolling and nobody to press
 * it: there the picture takes the height that the words leave.
 */
function Illustrated({
  alt,
  children,
  isProjected,
  isReveal,
  url,
}: {
  alt: string;
  children: ReactNode;
  isProjected: boolean;
  isReveal: boolean;
  url: string | null;
}) {
  if (!isProjected) {
    return (
      <div className="flex flex-col gap-2">
        {children}
        {url === null ? null : (
          <Photo alt={alt} isReveal={isReveal} url={url} />
        )}
      </div>
    );
  }
  return (
    <div className="flex min-h-0 min-w-0 flex-col gap-3">
      <div className={url === null ? "line-clamp-[9]" : "line-clamp-4"}>
        {children}
      </div>
      {url === null ? null : (
        <Picture
          alt={alt}
          className="min-h-0 w-full flex-1"
          imageClassName="size-full object-contain"
          url={url}
        />
      )}
    </div>
  );
}

/**
 * The mission, and what the angel wrote about it. A projector shows as much as
 * fits; the phones in the room have all of it.
 */
export function DeedDetails({
  deed: { log, mission },
  isProjected = false,
  isReveal = false,
}: {
  deed: Deed;
  /** Only during the reveal. */
  isProjected?: boolean;
  isReveal?: boolean;
}) {
  // Who left has both covered for the same reason: said once.
  if (log.kind === "left") {
    return <Uncover covered={log}>{() => null}</Uncover>;
  }
  return (
    <div
      className={
        isProjected
          ? "grid min-h-0 flex-1 grid-cols-2 grid-rows-[minmax(0,1fr)] gap-8 text-lg"
          : "flex flex-col gap-3"
      }
    >
      <Uncover covered={mission}>
        {(card) =>
          card && (
            <Illustrated
              alt="任務配圖"
              isProjected={isProjected}
              isReveal={isReveal}
              url={card.imageUrl}
            >
              <p className="font-bold">任務：{card.title}</p>
              <p className="wrap-anywhere whitespace-pre-line text-muted-foreground">
                {card.body}
              </p>
            </Illustrated>
          )
        }
      </Uncover>
      <Uncover covered={log}>
        {(entry) => (
          <Illustrated
            alt="冒險照片"
            isProjected={isProjected}
            isReveal={isReveal}
            url={entry?.photoUrl ?? null}
          >
            <p className="wrap-anywhere whitespace-pre-line">
              {entry?.text || "沒有留下心得"}
            </p>
          </Illustrated>
        )}
      </Uncover>
    </div>
  );
}
