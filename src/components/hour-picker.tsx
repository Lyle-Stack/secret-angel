import {
  Calendar,
  DateField,
  DatePicker,
  Description,
  FieldError,
  Label,
  TimeField,
} from "@heroui/react";
import type { TimeValue } from "@heroui/react";
import { fromAbsolute, now } from "@internationalized/date";

import { hourOf, TIME_ZONE } from "../../shared/time";

/** A date typed into an empty field takes its time zone from here. */
const PLACEHOLDER = now(TIME_ZONE);

/** A whole hour of a day, in Taipei wherever the device is. */
export function HourPicker({
  hint,
  label,
  onChange,
  problem = null,
  value,
}: {
  hint?: string;
  label: string;
  /** `null` while the date is not complete. */
  onChange: (value: number | null) => void;
  /** Why this hour cannot be. */
  problem?: string | null;
  value: number | null;
}) {
  return (
    <DatePicker
      granularity="hour"
      hideTimeZone
      hourCycle={24}
      isInvalid={problem !== null}
      isRequired
      onChange={(next) => onChange(next && hourOf(next.toDate().getTime()))}
      placeholderValue={PLACEHOLDER}
      shouldForceLeadingZeros
      value={value === null ? null : fromAbsolute(value, TIME_ZONE)}
    >
      {({ state }) => (
        <>
          <Label>{label}</Label>
          <DateField.Group fullWidth>
            <DateField.Input>
              {(segment) => <DateField.Segment segment={segment} />}
            </DateField.Input>
            <DateField.Suffix>
              <DatePicker.Trigger>
                <DatePicker.TriggerIndicator />
              </DatePicker.Trigger>
            </DateField.Suffix>
          </DateField.Group>
          {hint ? <Description>{hint}</Description> : null}
          <FieldError>{problem}</FieldError>
          <DatePicker.Popover className="flex flex-col gap-3">
            <Calendar aria-label={label}>
              <Calendar.Header>
                <Calendar.Heading />
                <Calendar.NavButton slot="previous" />
                <Calendar.NavButton slot="next" />
              </Calendar.Header>
              <Calendar.Grid>
                <Calendar.GridHeader>
                  {(day) => <Calendar.HeaderCell>{day}</Calendar.HeaderCell>}
                </Calendar.GridHeader>
                <Calendar.GridBody>
                  {(date) => <Calendar.Cell date={date} />}
                </Calendar.GridBody>
              </Calendar.Grid>
            </Calendar>
            <TimeField
              granularity="hour"
              hideTimeZone
              hourCycle={24}
              onChange={(time) => state.setTimeValue(time as TimeValue)}
              shouldForceLeadingZeros
              value={state.timeValue}
            >
              <Label>幾點</Label>
              <TimeField.Group>
                <TimeField.Input>
                  {(segment) => <TimeField.Segment segment={segment} />}
                </TimeField.Input>
              </TimeField.Group>
            </TimeField>
          </DatePicker.Popover>
        </>
      )}
    </DatePicker>
  );
}
