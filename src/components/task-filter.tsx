import { useState } from "react";

import { filterTasks, tagsOf } from "../../shared/library";
import type { LibraryTask } from "../../shared/library";
import { Button } from "./ui/button";
import { Field, FieldLabel } from "./ui/field";
import { Input } from "./ui/input";

/**
 * Narrows the library down, by words and by one tag. `controls` goes above
 * the list of `shown`.
 */
export function useTaskFilter(tasks: readonly LibraryTask[]) {
  const [search, setSearch] = useState("");
  const [chosen, setChosen] = useState<string | null>(null);
  const tags = tagsOf(tasks);
  // A tag that left the file with a new deploy narrows nothing.
  const tag = tags.some((each) => each.tag === chosen) ? chosen : null;
  return {
    controls: (
      <div className="flex flex-col gap-2">
        <Field>
          <FieldLabel>搜尋標題或標籤</FieldLabel>
          <Input
            // Inside a form, Enter would send the form.
            onKeyDown={(event) => {
              if (event.key === "Enter") {
                event.preventDefault();
              }
            }}
            onValueChange={setSearch}
            type="search"
            value={search}
          />
        </Field>
        {tags.length === 0 ? null : (
          <fieldset className="flex min-w-0 flex-wrap gap-1">
            <legend className="sr-only">標籤</legend>
            {tags.map(({ count, tag: each }) => (
              <Button
                aria-pressed={each === tag}
                key={each}
                onClick={() => setChosen(each === tag ? null : each)}
                size="sm"
                variant={each === tag ? "default" : "ghost"}
              >
                {each} {count}
              </Button>
            ))}
          </fieldset>
        )}
      </div>
    ),
    isNarrowed: search.trim() !== "" || tag !== null,
    shown: filterTasks(tasks, { search, tag }),
  };
}

/** The tags of one task. */
export function TaskTags({ tags }: { tags: readonly string[] }) {
  return tags.length === 0 ? null : (
    <span className="text-sm whitespace-nowrap text-muted-foreground">
      {tags.map((tag) => `#${tag}`).join(" ")}
    </span>
  );
}
