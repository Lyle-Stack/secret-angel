import { cn } from "cn";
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

/** The tags of one task. Each stays whole, and they take a second line. */
export function TaskTags({ tags }: { tags: readonly string[] }) {
  return tags.length === 0 ? null : (
    <span className="flex flex-wrap gap-x-2 text-sm text-primary/85">
      {tags.map((tag) => (
        <span className="whitespace-nowrap" key={tag}>
          #{tag}
        </span>
      ))}
    </span>
  );
}

const NO_PICTURE = " ·:· \n:+*+:\n ·:· ";

/**
 * The picture of a task, filling the place given with `className`. A task
 * without one keeps the place, so that a list of them stays in line.
 */
export function TaskPicture({
  className,
  image,
  isSmall = false,
}: {
  className?: string;
  image: string | null;
  /** Too small for the sign that says there is none. */
  isSmall?: boolean;
}) {
  const [broken, setBroken] = useState<string | null>(null);
  const hasPicture = image !== null && image !== broken;
  return (
    <span
      className={cn(
        "relative block shrink-0 overflow-hidden bg-field",
        className
      )}
    >
      {hasPicture ? (
        // Its task is named beside it.
        <img
          alt=""
          className="absolute inset-0 size-full object-cover"
          loading="lazy"
          onError={() => setBroken(image)}
          src={image}
        />
      ) : null}
      {hasPicture || isSmall ? null : (
        <span
          aria-hidden
          className="absolute inset-0 grid place-items-center text-sm/none whitespace-pre text-border [word-spacing:0]"
        >
          {NO_PICTURE}
        </span>
      )}
    </span>
  );
}
