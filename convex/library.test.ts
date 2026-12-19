import { afterEach, beforeEach, describe, expect, it } from "vitest";

import { MAX_MISSIONS } from "../shared/limits";
import { api } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import {
  jpeg,
  must,
  newEvent,
  read,
  restoreWorld,
  runningGame,
  stubWorld,
} from "./testing.helper";
import type { Backend, Key } from "./testing.helper";

beforeEach(stubWorld);
afterEach(restoreWorld);

function addMission(t: Backend, key: Key, title: string) {
  return t.mutation(api.admin.missions.save, {
    ...key,
    body: "",
    missionId: null,
    title,
  });
}

function share(
  t: Backend,
  key: Key,
  missionIds: Id<"missions">[],
  name = "暖心"
) {
  return t.mutation(api.admin.library.share, {
    ...key,
    missionIds,
    to: { description: "", name },
  });
}

async function cardsOf(t: Backend, setId: string) {
  return must(await t.query(api.library.cards, { setId })).cards;
}

function filesOf(t: Backend) {
  return t.run(
    async (ctx) => (await ctx.db.system.query("_storage").collect()).length
  );
}

/** An event with two cards, the first with a picture, shared as one set. */
async function sharedSet() {
  const { key, t } = await newEvent();
  const first = await addMission(t, key, "送早餐");
  const second = await addMission(t, key, "寫卡片");
  await t.mutation(api.admin.missions.setImage, {
    ...key,
    bytes: jpeg(),
    missionId: first,
  });
  const setId = await share(t, key, [first, second]);
  return { first, key, second, setId, t };
}

