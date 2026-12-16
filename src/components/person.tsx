import { cn } from "cn";

import { hashString, identicon } from "./ascii/ascii-avatar";
import { Picture } from "./photo";

export const LEFT_NAME = "已離開的夥伴";

const SIZES = { lg: "size-24", md: "size-10", sm: "size-8" } as const;

/** Fewer blocks than this is no face. */
const MIN_BLOCKS = 9;

function patternOf(name: string): boolean[][] {
  for (let seed = name; ; seed += "·") {
    const rows = identicon(seed);
    if (rows.flat().filter(Boolean).length >= MIN_BLOCKS) {
      return rows;
    }
  }
}

/** Their picture, or a pattern of blocks that is always the same for a name. */
export function PersonAvatar({
  className,
  name,
  size = "md",
  url,
}: {
  className?: string;
  /** `null` for somebody who left: nothing may tell who it was. */
  name: string | null;
  size?: keyof typeof SIZES;
  url: string | null;
}) {
  const box = cn("shrink-0 bg-field", SIZES[size], className);
  if (url !== null && size === "lg") {
    return (
      <Picture
        alt=""
        className={box}
        imageClassName="size-full object-cover"
        url={url}
      />
    );
  }
  if (url !== null) {
    return <img alt="" className={cn(box, "object-cover")} src={url} />;
  }
  if (name === null) {
    return (
      <span
        aria-hidden
        className={cn(
          box,
          "flex items-center justify-center text-muted-foreground"
        )}
      >
        ?
      </span>
    );
  }
  return (
    <svg aria-hidden className={box} viewBox="-1 -1 7 7">
      <path
        d={patternOf(name)
          .flatMap((row, y) =>
            row.map((isOn, x) => (isOn ? `M${x} ${y}h1v1h-1z` : ""))
          )
          .join("")}
        fill={`oklch(0.78 0.15 ${hashString(name) % 360})`}
        shapeRendering="crispEdges"
      />
    </svg>
  );
}
