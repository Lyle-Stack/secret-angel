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

/**
 * Whether a JPEG or a WebP carries what the camera or an editor wrote about
 * it: EXIF (where and when it was taken), XMP or IPTC. A picture of the
 * library is published as it is, so it has to come without.
 */
export function hasMetadata(bytes: Uint8Array): boolean {
  const kind = imageType(bytes);
  if (kind === "image/webp") {
    return webpChunks(bytes).some((name) => name === "EXIF" || name === "XMP ");
  }
  // APP1 holds EXIF and XMP, APP13 holds IPTC.
  return kind === "image/jpeg" && jpegSegments(bytes).some(isMetadataMarker);
}

function isMetadataMarker(marker: number): boolean {
  return marker === 0xe1 || marker === 0xed;
}

/** The markers of the segments before the picture itself begins. */
function jpegSegments(bytes: Uint8Array): number[] {
  const view = viewOf(bytes);
  const markers: number[] = [];
  let at = 2;
  while (at + 4 <= bytes.length && bytes[at] === 0xff) {
    const marker = view.getUint8(at + 1);
    // Start of scan: what follows is the picture.
    if (marker === 0xda) {
      break;
    }
    markers.push(marker);
    at += 2 + view.getUint16(at + 2);
  }
  return markers;
}

/** The names of the chunks after "RIFF", the size and "WEBP". */
function webpChunks(bytes: Uint8Array): string[] {
  const view = viewOf(bytes);
  const names: string[] = [];
  let at = 12;
  while (at + 8 <= bytes.length) {
    names.push(String.fromCodePoint(...bytes.subarray(at, at + 4)));
    const size = view.getUint32(at + 4, true);
    // A chunk of odd size is followed by one byte to make it even.
    at += 8 + size + (size % 2);
  }
  return names;
}

function viewOf(bytes: Uint8Array): DataView {
  return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
}