describe("the library of cards", () => {
  it("shows a shared set to anyone, and nothing of where it came from", async () => {
    const { setId, t } = await sharedSet();
    expect(await t.query(api.library.sets, {})).toEqual([
      { cards: 2, description: "", id: setId, name: "暖心" },
    ]);
    const set = must(await t.query(api.library.cards, { setId }));
    expect(Object.keys(set).toSorted()).toEqual([
      "cards",
      "description",
      "name",
    ]);
    expect(set.cards.map(({ title }) => title)).toEqual(["送早餐", "寫卡片"]);
    expect(Object.keys(must(set.cards[0])).toSorted()).toEqual([
      "body",
      "id",
      "imageUrl",
      "title",
    ]);
    expect(must(set.cards[0]).imageUrl).not.toBeNull();
    expect(must(set.cards[1]).imageUrl).toBeNull();
    expect(await t.query(api.library.cards, { setId: "nothing" })).toBeNull();
  });

  it("keeps a picture for as long as one card has it", async () => {
    const { key, setId, t } = await sharedSet();
    await t.mutation(api.admin.events.remove, { ...key, name: "聖誕" });
    expect(await filesOf(t)).toBe(1);
    expect(must((await cardsOf(t, setId))[0]).imageUrl).not.toBeNull();

    const eventId = await t.mutation(api.admin.events.create, {
      description: "",
      name: "新年",
      token: key.token,
    });
    const next = { eventId, token: key.token };
    const cardIds = (await cardsOf(t, setId)).map(({ id }) => id);
    expect(await t.mutation(api.admin.library.pick, { ...next, cardIds })).toBe(
      2
    );
    await t.mutation(api.admin.library.removeSet, { setId, token: key.token });
    expect(await t.query(api.library.sets, {})).toEqual([]);
    expect(await filesOf(t)).toBe(1);

    const { missions } = await read(t, next);
    expect(missions.map(({ title }) => title)).toEqual(["送早餐", "寫卡片"]);
    expect(must(missions[0]).imageUrl).not.toBeNull();
    await t.mutation(api.admin.missions.remove, {
      ...next,
      missionId: must(missions[0]).id,
    });
    expect(await filesOf(t)).toBe(0);
  });

  it("does not change with the event's card, nor the event with it", async () => {
    const { first, key, setId, t } = await sharedSet();
    await t.mutation(api.admin.missions.save, {
      ...key,
      body: "",
      missionId: first,
      title: "送午餐",
    });
    await t.mutation(api.admin.missions.setImage, {
      ...key,
      bytes: jpeg(),
      missionId: first,
    });
    const [card] = await cardsOf(t, setId);
    expect(must(card).title).toBe("送早餐");
    // The old picture stays with the library, the new one is the event's.
    expect(await filesOf(t)).toBe(2);

    await t.mutation(api.admin.library.removeCard, {
      cardId: must(card).id,
      token: key.token,
    });
    expect(await filesOf(t)).toBe(1);
    expect(await t.query(api.library.sets, {})).toMatchObject([{ cards: 1 }]);
    const { missions } = await read(t, key);
    expect(must(missions[0]).imageUrl).not.toBeNull();
  });

  it("lets go of a picture that two cards of one set have", async () => {
    const { first, key, setId, t } = await sharedSet();
    // The same card again, so the same file.
    await t.mutation(api.admin.library.share, {
      ...key,
      missionIds: [first],
      to: { setId },
    });
    await t.mutation(api.admin.missions.remove, { ...key, missionId: first });
    expect(await filesOf(t)).toBe(1);
    await t.mutation(api.admin.library.removeSet, { setId, token: key.token });
    expect(await filesOf(t)).toBe(0);
  });

  it("gives cards only to an event that can change and has room", async () => {
    const { key, setId, t } = await sharedSet();
    const cardIds = (await cardsOf(t, setId)).map(({ id }) => id);
    const pick = (ids: Id<"missionSetCards">[]) =>
      t.mutation(api.admin.library.pick, { ...key, cardIds: ids });

    await t.run(async (ctx) => {
      for (let count = 2; count < MAX_MISSIONS - 1; count += 1) {
        await ctx.db.insert("missions", {
          body: "",
          eventId: key.eventId,
          title: "補",
        });
      }
    });
    await expect(pick(cardIds)).rejects.toThrow("limit-reached");
    expect(await pick(cardIds.slice(0, 1))).toBe(1);

    await t.mutation(api.admin.library.removeCard, {
      cardId: must(cardIds[1]),
      token: key.token,
    });
    await t.run(async (ctx) => {
      const [mission] = await ctx.db.query("missions").take(1);
      await ctx.db.delete("missions", must(mission)._id);
    });
    await expect(pick(cardIds.slice(1))).rejects.toThrow("stale");

    await t.run(async (ctx) => {
      await ctx.db.patch("events", key.eventId, { status: "finished" });
    });
    await expect(pick(cardIds.slice(0, 1))).rejects.toThrow("wrong-state");
  });

  it("is changed only by whoever shared the set, and by super admins", async () => {
    const { key, person, t } = await runningGame();
    await t.mutation(api.admin.accounts.setOfEvent, {
      ...key,
      adminIds: [],
      playerIds: [person("甲").id],
    });
    const token = must(
      await t.mutation(api.player.openAdmin, {
        adminToken: null,
        token: person("甲").token,
      })
    );
    const mine = { eventId: key.eventId, token };
    const missionIds = (await read(t, key)).missions.map(({ id }) => id);
    const own = await share(t, mine, missionIds, "我的");
    const theirs = await share(t, key, missionIds, "別人的");

    expect(await t.query(api.admin.library.list, { token })).toMatchObject([
      { canEdit: false, name: "別人的" },
      { canEdit: true, name: "我的" },
    ]);
    const [card] = await cardsOf(t, theirs);
    await expect(
      t.mutation(api.admin.library.removeSet, { setId: theirs, token })
    ).rejects.toThrow("not-found");
    await expect(
      t.mutation(api.admin.library.updateSet, {
        description: "",
        name: "搶走",
        setId: theirs,
        token,
      })
    ).rejects.toThrow("not-found");
    await expect(
      t.mutation(api.admin.library.removeCard, {
        cardId: must(card).id,
        token,
      })
    ).rejects.toThrow("not-found");
    await expect(
      t.mutation(api.admin.library.share, {
        ...mine,
        missionIds,
        to: { setId: theirs },
      })
    ).rejects.toThrow("not-found");

    // Into one's own set, and a new name for it.
    await t.mutation(api.admin.library.share, {
      ...mine,
      missionIds,
      to: { setId: own },
    });
    await t.mutation(api.admin.library.updateSet, {
      description: "說明",
      name: "改名",
      setId: own,
      token,
    });
    expect(await t.query(api.library.sets, {})).toMatchObject([
      { cards: 1, name: "別人的" },
      { cards: 2, description: "說明", name: "改名" },
    ]);

    // The organizer goes with the event. The set stays, for super admins.
    await t.mutation(api.admin.events.remove, { ...key, name: "聖誕" });
    expect(
      await t.query(api.admin.library.list, { token: key.token })
    ).toMatchObject([{ canEdit: true }, { canEdit: true }]);
    await t.mutation(api.admin.library.removeSet, {
      setId: own,
      token: key.token,
    });
    expect(await t.query(api.library.sets, {})).toMatchObject([
      { name: "別人的" },
    ]);
  });

  it("refuses a set without a name, and cards of another event", async () => {
    const { first, key, t } = await sharedSet();
    await expect(share(t, key, [first], " ")).rejects.toThrow("invalid-text");
    const other = await t.mutation(api.admin.events.create, {
      description: "",
      name: "新年",
      token: key.token,
    });
    await expect(
      share(t, { eventId: other, token: key.token }, [first])
    ).rejects.toThrow("stale");
    await expect(share(t, key, [])).rejects.toThrow("stale");
  });
});
