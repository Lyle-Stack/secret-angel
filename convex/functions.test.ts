import { describe, expect, it } from "vitest";

/** The public functions that answer before anyone is signed in. */
const WITHOUT_SESSION = new Set([
  "auth.ts:clock",
  "auth.ts:loginAdmin",
  "auth.ts:loginByLink",
  "auth.ts:loginByName",
  "auth.ts:logout",
  "auth.ts:lookup",
  // The front page: the library of cards is public.
  "library.ts:cards",
  "library.ts:sets",
]);

const sources = import.meta.glob<string>(
  ["./**/*.ts", "!./**/*.test.ts", "!./_generated/**"],
  { eager: true, import: "default", query: "?raw" }
);

/** `export const home = playerQuery(` gives `home` and `playerQuery`. */
const EXPORT = /export const (?<name>\w+) = (?<builder>\w+)\(/gu;

const PUBLIC_BUILDERS = new Set(["action", "httpAction", "mutation", "query"]);

describe("public functions", () => {
  const raw = Object.entries(sources).flatMap(([path, source]) =>
    [...source.matchAll(EXPORT)]
      .filter(({ groups }) => PUBLIC_BUILDERS.has(groups?.builder ?? ""))
      .map(({ groups }) => `${path.replace("./", "")}:${groups?.name}`)
  );

  it("take who is asking from a session, except the ones listed here", () => {
    expect(raw.toSorted()).toEqual([...WITHOUT_SESSION].toSorted());
  });

  it("import the plain builders nowhere else", () => {
    const importers = Object.entries(sources)
      .filter(([, source]) =>
        /import \{[^}]*\b(?:mutation|query|action)\b[^}]*\} from "\.{1,2}\/_generated\/server"/u.test(
          source
        )
      )
      .map(([path]) => path);
    expect(importers.toSorted()).toEqual([
      "./auth.ts",
      "./functions.ts",
      "./library.ts",
    ]);
  });
});
