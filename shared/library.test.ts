import { describe, expect, it } from "vitest";

import file from "../public/library.json";
import {
  checkLibrary,
  filterTasks,
  inBatches,
  libraryFile,
  parseLibrary,
  parseTags,
  tagsOf,
} from "./library";
import type { LibraryTask } from "./library";
import { MAX_TASK_TAGS, TEXT_MAX } from "./limits";

function task(title: string, ...tags: string[]): LibraryTask {
  return { body: "", image: null, tags, title };
}

describe("the file of the library", () => {
  // 🚨 What keeps a wrong edit of the file out of the repository.
  it("is right, and not empty", () => {
    const { problems, tasks } = checkLibrary(file);
    expect(problems).toEqual([]);
    expect(tasks.length).toBeGreaterThan(0);
  });
});

describe("writing a library", () => {
  it("gives a file that reads back the same", () => {
    const tasks = [
      { body: '兩行\n「引號」"', image: null, tags: [], title: "一" },
      { body: "", image: "/images/a.webp", tags: ["甲", "乙"], title: "二" },
    ];
    expect(parseLibrary(JSON.parse(libraryFile(tasks)))).toEqual(tasks);
    expect(
      parseLibrary(JSON.parse(libraryFile(checkLibrary(file).tasks)))
    ).toEqual(checkLibrary(file).tasks);
    expect(parseLibrary(JSON.parse(libraryFile([])))).toEqual([]);
  });
});

describe("reading a library", () => {
  const problemsOf = (...tasks: unknown[]) => checkLibrary({ tasks }).problems;

  it("fills in what a task may leave out", () => {
    expect(parseLibrary({ tasks: [{ title: "任務" }] })).toEqual([
      { body: "", image: null, tags: [], title: "任務" },
    ]);
    expect(parseLibrary({ tasks: [] })).toEqual([]);
  });

  it("refuses what is not a library", () => {
    for (const raw of [null, [], "tasks", {}, { tasks: {} }]) {
      expect(parseLibrary(raw)).toBeNull();
    }
    expect(parseLibrary({ sets: [], tasks: [] })).toBeNull();
  });

  it("names the task and what is wrong with it", () => {
    expect(problemsOf({ title: "好的" }, { title: "好的" })).toEqual([
      "第 2 個任務「好的」：標題和前面的任務重複",
    ]);
    expect(problemsOf({ tag: ["a"], title: "打錯字" })).toEqual([
      "第 1 個任務「打錯字」：不認得「tag」",
    ]);
    expect(problemsOf("任務")).toHaveLength(1);
  });

  it("holds every text to the limits of a card", () => {
    const long = (length: number) => "字".repeat(length);
    const wrong = [
      {},
      { title: "" },
      { title: " 前後空白 " },
      { title: 5 },
      { title: long(TEXT_MAX.missionTitle + 1) },
      { body: long(TEXT_MAX.missionBody + 1), title: "說明太長" },
      { body: null, title: "說明不是文字" },
      { tags: "簡單", title: "標籤不是清單" },
      { tags: ["有 空白"], title: "標籤" },
      { tags: [""], title: "標籤" },
      { tags: ["重複", "重複"], title: "標籤" },
      { tags: [long(TEXT_MAX.tag + 1)], title: "標籤" },
      {
        tags: Array.from({ length: MAX_TASK_TAGS + 1 }, (_, at) => `標籤${at}`),
        title: "標籤太多",
      },
      { image: "", title: "圖片" },
      { image: 3, title: "圖片" },
      { image: "images/a.webp", title: "圖片" },
      { image: "/images/a.png", title: "圖片" },
      { image: "/images/A.webp", title: "圖片" },
      { image: "/images/../library.json", title: "圖片" },
      { image: "/images/sub/a.webp", title: "圖片" },
      { image: "/images/a.webp?x=1", title: "圖片" },
      { image: "https://example.com/images/a.webp", title: "圖片" },
      { image: "//example.com/images/a.webp", title: "圖片" },
    ];
    for (const entry of wrong) {
      expect(problemsOf(entry), JSON.stringify(entry)).toHaveLength(1);
    }
    expect(
      problemsOf({
        body: long(TEXT_MAX.missionBody),
        image: "/images/a.webp",
        tags: [long(TEXT_MAX.tag)],
        title: long(TEXT_MAX.missionTitle),
      })
    ).toEqual([]);
  });

  it("takes a picture of the site's own folder, in three kinds", () => {
    for (const image of [
      "/images/a.webp",
      "/images/note-2.jpg",
      "/images/9.jpeg",
    ]) {
      expect(problemsOf({ image, title: "圖片" }), image).toEqual([]);
    }
  });

  it("counts an emoji as one", () => {
    expect(
      problemsOf({ tags: ["👨‍👩‍👧‍👦".repeat(TEXT_MAX.tag)], title: "家" })
    ).toEqual([]);
  });
});

