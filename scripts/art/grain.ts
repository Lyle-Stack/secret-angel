/**
 * The part of the look that image models leave out: the grain of rough paper.
 * Plain arithmetic on pixels, and the same picture gets the same grain again.
 */

/** Pixels in rows, `channels` numbers each: red, green and blue come first. */
export interface Pixels {
  channels: number;
  data: Uint8Array | Uint8ClampedArray;
  height: number;
  width: number;
}

export interface Box {
  height: number;
  left: number;
  top: number;
  width: number;
}

type Noise = (x: number, y: number) => number;

const WHITE = 238;
/** Looking at every fourth pixel of a line is enough to know a gutter. */
const STEP = 4;

/** The panels of a sheet, row by row: what lies between the white gutters. */
export function panelsOf({ channels, data, height, width }: Pixels): Box[] {
  const isWhite = (x: number, y: number) => {
    const at = (y * width + x) * channels;
    return [0, 1, 2].every((part) => (data[at + part] ?? 0) > WHITE);
  };
  const columns = runs(width, height, isWhite);
  const rows = runs(height, width, (y, x) => isWhite(x, y));
  return rows.flatMap(([top, bottom]) =>
    columns.map(([left, right]) => ({
      height: bottom - top,
      left,
      top,
      width: right - left,
    }))
  );
}

/** Where lines that are not all white follow each other. */
function runs(
  length: number,
  depth: number,
  isWhite: (line: number, at: number) => boolean
): [number, number][] {
  const found: [number, number][] = [];
  let start: number | null = null;
  for (let line = 0; line <= length; line += 1) {
    const isGutter = line === length || isWhiteLine(line, depth, isWhite);
    if (!isGutter) {
      start ??= line;
    } else if (start !== null) {
      // Anything thinner is dirt in the gutter.
      if (line - start > length / 5) {
        found.push([start, line]);
      }
      start = null;
    }
  }
  return found;
}

function isWhiteLine(
  line: number,
  depth: number,
  isWhite: (line: number, at: number) => boolean
): boolean {
  let white = 0;
  let seen = 0;
  for (let at = 0; at < depth; at += STEP) {
    seen += 1;
    white += isWhite(line, at) ? 1 : 0;
  }
  return white / seen > 0.97;
}

/**
 * The picture as if rubbed onto rough paper: every color broken up by lighter,
 * darker, warmer and cooler flecks, and the edges a little unsteady. Made for
 * pictures 800 pixels wide; `seed` is any text, such as the picture's name.
 */
export function withGrain(
  { channels, data, height, width }: Pixels,
  seed: string
): Uint8ClampedArray {
  const random = randomOf(seed);
  const noise = (size: number) => noiseOf(width, height, size, random);
  const light = [
    { noise: noise(1.25), strength: 7 },
    { noise: noise(2.4), strength: 12 },
    { noise: noise(7), strength: 6 },
    { noise: noise(60), strength: 4 },
  ];
  const warmth = noise(2.6);
  const coolness = noise(3.4);
  const shiftX = noise(2.2);
  const shiftY = noise(2.2);
  const made = new Uint8ClampedArray(data.length);
  for (let y = 0; y < height; y += 1) {
    for (let x = 0; x < width; x += 1) {
      const at = (y * width + x) * channels;
      const from =
        (within(y + shiftY(x, y) * 0.85, height) * width +
          within(x + shiftX(x, y) * 0.85, width)) *
        channels;
      let fleck = 3;
      for (const layer of light) {
        fleck += layer.noise(x, y) * layer.strength;
      }
      const warm = warmth(x, y) * 6;
      const cool = coolness(x, y) * 7;
      made[at] = (data[from] ?? 0) + fleck + warm;
      made[at + 1] =
        (data[from + 1] ?? 0) + fleck * 1.05 - warm * 0.4 + cool * 0.4;
      made[at + 2] = (data[from + 2] ?? 0) + fleck * 0.95 - cool;
      for (let part = 3; part < channels; part += 1) {
        made[at + part] = data[from + part] ?? 0;
      }
    }
  }
  return made;
}

function within(value: number, length: number): number {
  return Math.min(length - 1, Math.max(0, Math.round(value)));
}

/** Smooth noise from -1 to 1, whose spots are about `size` pixels wide. */
function noiseOf(
  width: number,
  height: number,
  size: number,
  random: () => number
): Noise {
  const across = Math.ceil(width / size) + 2;
  const down = Math.ceil(height / size) + 2;
  const grid = Float32Array.from(
    { length: across * down },
    () => random() * 2 - 1
  );
  return (x, y) => {
    const column = Math.floor(x / size);
    const row = Math.floor(y / size);
    const right = x / size - column;
    const below = y / size - row;
    const at = row * across + column;
    const upper = mix(grid[at] ?? 0, grid[at + 1] ?? 0, right);
    const lower = mix(
      grid[at + across] ?? 0,
      grid[at + across + 1] ?? 0,
      right
    );
    return mix(upper, lower, below);
  };
}

function mix(from: number, to: number, share: number): number {
  return from * (1 - share) + to * share;
}

const PRIME = 2_147_483_647;

/** Numbers from 0 to 1 that are the same every time for the same text. */
function randomOf(seed: string): () => number {
  let state = 1;
  for (const letter of seed) {
    state = ((state * 31 + (letter.codePointAt(0) ?? 0)) % (PRIME - 1)) + 1;
  }
  return () => {
    state = (state * 16_807) % PRIME;
    return state / PRIME;
  };
}
