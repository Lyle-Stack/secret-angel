import { describe, expect, it } from "vitest";

import { CODE_ALPHABET, isCode, newCode, randomFrom } from "./ids";
import {
  chainsOf,
  completePairing,
  isPairingComplete,
  movedInChain,
  pairingProblems,
  ringsOf,
  withoutPerson,
} from "./pairing";
import {
  areRoundsOver,
  arePointsValid,
  lastChange,
  orderRounds,
  roundPhase,
} from "./rounds";
import { countCharacters, nameKey, parseName, parseReason } from "./text";
import { formatDateTime, HOUR_MS, hourOf } from "./time";

const people = (count: number) =>
  Array.from({ length: count }, (_, i) => `p${i}`);

const at = (hour: number) => hour * HOUR_MS;

const round = (from: number, to: number) => ({
  endsAt: at(to),
  startsAt: at(from),
});

describe("pairing", () => {
  it("pairs 3 to 30 people, never in a ring of fewer than 3", () => {
    for (let count = 3; count <= 30; count++) {
      for (let run = 0; run < 50; run++) {
        const ids = people(count);
        const pairing = completePairing(ids) ?? new Map();
        expect(isPairingComplete(ids, pairing)).toBe(true);
        const rings = ringsOf(ids, pairing);
        expect(rings.flat()).toHaveLength(count);
        expect(rings.every((ring) => ring.length >= 3)).toBe(true);
      }
    }
  });

  it("completes a half-built pairing without changing what is there", () => {
    for (let run = 0; run < 500; run++) {
      const ids = people(6 + (run % 25));
      const full = completePairing(ids) ?? new Map<string, string>();
      const fixed = new Map([...full].filter(() => Math.random() < 0.5));
      const pairing = completePairing(ids, fixed) ?? new Map();
      expect(isPairingComplete(ids, pairing)).toBe(true);
      for (const [angel, ward] of fixed) {
        expect(pairing.get(angel)).toBe(ward);
      }
    }
  });

  it("moves someone within a chain, and between rings", () => {
    const ring = (...ids: string[]) =>
      ids.map(
        (id, index) => [id, ids[(index + 1) % ids.length] ?? id] as const
      );
    const one = new Map(ring("a", "b", "c", "d"));
    expect(movedInChain(one, "a", "c", "after")).toEqual(
      new Map(ring("b", "c", "a", "d"))
    );
    expect(movedInChain(one, "a", "c", "before")).toEqual(
      new Map(ring("b", "a", "c", "d"))
    );
    expect(movedInChain(one, "a", "a", "after")).toEqual(one);
    const two = new Map([...ring("a", "b", "c", "d"), ...ring("x", "y", "z")]);
    expect(movedInChain(two, "a", "y", "after")).toEqual(
      new Map([...ring("b", "c", "d"), ...ring("x", "y", "a", "z")])
    );
  });

  it("builds a chain from nothing by moving", () => {
    const none = new Map<string, string>();
    const two = movedInChain(none, "b", "a", "after");
    expect(chainsOf(["b", "a", "c"], two)).toEqual([["a", "b"], ["c"]]);
    const three = movedInChain(two, "c", "a", "before");
    expect(chainsOf(["a", "b", "c"], three)).toEqual([["c", "a", "b"]]);
  });

  it("leaves nobody without a ward or an angel, whoever is moved wherever", () => {
    for (let run = 0; run < 3000; run++) {
      const ids = people(4 + (run % 27));
      const anyone = () =>
        ids[Math.floor(Math.random() * ids.length)] as string;
      const pairing = completePairing(ids) ?? new Map<string, string>();
      const side = run % 2 === 0 ? "after" : "before";
      const moved = movedInChain(pairing, anyone(), anyone(), side);
      const { withoutAngel, withoutWard } = pairingProblems(ids, moved);
      expect([withoutAngel, withoutWard]).toEqual([[], []]);
      expect(chainsOf(ids, moved).flat().toSorted()).toEqual(ids.toSorted());
    }
  });

  it("stays complete when anyone leaves, 4 to 30 people", () => {
    for (let run = 0; run < 5000; run++) {
      const ids = people(4 + (run % 27));
      const pairing = completePairing(ids) ?? new Map<string, string>();
      const gone = ids[run % ids.length] as string;
      const after = withoutPerson(pairing, gone) ?? new Map();
      const left = ids.filter((id) => id !== gone);
      expect(isPairingComplete(left, after)).toBe(true);
    }
  });

  it("answers null when the rest cannot be paired", () => {
    const ring = new Map([
      ["p0", "p1"],
      ["p1", "p2"],
      ["p2", "p0"],
    ]);
    expect(completePairing(people(5), ring)).toBeNull();
    expect(completePairing(people(2))).toBeNull();
    const mutual = new Map([
      ["p0", "p1"],
      ["p1", "p0"],
    ]);
    expect(completePairing(people(6), mutual)).toBeNull();
  });

  it("names every problem", () => {
    const pairing = new Map([
      ["p0", "p1"],
      ["p1", "p0"],
      ["p2", "p3"],
    ]);
    expect(pairingProblems(people(4), pairing)).toEqual({
      mutual: [["p0", "p1"]],
      withoutAngel: ["p2"],
      withoutWard: ["p3"],
    });
  });

  it("throws on what no screen can produce", () => {
    const bad: [string, string][][] = [
      [["p0", "p0"]],
      [["p0", "stranger"]],
      [
        ["p0", "p2"],
        ["p1", "p2"],
      ],
    ];
    for (const links of bad) {
      expect(() => pairingProblems(people(3), new Map(links))).toThrow(
        "pairing:"
      );
    }
  });
});