describe("parts of a list", () => {
  const parts = (sizes: number[], limit: number) =>
    inBatches(sizes, [{ limit, of: (size) => size }]);

  it("stay under the limit, in the order given", () => {
    expect(parts([], 10)).toEqual([]);
    expect(parts([4, 4, 4, 0, 6], 10)).toEqual([
      [4, 4],
      [4, 0, 6],
    ]);
    expect(parts([0, 0, 0], 10)).toEqual([[0, 0, 0]]);
    expect(parts([5, 5], 10)).toEqual([[5, 5]]);
  });

  it("leave what is too large alone in its part", () => {
    expect(parts([3, 12, 3, 3], 10)).toEqual([[3], [12], [3, 3]]);
  });

  it("hold to every limit at once", () => {
    // Pictures by their size, and three of them at most: 0 is a card without.
    const cut = (sizes: number[]) =>
      inBatches(sizes, [
        { limit: 10, of: (size) => size },
        { limit: 3, of: (size) => (size > 0 ? 1 : 0) },
      ]);
    expect(cut([1, 1, 1, 1, 1])).toEqual([
      [1, 1, 1],
      [1, 1],
    ]);
    expect(cut([1, 0, 1, 0, 1, 0, 1])).toEqual([[1, 0, 1, 0, 1, 0], [1]]);
    expect(cut([6, 6, 1, 1, 1])).toEqual([[6], [6, 1, 1], [1]]);
    expect(cut([0, 0, 0, 0])).toEqual([[0, 0, 0, 0]]);
  });
});

describe("tags", () => {
  it("are listed with the most used first", () => {
    expect(
      tagsOf([task("一", "室內", "簡單"), task("二", "簡單"), task("三")])
    ).toEqual([
      { count: 2, tag: "簡單" },
      { count: 1, tag: "室內" },
    ]);
  });

  it("are typed in one line", () => {
    expect(parseTags(" 室內，簡單、室內 a,b")).toBeNull();
    expect(parseTags(" 室內，簡單、室內 a")).toEqual(["室內", "簡單", "a"]);
    expect(parseTags("")).toEqual([]);
    expect(parseTags("字".repeat(TEXT_MAX.tag + 1))).toBeNull();
  });
});

describe("searching", () => {
  const tasks = [
    task("留一張小紙條", "文字", "簡單"),
    task("請喝 Ａ 牌飲料", "禮物"),
    task("合照", "簡單"),
  ];
  const titles = (search: string, tag: string | null = null) =>
    filterTasks(tasks, { search, tag }).map(({ title }) => title);

  it("looks in the title and the tags, for every word", () => {
    expect(titles("")).toHaveLength(3);
    expect(titles("紙條")).toEqual(["留一張小紙條"]);
    expect(titles("簡單")).toEqual(["留一張小紙條", "合照"]);
    expect(titles("簡單 合")).toEqual(["合照"]);
    expect(titles("沒有")).toEqual([]);
  });

  it("takes full-width for half-width, and any case", () => {
    expect(titles("a 牌")).toEqual(["請喝 Ａ 牌飲料"]);
  });

  it("keeps to the tag that was chosen", () => {
    expect(titles("", "簡單")).toEqual(["留一張小紙條", "合照"]);
    expect(titles("紙", "禮物")).toEqual([]);
  });
});
