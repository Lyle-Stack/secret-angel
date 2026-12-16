import { Label, ListBox, Select } from "@heroui/react";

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
    <Select
      aria-label={isBare ? label : undefined}
      fullWidth
      isDisabled={isDisabled}
      onChange={(next) => onChange(String(next))}
      value={value}
      variant="secondary"
    >
      {isBare ? null : <Label>{label}</Label>}
      <Select.Trigger>
        <Select.Value />
        <Select.Indicator />
      </Select.Trigger>
      <Select.Popover>
        <ListBox>
          {choices.map(({ id, text }) => (
            <ListBox.Item id={id} key={id} textValue={text}>
              {text}
              <ListBox.ItemIndicator />
            </ListBox.Item>
          ))}
        </ListBox>
      </Select.Popover>
    </Select>
  );
}
