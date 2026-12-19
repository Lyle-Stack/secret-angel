// @vitest-environment node
import { existsSync, readdirSync, readFileSync } from "node:fs";

import { describe, expect, it } from "vitest";

import file from "../public/library.json";
import { imageType } from "./images";
import { checkLibrary } from "./library";
import { IMAGE_MAX_BYTES } from "./limits";

const KINDS = {
  jpeg: "image/jpeg",
  jpg: "image/jpeg",
  webp: "image/webp",
} as const;

const FOLDER = "public/images";

/**
 * As they are spelt. The site tells `Note.webp` from `note.webp`, which the
 * disk of the one who edits may not.
 */
const names = new Set(existsSync(FOLDER) ? readdirSync(FOLDER) : []);

/** What is wrong with the file that a task names as its picture, if anything. */
function problemOf(image: string): string | null {
  const path = `public${image}`;
  if (!names.has(image.slice("/images/".length))) {
    return `${path} 不存在（檔名的大小寫也要一樣）`;
  }
  const bytes = readFileSync(path);
  const kind = KINDS[image.split(".").at(-1) as keyof typeof KINDS];
  if (imageType(bytes) !== kind) {
    return `${path} 的內容不是它副檔名說的那種圖片（只收 JPEG 和 WebP）`;
  }
  return bytes.byteLength > IMAGE_MAX_BYTES
    ? `${path} 超過 ${IMAGE_MAX_BYTES / 1000} KB`
    : null;
}

describe("the pictures of the library", () => {
  // 🚨 A task whose picture is missing, or one that an event would refuse to
  // copy, never reaches the front page.
  it("are files that an event can take", () => {
    const problems = checkLibrary(file).tasks.flatMap(({ image, title }) => {
      const problem = image === null ? null : problemOf(image);
      return problem === null ? [] : [`「${title}」：${problem}`];
    });
    expect(problems).toEqual([]);
  });
});
