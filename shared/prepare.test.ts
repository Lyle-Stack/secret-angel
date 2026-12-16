import { describe, expect, it } from "vitest";

import { dealMissions } from "./dealing";
import { mostRepeated, targetBlock } from "./guessing";
import { MAX_PLAYERS, TEXT_MAX } from "./limits";
import { withWard } from "./pairing";
import { parseRoster, rosterProblems } from "./roster";
import { startProblems } from "./start";
import { parseText } from "./text";
import { HOUR_MS } from "./time";

describe("the roster", () => {
  it("reads a name, or a name and a display name, per line", () => {
    expect(
      parseRoster("王大明\r\n\n 李小美 , 小美\n陳阿華，阿華\n林一,")
    ).toEqual([
      { name: "王大明" },
      { displayName: "小美", name: "李小美" },
      { displayName: "阿華", name: "陳阿華" },
      { name: "林一" },
    ]);
  });

  it("marks both rows of a duplicate, however it is typed", () => {
    const rows = parseRoster("Amy\nＡＭＹ\nBob");
    expect([...rosterProblems(rows, [])]).toEqual([
      [0, "duplicate"],
      [1, "duplicate"],
    ]);
  });

  it("compares names with display names, and with who is there already", () => {
    const rows = parseRoster("小美\n陳阿華, 阿華");
    const present = [{ displayName: "小美", name: "李小美" }];
    expect([...rosterProblems(rows, present)]).toEqual([[0, "duplicate"]]);
  });

  it("lets one person's two names be the same", () => {
    expect(rosterProblems(parseRoster("小美, 小美"), []).size).toBe(0);
  });

  it("marks several people on one line, a long name, and one too many", () => {
    const full = Array.from({ length: MAX_PLAYERS - 1 }, (_, index) => ({
      name: `p${index}`,
    }));
    const rows = parseRoster(
      `甲, 乙, 丙\n${"字".repeat(TEXT_MAX.name + 1)}\n最後`
    );
    expect([...rosterProblems(rows, full)]).toEqual([
      [0, "comma"],
      [1, "invalid"],
      [2, "over-limit"],
    ]);
  });
});

describe("who may be guessed", () => {
  const ann = { hasLeft: false, id: "ann" };

  it("is never oneself, nor who left", () => {
    expect(targetBlock(ann, { guesserId: "ann", others: [] })).toBe("self");
    expect(
      targetBlock({ ...ann, hasLeft: true }, { guesserId: "bob", others: [] })
    ).toBe("left");
  });

  it("stays allowed when the choice does not change", () => {
    expect(
      targetBlock(
        { ...ann, hasLeft: true },
        {
          guesserId: "bob",
          maxPerTarget: 1,
          others: ["ann"],
          present: "ann",
        }
      )
    ).toBeNull();
  });

  it("counts the other rounds against the limit", () => {
    const choice = { guesserId: "bob", others: ["ann", "cat"] };
    expect(targetBlock(ann, choice)).toBeNull();
    expect(targetBlock(ann, { ...choice, maxPerTarget: 2 })).toBeNull();
    expect(targetBlock(ann, { ...choice, maxPerTarget: 1 })).toBe("limit");
  });

  it("finds the most one person named another", () => {
    expect(mostRepeated([])).toBe(0);
    expect(
      mostRepeated([
        { guesserId: "a", targetId: "b" },
        { guesserId: "a", targetId: "b" },
        { guesserId: "c", targetId: "b" },
      ])
    ).toBe(2);
  });
});

describe("dealing cards", () => {
  it("uses every unused card before repeating one", () => {
    const { dealt, repeated } = dealMissions(
      ["a", "b", "c"],
      ["m1", "m2", "m3"],
      ["m1"]
    );
    const cards = [...dealt.values()];
    expect(new Set(cards.slice(0, 2))).toEqual(new Set(["m2", "m3"]));
    expect(dealt.size).toBe(3);
    expect(repeated).toBe(1);
  });

  it("deals nothing without a card", () => {
    expect(dealMissions(["a"], [], []).dealt.size).toBe(0);
  });
});

describe("starting", () => {
  const points = { pointsCorrect: 2, pointsDecoy: 2, pointsRecognised: 3 };
  const ready = {
    now: 0,
    pairing: new Map([
      ["a", "b"],
      ["b", "c"],
      ["c", "a"],
    ]),
    playerIds: ["a", "b", "c"],
    rounds: [{ ...points, endsAt: HOUR_MS, startsAt: 0 }],
    withMission: new Set(["a", "b", "c"]),
  };

  it("is possible when nothing is missing", () => {
    expect(startProblems(ready)).toEqual([]);
  });

  it("lists every thing missing at once", () => {
    expect(
      startProblems({
        now: HOUR_MS,
        pairing: new Map([
          ["a", "b"],
          ["b", "a"],
        ]),
        playerIds: ["a", "b"],
        rounds: ready.rounds,
        withMission: new Set(["a"]),
      })
    ).toEqual([
      { count: 2, kind: "players" },
      { count: 0, kind: "rounds-over" },
      { count: 1, kind: "mutual" },
      { count: 1, kind: "mission" },
    ]);
    expect(startProblems({ ...ready, pairing: new Map(), rounds: [] })).toEqual(
      [
        { count: 0, kind: "rounds" },
        { count: 3, kind: "ward" },
      ]
    );
  });
});

describe("longer text", () => {
  it("is trimmed, counted as a person counts, and refused when too long", () => {
    expect(parseText("  嗨  ", 1)).toBe("嗨");
    expect(parseText("嗨嗨", 1)).toBeNull();
    expect(parseText("  ", 1)).toBe("");
    expect(parseText("  ", 1, { required: true })).toBeNull();
  });
});

describe("giving an angel another ward", () => {
  const ring = new Map([
    ["a", "b"],
    ["b", "c"],
    ["c", "a"],
  ]);

  it("exchanges wards with whoever had that one", () => {
    expect(
      withWard(
        new Map([
          ["a", "b"],
          ["c", "d"],
        ]),
        "a",
        "d"
      )
    ).toEqual(
      new Map([
        ["c", "b"],
        ["a", "d"],
      ])
    );
  });

  it("leaves the other without one rather than guarding themselves", () => {
    // b had c, and would get b in exchange.
    expect(withWard(ring, "a", "c").get("b")).toBeUndefined();
    expect(withWard(ring, "a", "c").get("a")).toBe("c");
  });

  it("can take a ward away, and gives one nobody had", () => {
    expect(withWard(ring, "a", null).has("a")).toBe(false);
    expect(withWard(new Map(), "a", "b")).toEqual(new Map([["a", "b"]]));
  });
});
