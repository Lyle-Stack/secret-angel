import { MAX_TASK_TAGS, TEXT_MAX } from "./limits";
import { countCharacters } from "./text";

/**
 * The library of tasks is a file, `public/library.json`. Whoever may push to
 * the repository may change it; nothing of it is in the database.
 */

/** One task, as the file holds it. */
export interface LibraryTask {
  body: string;
  /** Kept for a picture, later. Nothing reads it yet. */
  image: string | null;
  tags: string[];
  /** Tells the tasks apart: no two have the same. */
  title: string;
}

const KEYS = new Set(["body", "image", "tags", "title"]);

/**
 * Reads what the file holds, and says what is wrong with it in words for
 * whoever edits it. `body`, `tags` and `image` may be left out.
 */
export function checkLibrary(raw: unknown): {
  problems: string[];
  tasks: LibraryTask[];
} {
  if (!isRecord(raw) || !Array.isArray(raw.tasks)) {
    return { problems: ['檔案要是 { "tasks": [ … ] }'], tasks: [] };
  }
  const problems = Object.keys(raw)
    .filter((key) => key !== "tasks")
    .map((key) => `最外層不認得「${key}」`);
  const tasks: LibraryTask[] = [];
  const titles = new Set<string>();
  for (const [at, entry] of raw.tasks.entries()) {
    const found = checkTask(entry);
    const name = `第 ${at + 1} 個任務`;
    if (found.task && titles.has(found.task.title)) {
      found.problems.push("標題和前面的任務重複");
    }
    if (found.task && found.problems.length === 0) {
      titles.add(found.task.title);
      tasks.push(found.task);
    }
    problems.push(
      ...found.problems.map((problem) => `${name}${titleOf(entry)}：${problem}`)
    );
  }
  return { problems, tasks };
}

/** The tasks of a file that is right, or `null`. */
export function parseLibrary(raw: unknown): LibraryTask[] | null {
  const { problems, tasks } = checkLibrary(raw);
  return problems.length === 0 ? tasks : null;
}

/**
 * The file for these tasks, written the way the formatter keeps it, so that
 * what was exported can be pasted in as it is.
 */
export function libraryFile(tasks: readonly LibraryTask[]): string {
  if (tasks.length === 0) {
    return '{ "tasks": [] }\n';
  }
  const entries = tasks.map(({ body, image, tags, title }) =>
    [
      "    {",
      `      "title": ${quoted(title)},`,
      `      "body": ${quoted(body)},`,
      `      "tags": [${tags.map(quoted).join(", ")}],`,
      `      "image": ${quoted(image)}`,
      "    }",
    ].join("\n")
  );
  return `{\n  "tasks": [\n${entries.join(",\n")}\n  ]\n}\n`;
}

/** Tags as a person types them in one line, or `null` when they will not do. */
export function parseTags(raw: string): string[] | null {
  const tags = [...new Set(raw.split(/[\s,，、]+/u).filter(Boolean))];
  return tags.length <= MAX_TASK_TAGS && tags.every(isTag) ? tags : null;
}

/** Every tag in use, the most used first. */
export function tagsOf(
  tasks: readonly LibraryTask[]
): { count: number; tag: string }[] {
  const counts = new Map<string, number>();
  for (const tag of tasks.flatMap(({ tags }) => tags)) {
    counts.set(tag, (counts.get(tag) ?? 0) + 1);
  }
  return [...counts]
    .map(([tag, count]) => ({ count, tag }))
    .toSorted((a, b) => b.count - a.count || a.tag.localeCompare(b.tag));
}

/**
 * The tasks that have the tag, and every word of the search in their title or
 * tags. Full-width and half-width are the same, and so are upper and lower case.
 */
export function filterTasks(
  tasks: readonly LibraryTask[],
  { search, tag }: { search: string; tag: string | null }
): LibraryTask[] {
  const words = searchKey(search).split(/\s+/u).filter(Boolean);
  return tasks.filter(({ tags, title }) => {
    const text = searchKey([title, ...tags].join(" "));
    return (
      (tag === null || tags.includes(tag)) &&
      words.every((word) => text.includes(word))
    );
  });
}

function quoted(value: string | null): string {
  return JSON.stringify(value);
}

function searchKey(text: string): string {
  return text.normalize("NFKC").toLowerCase();
}

function checkTask(entry: unknown): {
  problems: string[];
  task: LibraryTask | null;
} {
  if (!isRecord(entry)) {
    return { problems: ['要是 { "title": … }'], task: null };
  }
  const { body = "", image = null, tags = [], title } = entry;
  const problems = Object.keys(entry)
    .filter((key) => !KEYS.has(key))
    .map((key) => `不認得「${key}」`);
  if (!isText(title, TEXT_MAX.missionTitle) || title === "") {
    problems.push(`標題要有 1 到 ${TEXT_MAX.missionTitle} 個字，前後不留空白`);
  }
  if (!isText(body, TEXT_MAX.missionBody)) {
    problems.push(`說明最多 ${TEXT_MAX.missionBody} 個字，前後不留空白`);
  }
  if (
    !Array.isArray(tags) ||
    tags.length > MAX_TASK_TAGS ||
    !tags.every(isTag) ||
    new Set(tags).size !== tags.length
  ) {
    problems.push(
      `標籤最多 ${MAX_TASK_TAGS} 個，每個 1 到 ${TEXT_MAX.tag} 個字，不含空白，不重複`
    );
  }
  if (image !== null && (typeof image !== "string" || image === "")) {
    problems.push("image 要是 null 或一段文字");
  }
  return problems.length === 0
    ? { problems, task: { body, image, tags, title } as LibraryTask }
    : { problems, task: null };
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === "object" && value !== null && !Array.isArray(value);
}

/** A text as the app would store it: trimmed, and not too long. */
function isText(value: unknown, max: number): value is string {
  return (
    typeof value === "string" &&
    value === value.trim() &&
    countCharacters(value) <= max
  );
}

function isTag(value: unknown): value is string {
  return isText(value, TEXT_MAX.tag) && value !== "" && !/\s/u.test(value);
}

function titleOf(entry: unknown): string {
  return isRecord(entry) && typeof entry.title === "string"
    ? `「${entry.title}」`
    : "";
}
