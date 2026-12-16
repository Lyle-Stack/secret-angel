import { Switch } from "@heroui/react";

export function Toggle({
  isBare = false,
  isDisabled = false,
  isSelected,
  label,
  onChange,
}: {
  /** Where a column's heading already says it. `label` is read aloud. */
  isBare?: boolean;
  isDisabled?: boolean;
  isSelected: boolean;
  label: string;
  onChange: (isSelected: boolean) => void;
}) {
  return (
    <Switch
      aria-label={isBare ? label : undefined}
      isDisabled={isDisabled}
      isSelected={isSelected}
      onChange={onChange}
      size="sm"
    >
      <Switch.Content>
        <Switch.Control>
          <Switch.Thumb />
        </Switch.Control>
        {isBare ? null : label}
      </Switch.Content>
    </Switch>
  );
}
