/**
 * What kind of picture some bytes are, from the bytes alone: what the browser
 * or a file's name calls them is not asked. Only these two kinds are kept.
 */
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
