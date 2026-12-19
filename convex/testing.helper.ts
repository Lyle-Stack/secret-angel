import { register } from "@convex-dev/rate-limiter/test";
import { convexTest } from "convex-test";
import { vi } from "vitest";

import { DEFAULT_POINTS } from "../shared/limits";
import { HOUR_MS } from "../shared/time";
import { api, internal } from "./_generated/api";
import type { Id } from "./_generated/dataModel";
import schema from "./schema";

/** For tests. Convex skips a module whose name holds two dots. */

const modules = import.meta.glob([
  "./**/*.ts",
  "!./**/*.test.ts",
  "!./**/*.helper.ts",
]);

export const ADMIN = { name: "藏鏡人", pin: "4827" };
/** A whole hour, so that rounds can be placed around it. */
export const NOW = 1_800_000 * 1_000_000 - ((1_800_000 * 1_000_000) % HOUR_MS);

export type Backend = ReturnType<typeof newBackend>;

export function newBackend() {
  const t = convexTest({ modules, schema, transactionLimits: true });
  register(t);
  return t;
}

export function stubWorld(): void {
  vi.useFakeTimers({ now: NOW });
  vi.stubEnv("PIN_KEY", btoa("k".repeat(32)));
  vi.stubEnv("PIN_PEPPER", btoa("p".repeat(32)));
  vi.stubEnv("ALLOW_DEV_SEED", "yes");
}

export function restoreWorld(): void {
  vi.useRealTimers();
  vi.unstubAllEnvs();
}

/** A signed-in admin with an empty event. `key` goes into every admin call. */
export async function newEvent() {
  const t = newBackend();
  await t.mutation(internal.bootstrap.createSuperAdmin, ADMIN);
  const login = await t.mutation(api.auth.loginAdmin, ADMIN);
  if (!login.ok) {
    throw new Error("login failed");
  }
  const { token } = login;
  const eventId = await t.mutation(api.admin.events.create, {
    description: "",
    name: "聖誕",
    token,
  });
  return { key: { eventId, token }, t };
}

export type Key = Awaited<ReturnType<typeof newEvent>>["key"];

export function read(t: Backend, key: Key, showAnswers = true) {
  return t.query(api.admin.events.get, { ...key, showAnswers });
}

export function addRound(
  t: Backend,
  key: Key,
  fromHour: number,
  toHour: number,
  roundId: Id<"rounds"> | null = null
) {
  return t.mutation(api.admin.rounds.save, {
    ...key,
    ...DEFAULT_POINTS,
    endsAt: NOW + toHour * HOUR_MS,
    roundId,
    startsAt: NOW + fromHour * HOUR_MS,
  });
}

export const PEOPLE = ["甲", "乙", "丙", "丁"];

/**
 * 甲 guards 乙, 乙 guards 丙, 丙 guards 丁 and 丁 guards 甲. The first round is
 * open now, the second one follows it.
 */
export async function runningGame(names: readonly string[] = PEOPLE) {
  const { key, t } = await newEvent();
  await t.mutation(api.admin.players.importRows, {
    ...key,
    rows: names.map((name) => ({ name })),
  });
  const missionId = await t.mutation(api.admin.missions.save, {
    ...key,
    body: "內容",
    missionId: null,
    title: "任務",
  });
  await addRound(t, key, 0, 1);
  await addRound(t, key, 1, 2);
  const draft = await read(t, key);
  const ids = draft.players.map(({ id }) => id);
  await t.mutation(api.admin.pairing.save, {
    ...key,
    expectedVersion: draft.pairing.version,
    rows: ids.map((angelId, index) => ({
      angelId,
      missionId,
      wardId: ids[(index + 1) % ids.length] ?? null,
    })),
  });
  const { missing } = await t.mutation(api.admin.events.start, key);
  if (missing.length > 0) {
    throw new Error(`cannot start: ${JSON.stringify(missing)}`);
  }

  const links = await t.mutation(api.admin.players.credentials, key);
  const people = await Promise.all(
    names.map(async (name) => {
      const link = links.find((each) => each.name === name);
      const login = await t.mutation(api.auth.loginByLink, {
        linkCode: link?.linkCode ?? "",
        pin: link?.pin ?? "",
      });
      if (!link || !login.ok) {
        throw new Error(`no login for ${name}`);
      }
      return { id: link.playerId, name, token: login.token };
    })
  );
  const { rounds } = await read(t, key);
  return {
    key,
    people,
    person: (name: string) => must(people.find((each) => each.name === name)),
    round: (number: number) =>
      must(rounds.find((each) => each.number === number)).id,
    t,
  };
}

/** 甲 still guards 乙, but is now guarded by 丙 and no longer by 丁. */
export async function repairWithOtherAngel({
  key,
  person,
  t,
}: Awaited<ReturnType<typeof runningGame>>): Promise<void> {
  const { answers, pairing } = await read(t, key);
  const wards = new Map([
    [person("甲").id, person("乙").id],
    [person("乙").id, person("丁").id],
    [person("丁").id, person("丙").id],
    [person("丙").id, person("甲").id],
  ]);
  await t.mutation(api.admin.pairing.save, {
    ...key,
    expectedVersion: pairing.version,
    rows: must(answers).map((row) => ({
      ...row,
      wardId: wards.get(row.angelId) ?? null,
    })),
  });
}

export function must<T>(value: T | null | undefined): T {
  if (value === null || value === undefined) {
    throw new Error("missing");
  }
  return value;
}

/** The first bytes of a JPEG, padded to `size`. */
export function jpeg(size = 100): ArrayBuffer {
  const bytes = new Uint8Array(size);
  bytes.set([0xff, 0xd8, 0xff]);
  return bytes.buffer;
}
