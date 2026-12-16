import type { ReactNode } from "react";

import { cn } from "../lib/cn";
import { AsciiBox } from "./ascii/ascii-box";

/**
 * Heavy lines around whatever it is put in, which needs `relative` and padding.
 * It lies on top and takes no room, so scrolling and layout stay as they are.
 */
export function Frame({
  className,
  title,
}: {
  className?: string;
  /** Sits in the top line. */
  title?: ReactNode;
}) {
  return (
    <AsciiBox
      className={cn(
        "pointer-events-none absolute inset-0 grid-rows-[auto_minmax(0,1fr)_auto] overflow-hidden text-base/none text-border [word-spacing:0]",
        className
      )}
      title={title}
      variant="heavy"
    />
  );
}
