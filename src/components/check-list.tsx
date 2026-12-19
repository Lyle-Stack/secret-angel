import type { ReactNode } from "react";

import { Checkbox } from "./ui/checkbox";
import { HINT, LABEL } from "./ui/field";

/** Any number of a list. */
export function CheckList<Id extends string>({
  choices,
  hint,
  label,
  onChange,
  value,
}: {
  choices: readonly {
    /** Between the box and the text: a small picture. */
    before?: ReactNode;
    id: Id;
    /** Cannot be chosen, and `note` says why. */
    isDisabled?: boolean;
    note?: string;
    text: string;
  }[];
  hint: string;
  label: string;
  onChange: (value: Id[]) => void;
  value: readonly Id[];
}) {
  return (
    <fieldset className="flex min-w-0 flex-col gap-1">
      <legend className={LABEL}>{label}</legend>
      <p className={HINT}>{hint}</p>
      {choices.map(({ before, id, isDisabled = false, note, text }) => (
        <label
          className={`flex min-h-9 items-center gap-3 py-0.5 ${
            isDisabled ? "text-muted-foreground" : "cursor-pointer"
          }`}
          key={id}
        >
          <Checkbox
            checked={value.includes(id)}
            disabled={isDisabled}
            onCheckedChange={(isChecked) =>
              onChange(
                isChecked ? [...value, id] : value.filter((each) => each !== id)
              )
            }
          />
          {before}
          <span className="min-w-0 wrap-anywhere">
            {text}
            {note ? (
              <span className="text-sm text-muted-foreground"> {note}</span>
            ) : null}
          </span>
        </label>
      ))}
    </fieldset>
  );
}
