import { cn } from "cn";

import text from "../assets/angel.txt?raw";
import { AsciiCanvas, charsets } from "../lib/ascii";
import type { AsciiField } from "../lib/ascii";
import { backgrounds } from "./ascii/ascii-background";

const LINES = text.trimEnd().split("\n");
const ROWS = LINES.length;
const COLS = Math.max(...LINES.map((line) => line.length));
/** How much wider than high a character of the drawing is. */
const CELL_ASPECT = 0.586;
const ASPECT = (COLS * CELL_ASPECT) / ROWS;

const RAMP = charsets.standard;
const INK = LINES.map((line) =>
  Array.from(line, (character) => RAMP.indexOf(character) / (RAMP.length - 1))
);

function inkAt(col: number, row: number): number {
  return INK[row]?.[col] ?? 0;
}

/** Between four characters, so that a slow move has no jumps. */
function inkBetween(x: number, y: number): number {
  const col = Math.floor(x);
  const row = Math.floor(y);
  const right = x - col;
  const down = y - row;
  return (
    (inkAt(col, row) * (1 - right) + inkAt(col + 1, row) * right) * (1 - down) +
    (inkAt(col, row + 1) * (1 - right) + inkAt(col + 1, row + 1) * right) * down
  );
}

/** The lines of the background flow through it, and its wings move slowly. */
const field: AsciiField = (x, y, t, state) => {
  const reach = Math.max(0, Math.abs(x - 0.5) - 0.12);
  const lift = Math.sin(t * 1.1 - reach * 4) * reach * 0.07;
  const ink = inkBetween(x * COLS - 0.5, (y + lift) * ROWS - 0.5);
  // Its dark parts are raised: a faint character is also drawn faintly.
  return ink === 0
    ? 0
    : ink ** 0.6 * (0.75 + 0.6 * backgrounds.topography(x, y, t * 4, state));
};

/** The angel of the link preview, alive. As wide as its place. */
export function Angel({ className }: { className?: string }) {
  return (
    <AsciiCanvas
      aria-hidden
      className={cn("pointer-events-none text-primary", className)}
      field={field}
      fontSize={5}
      fps={15}
      opacity
      role="presentation"
      style={{ aspectRatio: ASPECT }}
    />
  );
}
