import { useState } from "react";

import { dayAndHourOf, epochOf } from "../../shared/time";
import { Pick } from "./pick";
import { Field, FieldDescription, FieldError, FieldLabel } from "./ui/field";
import { Input } from "./ui/input";

const HOURS = Array.from({ length: 24 }, (_, hour) => ({
  id: String(hour),
  text: `${String(hour).padStart(2, "0")}:00`,
}));

/** A whole hour of a day, in Taipei wherever the device is. */
export function HourPicker({
  hint,
  initial,
  label,
  onChange,
  problem = null,
}: {
  hint?: string;
  initial: number;
  label: string;
  /** `null` while the date is not complete. */
  onChange: (value: number | null) => void;
  /** Why this hour cannot be. */
  problem?: string | null;
}) {
  const [picked, setPicked] = useState(() => dayAndHourOf(initial));

  const { day, hour } = picked;

  function pick(next: { day: string; hour: number }) {
    setPicked(next);
    onChange(epochOf(next.day, next.hour));
  }

  return (
    <Field invalid={problem !== null}>
      <FieldLabel>{label}</FieldLabel>
      <div className="grid grid-cols-[minmax(0,1fr)_7rem] gap-2">
        {/* The device's own calendar, which everyone already knows. */}
        <Input
          onValueChange={(next) => pick({ day: next, hour })}
          type="date"
          value={day}
        />
        <Pick
          choices={HOURS}
          isBare
          label={`${label}：幾點`}
          onChange={(next) => pick({ day, hour: Number(next) })}
          value={String(hour)}
        />
      </div>
      {hint ? <FieldDescription>{hint}</FieldDescription> : null}
      <FieldError match={problem !== null}>{problem}</FieldError>
    </Field>
  );
}
