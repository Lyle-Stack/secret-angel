import { Description, Input, Label, TextArea, TextField } from "@heroui/react";

import { countCharacters } from "../../shared/text";

/** A text field that counts as the server counts, and says when it is full. */
export function TextInput({
  hint,
  isDisabled = false,
  label,
  max,
  onChange,
  placeholder,
  rows,
  value,
}: {
  hint?: string;
  isDisabled?: boolean;
  label: string;
  max: number;
  onChange: (value: string) => void;
  placeholder?: string;
  /** Several lines. */
  rows?: number;
  value: string;
}) {
  const length = countCharacters(value.trim());
  return (
    <TextField
      fullWidth
      isDisabled={isDisabled}
      isInvalid={length > max}
      onChange={onChange}
      value={value}
      variant="secondary"
    >
      <Label>{label}</Label>
      {rows === undefined ? (
        <Input placeholder={placeholder} />
      ) : (
        <TextArea placeholder={placeholder} rows={rows} />
      )}
      <Description className="flex justify-between gap-4">
        <span>{hint}</span>
        <span className={length > max ? "text-danger" : undefined}>
          {length} / {max}
        </span>
      </Description>
    </TextField>
  );
}
