import { describe, expect, it } from "vitest";

import { hasMetadata, imageType } from "./images";

const text = (value: string) =>
  [...value].map((each) => each.codePointAt(0) ?? 0);

/** A JPEG of these segments, each a marker and what it holds, then a scan. */
function jpeg(...segments: [marker: number, content: number[]][]): Uint8Array {
  return new Uint8Array([
    0xff,
    0xd8,
    ...segments.flatMap(([marker, content]) => [
      0xff,
      marker,
      Math.floor((content.length + 2) / 256),
      (content.length + 2) % 256,
      ...content,
    ]),
    0xff,
    0xda,
    // Inside the picture, what looks like a marker is not one.
    0xff,
    0xe1,
    0x00,
  ]);
}

/** A WebP of these chunks, each a name of four letters and what it holds. */
function webp(...chunks: [name: string, content: number[]][]): Uint8Array {
  const body = chunks.flatMap(([name, content]) => [
    ...text(name),
    content.length % 256,
    Math.floor(content.length / 256),
    0,
    0,
    ...content,
    ...(content.length % 2 === 1 ? [0] : []),
  ]);
  return new Uint8Array([
    ...text("RIFF"),
    0,
    0,
    0,
    0,
    ...text("WEBP"),
    ...body,
  ]);
}

describe("the kind of a picture", () => {
  it("is read from its first bytes", () => {
    expect(imageType(jpeg())).toBe("image/jpeg");
    expect(imageType(webp())).toBe("image/webp");
    expect(imageType(new Uint8Array(text("<svg></svg>")))).toBeNull();
    expect(imageType(new Uint8Array())).toBeNull();
  });
});

describe("what a camera wrote into a picture", () => {
  const APP0 = [0xe0, text("JFIF")] as [number, number[]];
  const APP2 = [0xe2, text("ICC_PROFILE")] as [number, number[]];

  it("is found in a JPEG, wherever it stands", () => {
    expect(hasMetadata(jpeg())).toBe(false);
    expect(hasMetadata(jpeg(APP0, APP2, [0xdb, [1, 2, 3]]))).toBe(false);
    expect(hasMetadata(jpeg([0xe1, text("Exif")]))).toBe(true);
    expect(
      hasMetadata(jpeg(APP0, APP2, [0xe1, text("http://ns.adobe.com")]))
    ).toBe(true);
    expect(hasMetadata(jpeg(APP0, [0xed, text("Photoshop 3.0")]))).toBe(true);
  });

  it("is found in a WebP, after chunks of any size", () => {
    expect(hasMetadata(webp(["VP8 ", [1, 2, 3]]))).toBe(false);
    expect(
      hasMetadata(webp(["VP8X", [0]], ["ICCP", [1, 2]], ["VP8L", [9]]))
    ).toBe(false);
    expect(
      hasMetadata(webp(["VP8X", [0]], ["VP8 ", [1, 2, 3]], ["EXIF", [7]]))
    ).toBe(true);
    expect(hasMetadata(webp(["VP8 ", [1]], ["XMP ", text("<x/>")]))).toBe(true);
  });

  it("is not looked for in what is no picture, nor past its end", () => {
    expect(hasMetadata(new Uint8Array(text("EXIF EXIF EXIF")))).toBe(false);
    expect(
      hasMetadata(new Uint8Array([0xff, 0xd8, 0xff, 0xe0, 0xff, 0xff]))
    ).toBe(false);
    expect(hasMetadata(webp(["VP8 ", [1, 2]]).subarray(0, 21))).toBe(false);
  });
});
