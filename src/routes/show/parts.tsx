import { Modal } from "@heroui/react";
import type { ReactNode } from "react";

import type { Covered, Deed, PublicPerson } from "../../../shared/reveal";
import { PersonAvatar } from "../../components/person";
import { nameOf } from "../../lib/people";

export function PublicAvatar({
  person,
  size,
}: {
  person: PublicPerson;
  size?: "lg" | "md" | "sm";
}) {
  return person.kind === "left" ? (
    <PersonAvatar name="？" size={size} url={null} />
  ) : (
    <PersonAvatar name={person.name} size={size} url={person.avatarUrl} />
  );
}

/** Large, with the name below: who is on stage. */
export function Portrait({
  isLarge = false,
  person,
}: {
  isLarge?: boolean;
  person: PublicPerson;
}) {
  const size = isLarge ? "size-20 sm:size-28" : "size-20";
  return (
    <div className="flex min-w-0 flex-col items-center gap-2 text-center">
      {person.kind === "player" && person.avatarUrl !== null ? (
        <img
          alt=""
          className={`${size} rounded-full object-cover`}
          src={person.avatarUrl}
        />
      ) : (
        <span
          aria-hidden
          className={`${size} flex items-center justify-center rounded-full bg-default text-4xl`}
        >
          {person.kind === "left" ? "？" : [...person.name][0]}
        </span>
      )}
      <span className="font-semibold wrap-anywhere">{nameOf(person)}</span>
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
    <p className="text-muted">
      {covered.kind === "hidden"
        ? "此內容已由主辦人隱藏"
        : "這位夥伴已離開，內容不顯示"}
    </p>
  );
}

/** A picture that opens large. */
export function Photo({
  alt,
  isProjected = false,
  url,
}: {
  alt: string;
  isProjected?: boolean;
  url: string;
}) {
  if (isProjected) {
    return (
      <img
        alt={alt}
        className="max-h-[20vh] max-w-1/2 shrink-0 rounded-xl"
        src={url}
      />
    );
  }
  return (
    <Modal>
      <Modal.Trigger aria-label={`放大${alt}`} className="cursor-zoom-in">
        <img alt={alt} className="max-h-80 max-w-full rounded-xl" src={url} />
      </Modal.Trigger>
      <Modal.Backdrop>
        <Modal.Container size="cover">
          <Modal.Dialog aria-label={alt}>
            <Modal.CloseTrigger />
            <Modal.Body className="flex items-center justify-center">
              <img
                alt={alt}
                className="max-h-full max-w-full rounded-xl object-contain"
                src={url}
              />
            </Modal.Body>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
  );
}

/**
 * The mission, and what the angel wrote about it. A projector shows as much as
 * fits; the phones in the room have all of it.
 */
export function DeedDetails({
  deed: { log, mission },
  isProjected = false,
}: {
  deed: Deed;
  isProjected?: boolean;
}) {
  // Who left has both covered for the same reason: said once.
  if (log.kind === "left") {
    return <Uncover covered={log}>{() => null}</Uncover>;
  }
  // A projector is wide and low: the picture goes beside the words.
  const beside = isProjected ? "flex items-start gap-3" : "flex flex-col gap-2";
  const clamp = isProjected ? "line-clamp-5" : "";
  return (
    <div
      className={
        isProjected
          ? "grid grid-cols-2 items-start gap-6 text-lg"
          : "flex flex-col gap-3"
      }
    >
      <Uncover covered={mission}>
        {(card) =>
          card && (
            <div className="flex flex-col gap-2">
              <p className="font-medium">任務：{card.title}</p>
              <div className={beside}>
                <p
                  className={`min-w-0 wrap-anywhere whitespace-pre-line text-muted ${clamp}`}
                >
                  {card.body}
                </p>
                {card.imageUrl === null ? null : (
                  <Photo
                    alt="任務配圖"
                    isProjected={isProjected}
                    url={card.imageUrl}
                  />
                )}
              </div>
            </div>
          )
        }
      </Uncover>
      <Uncover covered={log}>
        {(entry) => (
          <div className={beside}>
            {entry?.photoUrl ? (
              <Photo
                alt="冒險照片"
                isProjected={isProjected}
                url={entry.photoUrl}
              />
            ) : null}
            <p className={`min-w-0 wrap-anywhere whitespace-pre-line ${clamp}`}>
              {entry?.text || "沒有留下心得"}
            </p>
          </div>
        )}
      </Uncover>
    </div>
  );
}
