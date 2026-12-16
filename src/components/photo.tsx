import { Modal } from "@heroui/react";
import { useState } from "react";

import { AsciiCanvas } from "../lib/ascii";
import { cn } from "../lib/cn";
import { Frame } from "./frame";

/** A picture that first appears in characters, then as it is. */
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
  return (
    <span className={cn("relative block w-fit", className)}>
      <img
        alt={alt}
        className={cn("block max-w-full", imageClassName)}
        // Its pixels are read to draw the characters.
        crossOrigin="anonymous"
        onLoad={(event) => setImage(event.currentTarget)}
        src={url}
      />
      {image ? (
        <AsciiCanvas
          aria-hidden
          className="pointer-events-none absolute inset-0 animate-resolve bg-background motion-reduce:hidden"
          color="source"
          fit="contain"
          fontSize={8}
          ink="light"
          role="presentation"
          source={image}
        />
      ) : null}
    </span>
  );
}

/** A picture that opens large. */
export function Photo({
  alt,
  isThumbnail = false,
  url,
}: {
  alt: string;
  isThumbnail?: boolean;
  url: string;
}) {
  return (
    <Modal>
      <Modal.Trigger aria-label={`放大${alt}`} className="cursor-zoom-in">
        {isThumbnail ? (
          <img alt={alt} className="size-12 object-cover" src={url} />
        ) : (
          <Picture alt={alt} imageClassName="max-h-80" url={url} />
        )}
      </Modal.Trigger>
      <Modal.Backdrop>
        <Modal.Container size="cover">
          <Modal.Dialog aria-label={alt}>
            <Frame className="text-accent" />
            <Modal.CloseTrigger />
            <Modal.Body className="flex items-center justify-center">
              <img
                alt={alt}
                className="max-h-full max-w-full object-contain"
                src={url}
              />
            </Modal.Body>
          </Modal.Dialog>
        </Modal.Container>
      </Modal.Backdrop>
    </Modal>
  );
}
