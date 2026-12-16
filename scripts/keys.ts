/**
 * Makes the two keys that PINs are stored with, and sets them in Convex. They
 * are not printed or written to a file. Options go to the Convex CLI: `--prod`.
 */
import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";

const key = () => randomBytes(32).toString("base64");

// 🚨 Without `--force`, Convex refuses where a key is already set. A new
// PIN_KEY would make every PIN unreadable.
const { status } = spawnSync(
  "node",
  ["node_modules/convex/bin/main.js", "env", "set", ...process.argv.slice(2)],
  {
    input: `PIN_KEY=${key()}\nPIN_PEPPER=${key()}\n`,
    stdio: ["pipe", "inherit", "inherit"],
  }
);
process.exitCode = status ?? 1;
