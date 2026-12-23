/**
 * Turns what the image model made into pictures of the library: cuts the sheet
 * at its white gutters, gives every panel the grain of rough paper, and writes
 * it as an 800 x 600 WebP small enough for the front page, without metadata.
 *
 *   bun run art:finish <image> <name> [<name> <name> <name>]
 *
 * One name per panel, row by row. `flower` becomes `public/images/flower.webp`.
 */
import { mkdirSync, writeFileSync } from "node:fs";

import sharp from "sharp";

import { LIBRARY_IMAGE_MAX_BYTES } from "../../shared/limits";
import { panelsOf, withGrain } from "./grain";
import type { Box } from "./grain";

const FOLDER = "public/images";
const WIDTH = 800;
const HEIGHT = 600;
/** Cut off all around: the edge of a panel is mixed with the gutter. */
const RIM = 5;

const [source, ...names] = process.argv.slice(2);

if (source === undefined || names.length === 0) {
  stop("用法：bun run art:finish <圖片> <檔名> [<檔名> <檔名> <檔名>]");
}
const wrong = names.filter((name) => !/^[a-z0-9][a-z0-9-]*$/u.test(name));
if (wrong.length > 0) {
  stop(`檔名只用小寫英文、數字和 -，不寫副檔名：${wrong.join("、")}`);
}

const sheet = sharp(source).removeAlpha().toColourspace("srgb");
const { data, info } = await sheet.raw().toBuffer({ resolveWithObject: true });
const panels = panelsOf({ ...info, data });
if (panels.length !== names.length) {
  stop(
    `圖裡找到 ${panels.length} 格，但給了 ${names.length} 個檔名。格子之間要有完整的白邊`
  );
}

mkdirSync(FOLDER, { recursive: true });
for (const [at, name] of names.entries()) {
  const panel = panels[at];
  if (panel) {
    const { bytes, quality } = await finish(panel, name);
    writeFileSync(`${FOLDER}/${name}.webp`, bytes);
    console.log(
      `${FOLDER}/${name}.webp  ${Math.round(bytes.length / 1000)} KB，品質 ${quality}`
    );
  }
}
console.log(
  "接著把 /images/檔名.webp 填進 public/library.json 的 image，再跑 bun run test"
);

async function finish(panel: Box, name: string) {
  const small = await sharp(data, { raw: info })
    .extract({
      height: panel.height - 2 * RIM,
      left: panel.left + RIM,
      top: panel.top + RIM,
      width: panel.width - 2 * RIM,
    })
    .resize(WIDTH, HEIGHT, { fit: "cover" })
    .raw()
    .toBuffer({ resolveWithObject: true });
  const grained = sharp(withGrain({ ...small.info, data: small.data }, name), {
    raw: small.info,
  });
  // As good as fits.
  for (let quality = 86; quality >= 40; quality -= 4) {
    const bytes = await grained
      .clone()
      // Two strong colors meet everywhere here; plain WebP smears that line.
      .webp({ effort: 6, quality, smartSubsample: true })
      .toBuffer();
    if (bytes.length <= LIBRARY_IMAGE_MAX_BYTES) {
      return { bytes, quality };
    }
  }
  return stop(`「${name}」壓到最小還是超過 150 KB`);
}

function stop(message: string): never {
  console.error(message);
  process.exit(1);
}
