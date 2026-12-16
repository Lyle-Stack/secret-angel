import { Field, LABEL } from "./ui/field";
import { Select, SelectContent, SelectItem, SelectTrigger } from "./ui/select";

export interface Choice {
  id: string;
  text: string;
}

/** One of a list. `label` is read aloud, and shown unless `isBare`. */
export function Pick({
  choices,
  isBare = false,
  isDisabled = false,
  label,
  onChange,
  value,
}: {
  choices: readonly Choice[];
  isBare?: boolean;
  isDisabled?: boolean;
  label: string;
  onChange: (id: string) => void;
  value: string;
}) {
  return (
    <Field>
      {isBare ? null : <span className={LABEL}>{label}</span>}
      <Select
        disabled={isDisabled}
        // Else the trigger would show the id.
        items={choices.map(({ id, text }) => ({ label: text, value: id }))}
        onValueChange={(next) => {
          if (next !== null) {
            onChange(next);
          }
        }}
        value={value}
      >
        <SelectTrigger aria-label={label} />
        <SelectContent>
          {choices.map(({ id, text }) => (
            <SelectItem key={id} value={id}>
              {text}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </Field>
  );
}
