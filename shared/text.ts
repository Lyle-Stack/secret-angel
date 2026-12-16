import { REASON_MIN_VISIBLE, TEXT_MAX } from "./limits";

/** A name as stored: no space around it, one space inside. */
export function cleanName(raw: string): string {
  return raw.trim().replaceAll(/\s+/gu, " ");
}

/**
 * A name as compared, at login and for duplicates: full-width and half-width
 * are the same, and so are upper and lower case.
 */
export function nameKey(raw: string): string {
  return cleanName(raw.normalize("NFKC")).toLowerCase();
}

const SEGMENTER = new Intl.Segmenter("zh-Hant", { granularity: "grapheme" });

/** The length a person counts: an emoji joined from several is one. */
export function countCharacters(text: string): number {
  return [...SEGMENTER.segment(text)].length;
}

/** A name ready to store, or `null` when it is empty or too long. */
export function parseName(raw: string): string | null {
  const name = cleanName(raw);
  return name !== "" && countCharacters(name) <= TEXT_MAX.name ? name : null;
}

/**
 * A longer text ready to store, or `null` when it is too long, or empty where
 * something must be written.
 */
export function parseText(
  raw: string,
  max: number,
  { required = false }: { required?: boolean } = {}
): string | null {
  const text = raw.trim();
  return (text === "" && required) || countCharacters(text) > max ? null : text;
}

/** A guess's reason ready to store, or `null` when too short or too long. */
export function parseReason(raw: string): string | null {
  const reason = raw.trim();
  const visible = countCharacters(reason.replaceAll(/\s/gu, ""));
  return visible >= REASON_MIN_VISIBLE &&
    countCharacters(reason) <= TEXT_MAX.reason
    ? reason
    : null;
}
