import { useMutation } from "convex/react";
import { useEffect, useSyncExternalStore } from "react";

import { api } from "../../convex/_generated/api";
import { lastChange } from "../../shared/rounds";
import type { RoundTime } from "../../shared/rounds";

const TICK_MS = 1000;

/** The server's time less this device's. A phone's clock may be wrong. */
let offset = 0;
let isMeasured = false;

/** One clock for the page: what reads it is told of every tick together. */
let tick = Date.now();
let timer: ReturnType<typeof setInterval> | undefined;
const listeners = new Set<() => void>();

/** The server's time. Only for showing: the server decides. */
export function serverNow(): number {
  return Date.now() + offset;
}

/**
 * Something told from the server's time. It is worked out every second, but
 * only a different answer draws again, so `read` should answer no more than
 * what is shown, and never an object.
 */
export function useClock<Shown extends number | string>(
  read: (now: number) => Shown
): Shown {
  const ask = useMutation(api.auth.clock);
  useEffect(() => {
    if (!isMeasured) {
      isMeasured = true;
      void measure(ask);
    }
  }, [ask]);
  return useSyncExternalStore(subscribe, () => read(readTick()));
}

/** Good for `roundPhase` as the time now is, and changes only when a phase does. */
export function useRoundTime(rounds: readonly RoundTime[]): number {
  return useClock((now) => lastChange(rounds, now));
}

/** Stands still between two ticks, as React wants, unless nobody makes it tick. */
function readTick(): number {
  if (timer === undefined && Math.abs(serverNow() - tick) >= TICK_MS) {
    tick = serverNow();
  }
  return tick;
}

function advance(): void {
  tick = serverNow();
  for (const listener of listeners) {
    listener();
  }
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener);
  timer ??= setInterval(advance, TICK_MS);
  return () => {
    listeners.delete(listener);
    if (listeners.size === 0) {
      clearInterval(timer);
      timer = undefined;
    }
  };
}

async function measure(ask: () => Promise<number>): Promise<void> {
  const sentAt = Date.now();
  try {
    offset = (await ask()) - (sentAt + Date.now()) / 2;
    advance();
  } catch {
    // Without an answer the device's own clock has to do.
  }
}

/** `2 天 3 小時`, `3 小時 20 分`, `20 分 5 秒` */
export function formatDuration(ms: number): string {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(seconds / 60);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  if (days > 0) {
    return hours % 24 > 0 ? `${days} 天 ${hours % 24} 小時` : `${days} 天`;
  }
  return hours > 0
    ? `${hours} 小時 ${minutes % 60} 分`
    : `${minutes} 分 ${seconds % 60} 秒`;
}