describe("rounds", () => {
  it("may share an hour, and not overlap by one", () => {
    const late = round(22, 24);
    const early = round(20, 22);
    expect(orderRounds([late, early], { keepOrder: false })).toEqual({
      ok: true,
      rounds: [early, late],
    });
    expect(orderRounds([round(20, 23), late], { keepOrder: false })).toEqual({
      ok: false,
      problem: "round-overlap",
    });
  });

  it.each([
    ["round-count", []],
    ["round-count", Array.from({ length: 5 }, (_, i) => round(i, i + 1))],
    ["round-hour", [{ endsAt: at(2), startsAt: at(1) + 1 }]],
    ["round-length", [round(5, 5)]],
  ])("refuses %s", (problem, rounds) => {
    expect(orderRounds(rounds, { keepOrder: false })).toEqual({
      ok: false,
      problem,
    });
  });

  it("keeps the order of a running event, and may move into the past", () => {
    expect(
      orderRounds([round(22, 23), round(20, 21)], { keepOrder: true })
    ).toEqual({ ok: false, problem: "round-order" });
    expect(
      orderRounds([round(18, 19), round(20, 21)], { keepOrder: true }).ok
    ).toBe(true);
  });

  it("includes its start and not its end", () => {
    const evening = round(20, 21);
    expect(roundPhase(evening, at(20) - 1)).toBe("upcoming");
    expect(roundPhase(evening, at(20))).toBe("open");
    expect(roundPhase(evening, at(21) - 1)).toBe("open");
    expect(roundPhase(evening, at(21))).toBe("closed");
  });

  it("are the same now as when one last changed", () => {
    const rounds = [round(20, 21), round(22, 23)];
    const phasesAt = (now: number) =>
      rounds.map((each) => roundPhase(each, now));
    expect(lastChange(rounds, at(20) - 1)).toBe(-Infinity);
    expect(lastChange(rounds, at(20) + 1)).toBe(at(20));
    for (let hour = 19; hour <= 24; hour += 0.5) {
      const now = at(hour);
      expect(phasesAt(lastChange(rounds, now))).toEqual(phasesAt(now));
    }
  });

  it("is over when the last one ends", () => {
    const rounds = [round(20, 21), round(21, 22)];
    expect(areRoundsOver(rounds, at(22) - 1)).toBe(false);
    expect(areRoundsOver(rounds, at(22))).toBe(true);
    expect(areRoundsOver([], at(22))).toBe(false);
  });

  it("takes whole positive points with B at least C", () => {
    const valid = (a: number, b: number, c: number) =>
      arePointsValid({
        pointsCorrect: a,
        pointsDecoy: c,
        pointsRecognised: b,
      });
    expect(valid(2, 3, 2)).toBe(true);
    expect(valid(1, 2, 2)).toBe(true);
    expect(valid(2, 1, 2)).toBe(false);
    expect(valid(0, 3, 2)).toBe(false);
    expect(valid(2, 2.5, 2)).toBe(false);
  });
});

describe("text", () => {
  it("compares names without width, case or spare space", () => {
    expect(nameKey("　ＡＭＹ   Chen ")).toBe(nameKey("amy chen"));
    expect(nameKey("王大明A")).not.toBe(nameKey("王大明B"));
  });

  it("keeps a name as typed, within 20 characters", () => {
    expect(parseName("  王 大明 ")).toBe("王 大明");
    expect(parseName("   ")).toBeNull();
    expect(parseName("字".repeat(20))).toHaveLength(20);
    expect(parseName("字".repeat(21))).toBeNull();
  });

  it("counts one 字 or emoji as one", () => {
    expect(countCharacters("小天使")).toBe(3);
    expect(countCharacters("👨‍👩‍👧‍👦👍🏽")).toBe(2);
  });

  it("takes a reason of 2 to 300 characters", () => {
    expect(parseReason("字")).toBeNull();
    expect(parseReason(" 字 \n ")).toBeNull();
    expect(parseReason("字 字")).toBe("字 字");
    expect(parseReason("👍👍")).toBe("👍👍");
    expect(parseReason("字".repeat(300))).toHaveLength(300);
    expect(parseReason("字".repeat(301))).toBeNull();
  });
});

describe("codes", () => {
  it("draws 7 characters of an alphabet without vowels or look-alikes", () => {
    for (let run = 0; run < 500; run++) {
      expect(isCode(newCode())).toBe(true);
    }
    for (const banned of "aeiouAEIOU01lIO25sSvVxXyY3") {
      expect(CODE_ALPHABET).not.toContain(banned);
    }
  });

  it("refuses another length or character", () => {
    for (const bad of ["", "BCDFGH", "BCDFGHJK", "BCDFGH0", "BCDFGHJ\n"]) {
      expect(isCode(bad)).toBe(false);
    }
  });

  it("refuses an alphabet or a length it cannot draw", () => {
    expect(() => randomFrom("", 4)).toThrow(RangeError);
    expect(() => randomFrom(CODE_ALPHABET, 1.5)).toThrow(RangeError);
  });
});

describe("time", () => {
  it("reads in Taipei, and finds the whole hour", () => {
    expect(formatDateTime(Date.UTC(2026, 11, 18, 12))).toBe(
      "2026/12/18（五）20:00"
    );
    expect(hourOf(at(5) + 7)).toBe(at(5));
  });
});
