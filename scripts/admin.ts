/**
 * Adds a super admin, asking for the name and the PIN, so that neither stays in
 * the history of the shell. Options go to the Convex CLI: `--prod`.
 */
import { spawnSync } from "node:child_process";
import { createInterface } from "node:readline/promises";

const ask = createInterface({ input: process.stdin, output: process.stdout });
const name = await ask.question("登入名稱（不要用本名或暱稱）：");
const pin = await ask.question("4 碼密碼：");
ask.close();

const { status } = spawnSync(
  "node",
  [
    "node_modules/convex/bin/main.js",
    "run",
    ...process.argv.slice(2),
    "bootstrap:createSuperAdmin",
    JSON.stringify({ name, pin }),
  ],
  { stdio: ["ignore", "inherit", "inherit"] }
);
console.log(status === 0 ? `已建立 ${name}，到 /admin 登入` : "沒有建立");
process.exitCode = status ?? 1;
