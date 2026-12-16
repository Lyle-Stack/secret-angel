import { countCharacters } from "../../shared/text";
import { Field, FieldDescription, FieldError, FieldLabel } from "./ui/field";
import { Input, Textarea } from "./ui/input";

/** A text field that counts as the server counts, inside a `Form`. */
export function TextInput({
  check,
  hint,
  isDisabled = false,
  isRequired = false,
  label,
  max,
  name,
  onChange,
  placeholder,
  rows,
  value,
}: {
  /** What else is wrong with the text, or `null`. */
  check?: (value: string) => string | null;
  hint?: string;
  isDisabled?: boolean;
  isRequired?: boolean;
  label: string;
  max: number;
  /** What a refusal by the server is shown under. */
  name: string;
  onChange: (value: string) => void;
  placeholder?: string;
  /** Several lines. */
  rows?: number;
  value: string;
}) {
  const length = countCharacters(value.trim());
  const input = { onValueChange: onChange, placeholder, value };
  return (
    <Field
      disabled={isDisabled}
      name={name}
      validate={(text) => {
        const typed = String(text ?? "");
        const count = countCharacters(typed.trim());
        if (count > max) {
          return `最多 ${max} 個字`;
        }
        return isRequired && count === 0
          ? "請填寫這一欄"
          : (check?.(typed) ?? null);
      }}
    >
      <FieldLabel>{label}</FieldLabel>
      {rows === undefined ? (
        <Input {...input} />
      ) : (
        <Textarea {...input} rows={rows} />
      )}
      {/* One line for both. A message that came and went would move the
          button below away from under the finger. */}
      <div className="flex items-start justify-between gap-4">
        <div>
          <FieldDescription>{hint}</FieldDescription>
          <FieldError />
        </div>
        <span
          className={`shrink-0 text-sm tabular-nums ${
            length > max ? "text-destructive" : "text-muted-foreground"
          }`}
        >
          {length} / {max}
        </span>
      </div>
    </Field>
  );
}
