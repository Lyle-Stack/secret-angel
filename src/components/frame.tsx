import { cn } from "cn";
import type { ReactNode } from "react";

import { AsciiBox } from "./ascii/ascii-box";

/**
 * Lines around whatever it is put in, which needs `relative` and padding. It
 * lies on top and takes no room, so scrolling and layout stay as they are.
 *
 * All are `heavy` for now. Another kind has to mean something, and every corner
 * is square, so never `round`.
 */
export function Frame({
  className,
  title,
  variant = "heavy",
}: {
  className?: string;
  /** Sits in the top line. */
  title?: ReactNode;
  variant?: "ascii" | "double" | "heavy" | "single";
}) {
  return (
    <AsciiBox
      className={cn(
        "pointer-events-none absolute inset-0 grid-rows-[auto_minmax(0,1fr)_auto] overflow-x-clip text-base/none text-input [word-spacing:0]",
        className
      )}
      title={title}
      variant={variant}
    />
  );
}
