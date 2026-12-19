import { IMAGE_MAX_BYTES } from "../../shared/limits";
import type { Id } from "../_generated/dataModel";
import type { MutationCtx } from "../_generated/server";
import { fail } from "./fail";

/**
 * Stores a new picture, or none, in place of `old`, whose file goes with it.
 * One transaction: a refusal leaves no file and keeps the old one.
 */
export async function replaceImage(
  ctx: MutationCtx,
  old: Id<"_storage"> | undefined,
  bytes: ArrayBuffer | null
): Promise<Id<"_storage"> | undefined> {
  const next = bytes === null ? undefined : await storeImage(ctx, bytes);
  if (old) {
    await ctx.storage.delete(old);
  }
  return next;
}

async function storeImage(
  ctx: MutationCtx,
  bytes: ArrayBuffer
): Promise<Id<"_storage">> {
  const type = imageType(new Uint8Array(bytes));
  if (type === null || bytes.byteLength > IMAGE_MAX_BYTES) {
    return fail("bad-image");
  }
  return await ctx.storage.store(new Blob([bytes], { type }));
}

/** From the bytes alone; what the browser calls the file is not asked. */
export function imageType(
  bytes: Uint8Array
): "image/jpeg" | "image/webp" | null {
  const has = (at: number, ...expected: number[]) =>
    expected.every((byte, index) => bytes[at + index] === byte);
  if (has(0, 0xff, 0xd8, 0xff)) {
    return "image/jpeg";
  }
  // "RIFF", four bytes of size, "WEBP".
  return has(0, 0x52, 0x49, 0x46, 0x46) && has(8, 0x57, 0x45, 0x42, 0x50)
    ? "image/webp"
    : null;
}
