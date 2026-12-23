import { AVOID, SCENES, STYLE } from "./style";

const PLACES = ["TOP LEFT", "TOP RIGHT", "BOTTOM LEFT", "BOTTOM RIGHT"];

const SHEET = `Create ONE landscape 4:3 image, at the highest resolution available: a contact sheet with exactly 4 separate illustrations in a 2 x 2 grid. All four panels are the same size, each landscape 4:3, divided by straight, plain white gutters of equal width. Nothing crosses a gutter. No captions.`;
const SINGLE = `Create ONE landscape 4:3 illustration, at the highest resolution available.`;

/**
 * Prompts for these tasks. Four go on one sheet: one paste instead of four, and
 * the four come out alike. What is left over is asked for one by one.
 */
export function sheetPrompts(
  titles: readonly string[]
): { prompt: string; titles: string[] }[] {
  const whole = titles.length - (titles.length % PLACES.length);
  const sheets: string[][] = [];
  for (let at = 0; at < whole; at += PLACES.length) {
    sheets.push(titles.slice(at, at + PLACES.length));
  }
  sheets.push(...titles.slice(whole).map((title) => [title]));
  return sheets.map((panels) => ({
    prompt: promptOf(panels),
    titles: panels,
  }));
}

function promptOf(titles: readonly string[]): string {
  const isSheet = titles.length > 1;
  const scenes = titles.map((title, at) => {
    const scene = SCENES[title];
    if (scene === undefined) {
      throw new Error(`No scene for ${title}`);
    }
    return isSheet ? `${PLACES[at]}: ${scene}` : `SCENE\n${scene}`;
  });
  return [
    isSheet ? SHEET : SINGLE,
    STYLE,
    ...scenes,
    // The cards cut the picture to fill a slot that is nearly square.
    `${isSheet ? "In every panel, keep" : "Keep"} both people near the middle, so that they survive a square crop.`,
    AVOID,
  ].join("\n\n");
}
