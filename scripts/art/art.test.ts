// @vitest-environment node
import { readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import { panelsOf, withGrain } from "./grain";
import type { Pixels } from "./grain";
import { sheetPrompts } from "./sheets";
import { AVOID, SCENES, STYLE } from "./style";

const titles = Object.keys(SCENES);

/** A white sheet with gray boxes on it. */
function sheetOf(boxes: { left: number; top: number }[], size = 40): Pixels {
  const width = 100;
  const data = new Uint8Array(width * width * 3).fill(255);
  for (const { left, top } of boxes) {
    for (let y = top; y < top + size; y += 1) {
      data.fill(120, (y * width + left) * 3, (y * width + left + size) * 3);
    }
  }
  return { channels: 3, data, height: width, width };
}

describe("the prompts", () => {
  it("put four on a sheet, and ask for the rest one by one", () => {
    const sheets = sheetPrompts(titles.slice(0, 6));
    expect(sheets.map((sheet) => sheet.titles.length)).toEqual([4, 1, 1]);
    for (const { prompt, titles: panels } of sheets) {
      expect(prompt).toContain(STYLE);
      expect(prompt).toContain(AVOID);
      for (const title of panels) {
        expect(prompt).toContain(SCENES[title]);
      }
    }
  });

  it("are shown in the README as they are", () => {
    expect(readFileSync("README.md", "utf-8").replaceAll("\r", "")).toContain(
      STYLE
    );
  });
});

describe("the finish", () => {
  it("finds the panels between white gutters, row by row", () => {
    const places = [
      { left: 5, top: 5 },
      { left: 55, top: 5 },
      { left: 5, top: 55 },
      { left: 55, top: 55 },
    ];
    expect(panelsOf(sheetOf(places))).toEqual(
      places.map((place) => ({ ...place, height: 40, width: 40 }))
    );
  });

  it("takes a picture without gutters as one panel", () => {
    expect(panelsOf(sheetOf([{ left: 0, top: 0 }], 100))).toEqual([
      { height: 100, left: 0, top: 0, width: 100 },
    ]);
  });

  it("breaks up a flat color, the same way for the same name", () => {
    const flat = sheetOf([{ left: 0, top: 0 }], 100);
    const made = withGrain(flat, "flower");
    expect(new Set(made).size).toBeGreaterThan(20);
    const average = made.reduce((sum, value) => sum + value, 0) / made.length;
    expect(Math.abs(average - 120)).toBeLessThan(8);
    expect(withGrain(flat, "flower")).toEqual(made);
    expect(withGrain(flat, "walk")).not.toEqual(made);
  });
});
