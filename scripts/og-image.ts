import angel from "../src/assets/angel.txt?raw";
import { backgrounds } from "../src/components/ascii/ascii-background";
import { charsets } from "../src/lib/ascii/charsets";

import "@fontsource-variable/cascadia-mono";

/** What the page behind it uses, see `styles.css`. */
const COLORS = {
  blue: { background: "oklch(0.15 0.045 250)", chroma: 0.14, hue: 210 },
  green: { background: "oklch(0.15 0.045 160)", chroma: 0.21, hue: 148 },
  red: { background: "oklch(0.15 0.045 15)", chroma: 0.17, hue: 28 },
} as const;

const WIDTH = 1200;
const HEIGHT = 630;
const RAMP = charsets.standard;
/** Some apps cut the picture to a square: then only the tips of its wings go. */
const ANGEL_FONT = 5;

const asked = new URLSearchParams(window.location.search).get("color") ?? "";
const color =
  COLORS[asked in COLORS ? (asked as keyof typeof COLORS) : "green"];

const canvas = document.querySelector<HTMLCanvasElement>("#picture");
const context = canvas?.getContext("2d");
if (!context) {
  throw new Error("no canvas");
}

await Promise.all(
  [`16px`, `600 ${ANGEL_FONT}px`].map((font) =>
    document.fonts.load(`${font} "Cascadia Mono Variable"`)
  )
);
context.fillStyle = color.background;
context.fillRect(0, 0, WIDTH, HEIGHT);
context.textBaseline = "top";

const lines = angel.trimEnd().split("\n");
const widest = Math.max(...lines.map((line) => line.length));
const cell = cellOf(context, 600, ANGEL_FONT);
const left = (WIDTH - widest * cell.width) / 2;
const top = (HEIGHT - lines.length * cell.height) / 2;

// Behind it, what the login shows.
const back = cellOf(context, 400, 16);
const cols = Math.ceil(WIDTH / back.width);
const rows = Math.ceil(HEIGHT / back.height);
for (let row = 0; row < rows; row += 1) {
  for (let col = 0; col < cols; col += 1) {
    const x = col * back.width;
    const y = row * back.height;
    const ink = backgrounds.topography(
      (col + 0.5) / cols,
      (row + 0.5) / rows,
      8,
      {
        aspect: WIDTH / HEIGHT,
        cols,
        mouse: { active: false, x: 0, y: 0 },
        rows,
      }
    );
    if (!isNearAngel(x + back.width / 2, y + back.height / 2)) {
      context.fillStyle = `oklch(0.87 ${color.chroma} ${color.hue} / ${0.35 * ink})`;
      context.fillText(RAMP[Math.round(ink * (RAMP.length - 1))] ?? "", x, y);
    }
  }
}

cellOf(context, 600, ANGEL_FONT);
for (const [row, line] of lines.entries()) {
  for (const [col, character] of [...line].entries()) {
    const ink = RAMP.indexOf(character) / (RAMP.length - 1);
    if (ink > 0) {
      context.fillStyle = `oklch(${0.42 + 0.5 * ink} ${color.chroma * (0.5 + 0.5 * ink)} ${color.hue})`;
      context.fillText(
        character,
        left + col * cell.width,
        top + row * cell.height
      );
    }
  }
}
document.title = "og.png ready";

/** Sets the font, and says how much room a character takes. */
function cellOf(
  target: CanvasRenderingContext2D,
  weight: number,
  size: number
) {
  target.font = `${weight} ${size}px "Cascadia Mono Variable"`;
  return { height: size, width: target.measureText("M").width };
}

function isNearAngel(x: number, y: number): boolean {
  const reach = 3;
  const col = Math.round((x - left) / cell.width);
  const row = Math.round((y - top) / cell.height);
  return lines
    .slice(Math.max(0, row - reach), Math.max(0, row + reach))
    .some(
      (line) =>
        line
          .slice(Math.max(0, col - reach), Math.max(0, col + reach))
          .trim() !== ""
    );
}
