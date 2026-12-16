import {
  Description,
  FieldError,
  Input,
  Label,
  TextArea,
  TextField,
} from "@heroui/react";

import { countCharacters } from "../../shared/text";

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
  return (
    <TextField
      fullWidth
      isDisabled={isDisabled}
      isRequired={isRequired}
      name={name}
      onChange={onChange}
      validate={(text) => {
        const count = countCharacters(text.trim());
        if (count > max) {
          return `最多 ${max} 個字`;
        }
        return isRequired && count === 0
          ? "請填寫這一欄"
          : (check?.(text) ?? null);
      }}
      value={value}
    >
      {({ isInvalid }) => (
        <>
          <Label>{label}</Label>
          {rows === undefined ? (
            <Input placeholder={placeholder} />
          ) : (
            <TextArea placeholder={placeholder} rows={rows} />
          )}
          {/* One line for both. A message that came and went would move the
              button below away from under the finger. */}
          <div className="flex items-start justify-between gap-4">
            {isInvalid ? <FieldMessage /> : <Description>{hint}</Description>}
            <span
              className={`shrink-0 text-xs tabular-nums ${
                length > max ? "text-danger" : "text-muted"
              }`}
            >
              {length} / {max}
            </span>
          </div>
        </>
      )}
    </TextField>
  );
}

/** Why a field is refused. An empty one in our words, not the browser's. */
export function FieldMessage({ missing = "請填寫這一欄" }) {
  return (
    <FieldError>
      {({ validationDetails, validationErrors }) =>
        validationDetails.valueMissing ? missing : validationErrors.join("，")
      }
    </FieldError>
  );
}
