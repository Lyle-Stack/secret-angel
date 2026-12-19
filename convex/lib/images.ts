import { imageType } from "../../shared/images";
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
