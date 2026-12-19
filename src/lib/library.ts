import { useSyncExternalStore } from "react";

import { parseLibrary } from "../../shared/library";
import type { LibraryTask } from "../../shared/library";

/** `undefined` until the file was read, and `null` when it cannot be. */
let tasks: LibraryTask[] | null | undefined;
let isReading = false;
const readers = new Set<() => void>();

/** Once a visit, and again for the next page after it failed. */
async function read(): Promise<void> {
  isReading = true;
  try {
    // The file keeps its name from one deploy to the next, so the browser
    // asks whether its copy is still the newest.
    const response = await fetch("/library.json", { cache: "no-cache" });
    tasks = response.ok ? parseLibrary(await response.json()) : null;
  } catch {
    // Not there, or not JSON: a path without a file answers with the app.
    tasks = null;
  }
  isReading = false;
  for (const tell of readers) {
    tell();
  }
}

function subscribe(onChange: () => void): () => void {
  readers.add(onChange);
  if (!tasks && !isReading) {
    void read();
  }
  return () => {
    readers.delete(onChange);
  };
}

/**
 * The tasks of the library: `undefined` while they load, and `null` when the
 * file cannot be read.
 */
export function useLibrary(): LibraryTask[] | null | undefined {
  return useSyncExternalStore(subscribe, () => tasks);
}

/** Hands the browser a file to keep. */
export function download(name: string, text: string): void {
  const url = URL.createObjectURL(
    new Blob([text], { type: "application/json" })
  );
  const link = document.createElement("a");
  link.href = url;
  link.download = name;
  link.click();
  URL.revokeObjectURL(url);
}
