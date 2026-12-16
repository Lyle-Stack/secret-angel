import { CODE_LENGTH } from "./limits";

/**
 * No vowel, so no word is spelt, and no character mistaken for another
 * (1 l I, 0 O o, 2 Z, 5 S, u v, …): for a code a person reads or types.
 */
export const CODE_ALPHABET = "6789BCDFGHJKLMNPQRTWbcdfghjkmnpqrtwz";

const CODE_PATTERN = new RegExp(`^[${CODE_ALPHABET}]{${CODE_LENGTH}}$`, "u");

/** A code for `/e/<code>` or `/j/<code>`. The caller checks it is unused. */
export function newCode(): string {
  return randomFrom(CODE_ALPHABET, CODE_LENGTH);
}

/** Whether a string has the shape of a code, before any database read. */
export function isCode(value: string): boolean {
  return CODE_PATTERN.test(value);
}

/**
 * `length` characters drawn uniformly from `alphabet` with `crypto`.
 *
 * A byte folded with `%` favours the first characters whenever the alphabet's
 * size does not divide 256, so a byte in that tail is drawn again.
 */
export function randomFrom(alphabet: string, length: number): string {
  const size = alphabet.length;
  if (size === 0 || size > 256) {
    throw new RangeError("the alphabet must hold 1 to 256 characters");
  }
  if (!Number.isInteger(length) || length < 0) {
    throw new RangeError("the length must be a whole number");
  }
  const limit = 256 - (256 % size);
  let out = "";
  while (out.length < length) {
    const bytes = crypto.getRandomValues(new Uint8Array(length - out.length));
    for (const byte of bytes) {
      if (byte < limit) {
        out += alphabet.charAt(byte % size);
      }
    }
  }
  return out;
}
