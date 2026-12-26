import { randomFrom } from "../../shared/ids";
import { PIN_LENGTH } from "../../shared/limits";
import { env } from "../_generated/server";
import { fromBase64, toBase64, toHex, utf8 } from "./bytes";

/**
 * A player's PIN can be read back, because the organizer sends it again to
 * whoever forgot; an admin's cannot. Four digits fall to any search, so what
 * protects both is a key that is not in the database (docs/adr/0003).
 */

const IV_BYTES = 12;
const KEY_BYTES = 32;

export function isPin(value: string): boolean {
  return new RegExp(`^[0-9]{${PIN_LENGTH}}$`, "u").test(value);
}

/** A random PIN that nobody in `used` has. An event has at most 30. */
export function newPin(used: ReadonlySet<string>): string {
  for (;;) {
    const pin = randomFrom("0123456789", PIN_LENGTH);
    if (!used.has(pin)) {
      return pin;
    }
  }
}

export async function encryptPin(pin: string): Promise<string> {
  const iv = crypto.getRandomValues(new Uint8Array(IV_BYTES));
  const key = await aesKey();
  const sealed = await crypto.subtle.encrypt(
    { iv, name: "AES-GCM" },
    key,
    utf8(pin)
  );
  return toBase64(new Uint8Array([...iv, ...new Uint8Array(sealed)]));
}

/**
 * `null` when it was made with another PIN_KEY. Not an error: after a lost key,
 * the roster must still open and give people new PINs one by one.
 */
export async function decryptPin(cipher: string): Promise<string | null> {
  const bytes = fromBase64(cipher);
  const key = await aesKey();
  try {
    const opened = await crypto.subtle.decrypt(
      { iv: bytes.slice(0, IV_BYTES), name: "AES-GCM" },
      key,
      bytes.slice(IV_BYTES)
    );
    return new TextDecoder().decode(opened);
  } catch {
    return null;
  }
}

export function newSalt(): string {
  return toBase64(crypto.getRandomValues(new Uint8Array(16)));
}

export async function hashPin(pin: string, salt: string): Promise<string> {
  const key = await crypto.subtle.importKey(
    "raw",
    secret("PIN_PEPPER"),
    { hash: "SHA-256", name: "HMAC" },
    false,
    ["sign"]
  );
  const mac = await crypto.subtle.sign("HMAC", key, utf8(`${salt}:${pin}`));
  return toHex(new Uint8Array(mac));
}

function aesKey(): Promise<CryptoKey> {
  return crypto.subtle.importKey("raw", secret("PIN_KEY"), "AES-GCM", false, [
    "encrypt",
    "decrypt",
  ]);
}

/** A short or mistyped key would work and protect little, so it is refused. */
function secret(name: "PIN_KEY" | "PIN_PEPPER"): Uint8Array<ArrayBuffer> {
  const bytes = fromBase64(env[name]);
  if (bytes.length !== KEY_BYTES) {
    throw new Error(`${name} must be ${KEY_BYTES} bytes in base64`);
  }
  return bytes;
}
