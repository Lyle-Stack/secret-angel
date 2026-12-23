import { cn } from "cn";
import { useState } from "react";

import { AsciiCanvas } from "../lib/ascii";
import { Dialog, DialogBody, DialogContent, DialogTrigger } from "./ui/dialog";

/**
 * A picture that first appears in characters, then as it is. It is downloaded
 * only when it is about to be seen: the results have one or two per person.
 */
export function Picture({
  alt,
  className,
  imageClassName,
  url,
}: {
  alt: string;
  className?: string;
  imageClassName?: string;
  url: string;
}) {
  const [image, setImage] = useState<HTMLImageElement | null>(null);
  const [isPlain, setIsPlain] = useState(false);
  return (
    <span className={cn("relative block w-fit", className)}>
      <img
        alt={alt}
        className={cn("block max-w-full", imageClassName)}
        // Its pixels are read to draw the characters. Where that is refused,
        // the picture is still shown.
        crossOrigin={isPlain ? undefined : "anonymous"}
        key={String(isPlain)}
        loading="lazy"
        onError={() => setIsPlain(true)}
        onLoad={(event) => setImage(event.currentTarget)}
        src={url}
      />
      {image && !isPlain ? (
        <AsciiCanvas
          aria-hidden
          className="pointer-events-none absolute inset-0 animate-resolve bg-background motion-reduce:hidden"
          color="source"
          fit="contain"
          fontSize={8}
          ink="light"
          // Faded out. Left there, it would go on working for nothing.
          onAnimationEnd={() => setImage(null)}
          role="presentation"
          source={image}
        />
      ) : null}
    </span>
  );
}

/**
 * A picture as wide as its place, that opens large. Only one that is being
 * revealed comes out of characters: the others are there to be looked at.
 */
export function Photo({
  alt,
  isReveal = false,
  isThumbnail = false,
  url,
}: {
  alt: string;
  isReveal?: boolean;
  isThumbnail?: boolean;
  url: string;
}) {
  return (
    <Dialog>
      <DialogTrigger
        aria-label={`放大${alt}`}
        className={cn(
          "block cursor-zoom-in outline-none focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-ring",
          !isThumbnail && "w-full"
        )}
      >
        {isReveal ? (
          <Picture
            alt={alt}
            className="w-full"
            imageClassName="w-full"
            url={url}
          />
        ) : (
          <img
            alt={alt}
            className={
              isThumbnail ? "size-12 max-w-none object-cover" : "block w-full"
            }
            loading="lazy"
            src={url}
          />
        )}
      </DialogTrigger>
      <DialogContent
        aria-label={alt}
        className="w-fit max-w-[calc(100%-2rem)] pt-14"
      >
        <DialogBody className="flex items-center justify-center">
          <img
            alt={alt}
            className="max-h-[calc(100dvh-9rem)] max-w-full object-contain"
            src={url}
          />
        </DialogBody>
      </DialogContent>
    </Dialog>
  );
}
