import { IMAGE_MAX_BYTES } from "../../shared/limits";

/**
 * Makes a photo small before it is sent. The server only checks and stores.
 *
 * WebP where the browser can make it, else JPEG: no Safari makes WebP, it
 * silently answers a PNG instead. Drawing it anew also drops the EXIF data,
 * and with it where a photo was taken.
 */

/** Twice the size that it is shown in, for sharp screens. */
const AVATAR_SIDE = 200;
const PHOTO_SIDE = 1200;
/** Below this a photo is no longer worth sending. */
const MIN_SIDE = 320;
const SHRINK = 0.8;
const TARGET_BYTES = 200_000;

const FORMATS = [
  { quality: 0.7, type: "image/webp" },
  { quality: 0.85, type: "image/jpeg" },
] as const;

export class ImageError extends Error {
  readonly reason: "cannot-read" | "too-large";

  constructor(reason: "cannot-read" | "too-large") {
    super(reason);
    this.name = "ImageError";
    this.reason = reason;
  }
}

/** A square from the middle. */
export async function prepareAvatar(file: File): Promise<ArrayBuffer> {
  const bitmap = await decode(file);
  try {
    const side = Math.min(bitmap.width, bitmap.height);
    return await encode(
      bitmap,
      {
        height: side,
        width: side,
        x: (bitmap.width - side) / 2,
        y: (bitmap.height - side) / 2,
      },
      [AVATAR_SIDE]
    );
  } finally {
    bitmap.close();
  }
}

export async function preparePhoto(file: File): Promise<ArrayBuffer> {
  const bitmap = await decode(file);
  try {
    const sides: number[] = [
      Math.min(PHOTO_SIDE, Math.max(bitmap.width, bitmap.height)),
    ];
    for (
      let side = (sides[0] ?? 0) * SHRINK;
      side >= MIN_SIDE;
      side *= SHRINK
    ) {
      sides.push(Math.floor(side));
    }
    return await encode(
      bitmap,
      { height: bitmap.height, width: bitmap.width, x: 0, y: 0 },
      sides
    );
  } finally {
    bitmap.close();
  }
}

interface Crop {
  height: number;
  width: number;
  x: number;
  y: number;
}

async function decode(file: File): Promise<ImageBitmap> {
  try {
    return await createImageBitmap(file);
  } catch {
    throw new ImageError("cannot-read");
  }
}

/** The largest of `sides` that meets the target, else that meets the limit. */
async function encode(
  bitmap: ImageBitmap,
  crop: Crop,
  sides: readonly number[]
): Promise<ArrayBuffer> {
  const formats = [...FORMATS];
  let fallback: Blob | null = null;
  for (const side of sides) {
    const blob = await encodeAt(bitmap, crop, side, formats);
    if (blob.size <= TARGET_BYTES) {
      return await blob.arrayBuffer();
    }
    if (fallback === null && blob.size <= IMAGE_MAX_BYTES) {
      fallback = blob;
    }
  }
  if (fallback === null) {
    throw new ImageError("too-large");
  }
  return await fallback.arrayBuffer();
}

async function encodeAt(
  bitmap: ImageBitmap,
  crop: Crop,
  side: number,
  formats: (typeof FORMATS)[number][]
): Promise<Blob> {
  const scale = side / Math.max(crop.width, crop.height);
  const canvas = document.createElement("canvas");
  canvas.width = Math.max(1, Math.round(crop.width * scale));
  canvas.height = Math.max(1, Math.round(crop.height * scale));
  const context = canvas.getContext("2d");
  if (!context) {
    throw new ImageError("cannot-read");
  }
  // A JPEG has no transparency: without this it would turn black.
  context.fillStyle = "#ffffff";
  context.fillRect(0, 0, canvas.width, canvas.height);
  context.drawImage(
    bitmap,
    crop.x,
    crop.y,
    crop.width,
    crop.height,
    0,
    0,
    canvas.width,
    canvas.height
  );
  for (;;) {
    const [format] = formats;
    if (!format) {
      throw new ImageError("cannot-read");
    }
    const blob = await toBlob(canvas, format.type, format.quality);
    if (blob?.type === format.type) {
      return blob;
    }
    // This browser cannot make it, so it is not asked again.
    formats.shift();
  }
}

function toBlob(
  canvas: HTMLCanvasElement,
  type: string,
  quality: number
): Promise<Blob | null> {
  // oxlint-disable-next-line promise/avoid-new -- `toBlob` has only a callback
  return new Promise((resolve) => {
    canvas.toBlob(resolve, type, quality);
  });
}
