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
  choices: readonly { id: Id; text: string }[];
  hint: string;
  label: string;
  onChange: (value: Id[]) => void;
  value: readonly Id[];
}) {
  return (
    <fieldset className="flex min-w-0 flex-col gap-1">
      <legend className={LABEL}>{label}</legend>
      <p className={HINT}>{hint}</p>
      {choices.map(({ id, text }) => (
        <label
          className="flex min-h-9 cursor-pointer items-center gap-3"
          key={id}
        >
          <Checkbox
            checked={value.includes(id)}
            onCheckedChange={(isChecked) =>
              onChange(
                isChecked ? [...value, id] : value.filter((each) => each !== id)
              )
            }
          />
          <span className="min-w-0 wrap-anywhere">{text}</span>
        </label>
      ))}
    </fieldset>
  );
}
