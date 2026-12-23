/**
 * Prints prompts for pictures of the library, to paste into an image model.
 *
 *   bun run art:prompts                 tasks that have no picture yet
 *   bun run art:prompts --all           every task
 *   bun run art:prompts 一朵花的祝福     these tasks
 */
import { readFileSync } from "node:fs";

import { parseLibrary } from "../../shared/library";
import { sheetPrompts } from "./sheets";
import { SCENES } from "./style";

const asked = process.argv.slice(2);
const tasks =
  parseLibrary(JSON.parse(readFileSync("public/library.json", "utf-8"))) ?? [];
const isAll = asked.includes("--all");
const titles =
  isAll || asked.length === 0
    ? tasks
        .filter(({ image }) => isAll || image === null)
        .map(({ title }) => title)
    : asked;

const missing = titles.filter((title) => !(title in SCENES));
if (missing.length > 0) {
  console.error(
    `先在 scripts/art/style.ts 的 SCENES 寫好這些任務的畫面：${missing.join("、")}`
  );
  process.exitCode = 1;
} else if (titles.length === 0) {
  console.log("每個任務都有配圖了。要重做的話，在後面寫任務的標題，或加 --all");
} else {
  for (const { prompt, titles: panels } of sheetPrompts(titles)) {
    console.log(`\n===== ${panels.join("、")} =====\n\n${prompt}`);
  }
}
