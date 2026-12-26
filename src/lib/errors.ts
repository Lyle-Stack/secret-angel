import { ConvexError } from "convex/values";

import { ERROR_MESSAGES } from "../../shared/errors";
import type { ErrorCode } from "../../shared/errors";

const UNEXPECTED = "發生問題，請再試一次";

/**
 * A failure that happened in the browser, already in words for the person.
 * The server's refusals come as codes instead.
 */
export class ToldError extends Error {
  constructor(message: string) {
    super(message);
    this.name = "ToldError";
  }
}

interface Refusal {
  code: ErrorCode;
  retryAfterMs?: number;
}

function refusalOf(error: unknown): Refusal | null {
  const data: unknown = error instanceof ConvexError ? error.data : null;
  return typeof data === "object" &&
    data !== null &&
    "code" in data &&
    String(data.code) in ERROR_MESSAGES
    ? (data as Refusal)
    : null;
}

export function codeOf(error: unknown): ErrorCode | null {
  return refusalOf(error)?.code ?? null;
}

export function messageOf(error: unknown): string {
  if (error instanceof ToldError) {
    return error.message;
  }
  const refusal = refusalOf(error);
  if (!refusal) {
    return UNEXPECTED;
  }
  return refusal.code === "too-fast" && refusal.retryAfterMs !== undefined
    ? `操作太頻繁，請 ${secondsOf(refusal.retryAfterMs)} 秒後再試`
    : ERROR_MESSAGES[refusal.code];
}

/** 「58 秒」 or 「4 分 58 秒」 */
export function waitOf(ms: number): string {
  const seconds = secondsOf(ms);
  return seconds <= 60
    ? `${seconds} 秒`
    : `${Math.floor(seconds / 60)} 分 ${seconds % 60} 秒`;
}

/** Rounded up, so that a wait never reads as over while it is not. */
export function secondsOf(ms: number): number {
  return Math.max(1, Math.ceil(ms / 1000));
}
