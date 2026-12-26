import { useSyncExternalStore } from "react";

import { isCode } from "../../shared/ids";

/**
 * Who this browser is signed in as. An admin and players are kept apart,
 * because the organizer plays too and is both at once, by one token or by two.
 */

const ADMIN_KEY = "sa.admin";
const PLAYERS_KEY = "sa.players";
const CHANGED = "sa.changed";

export interface PlayerSession {
  /** Their own personal link, so that it can open without a login. */
  linkCode: string;
  token: string;
}

/** By event code: one person per event and browser. */
type PlayerSessions = Record<string, PlayerSession>;

export function useAdminToken(): string | null {
  return useSyncExternalStore(subscribe, () => localStorage.getItem(ADMIN_KEY));
}

export function usePlayerSession(eventCode: string): PlayerSession | null {
  return parse(useStoredPlayers())[eventCode] ?? null;
}

/**
 * The codes of the events that this browser is signed in to, the latest
 * first. One whose event is gone is taken out with `storePlayer(code, null)`.
 */
export function usePlayerEvents(): string[] {
  return Object.keys(parse(useStoredPlayers())).filter(isCode).toReversed();
}

/** The event that the owner of this personal link is signed in to. */
export function useEventOfLink(linkCode: string): string | null {
  const found = Object.entries(parse(useStoredPlayers())).find(
    ([, session]) => session.linkCode === linkCode
  );
  return found?.[0] ?? null;
}

export function storeAdmin(token: string | null): void {
  write(ADMIN_KEY, token);
}

export function storePlayer(
  eventCode: string,
  session: PlayerSession | null
): void {
  const { [eventCode]: _, ...others } = parse(
    localStorage.getItem(PLAYERS_KEY)
  );
  write(
    PLAYERS_KEY,
    JSON.stringify(session ? { ...others, [eventCode]: session } : others)
  );
}

/** Forgets everyone who is signed in here, and answers their tokens. */
export function takeSessions(): Set<string> {
  const admin = localStorage.getItem(ADMIN_KEY);
  const players = Object.values(parse(localStorage.getItem(PLAYERS_KEY)));
  write(ADMIN_KEY, null);
  write(PLAYERS_KEY, null);
  return new Set([
    ...(admin === null ? [] : [admin]),
    ...players.map(({ token }) => token),
  ]);
}

function useStoredPlayers(): string | null {
  return useSyncExternalStore(subscribe, () =>
    localStorage.getItem(PLAYERS_KEY)
  );
}

function parse(stored: string | null): PlayerSessions {
  try {
    return stored === null ? {} : (JSON.parse(stored) as PlayerSessions);
  } catch {
    return {};
  }
}

function write(key: string, value: string | null): void {
  if (value === null) {
    localStorage.removeItem(key);
  } else {
    localStorage.setItem(key, value);
  }
  // `storage` fires in the other tabs only.
  window.dispatchEvent(new Event(CHANGED));
}

function subscribe(onChange: () => void): () => void {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGED, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGED, onChange);
  };
}
