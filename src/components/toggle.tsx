import { Switch } from "./ui/switch";

/** A switch whose column already says what it is. `label` is read aloud. */
export function Toggle({
  isDisabled = false,
  isSelected,
  label,
  onChange,
}: {
  isDisabled?: boolean;
  isSelected: boolean;
  label: string;
  onChange: (isSelected: boolean) => void;
}) {
  return (
    <Switch
      aria-label={label}
      checked={isSelected}
      disabled={isDisabled}
      onCheckedChange={onChange}
    />
  );
}
