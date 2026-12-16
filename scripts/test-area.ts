/**
 * Puts the committed code on the test area: a cloud dev deployment that phones
 * can open. `.env.test-area` (never committed) names it, so `.env.local` can
 * stay on the local backend.
 */
import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, writeFileSync } from "node:fs";

const ENV_FILE = ".env.test-area";
const LOCAL_ENV = ".env.local";

const target = existsSync(ENV_FILE)
  ? /^CONVEX_DEPLOYMENT=(?<name>\S+)/mu.exec(readFileSync(ENV_FILE, "utf-8"))
      ?.groups?.name
  : undefined;

// 🚨 The guard that keeps this away from production.
if (!target?.startsWith("dev:")) {
  stop(`${ENV_FILE} 要有 CONVEX_DEPLOYMENT=dev:…，見 docs/RUNBOOK.md`);
}
if (output("git", ["status", "--porcelain"]) !== "") {
  stop("還有沒 commit 的改動，測試區只放已 commit 的版本");
}

const { CONVEX_DEPLOY_KEY: _, ...inherited } = process.env;
// `VITE_LINK_URL` forwards to production.
const env = { ...inherited, CONVEX_DEPLOYMENT: target, VITE_LINK_URL: "" };
const commit = output("git", ["log", "-1", "--format=%h %s"]);
console.log(`測試區 ${target} ← ${commit}`);

// The CLI may write the deployment it used into the local file.
const local = existsSync(LOCAL_ENV) ? readFileSync(LOCAL_ENV) : null;
const isDone =
  run("node_modules/convex/bin/main.js", ["dev", "--once"]) &&
  run("node_modules/@convex-dev/static-hosting/dist/cli/index.js", [
    "upload",
    "--build",
    "--build-command",
    "bun run build",
  ]);
if (local) {
  writeFileSync(LOCAL_ENV, local);
}
process.exitCode = isDone ? 0 : 1;

function run(script: string, args: string[]): boolean {
  return (
    spawnSync("node", [script, ...args], { env, stdio: "inherit" }).status === 0
  );
}

function output(command: string, args: string[]): string {
  return spawnSync(command, args, { encoding: "utf-8" }).stdout.trim();
}

function stop(reason: string): never {
  console.error(reason);
  process.exit(1);
}
