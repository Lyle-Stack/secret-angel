import { expect, test } from "vitest";

import {
  dayAndHourOf,
  epochOf,
  formatDateTime,
  formatShortDateTime,
} from "./time";

test("a day and an hour are Taipei's, also across midnight in UTC", () => {
  const epoch = Date.UTC(2026, 11, 17, 18);
  expect(dayAndHourOf(epoch)).toEqual({ day: "2026-12-18", hour: 2 });
  expect(epochOf("2026-12-18", 2)).toBe(epoch);
  expect(formatDateTime(epoch)).toBe("2026/12/18（五）02:00");
  expect(formatShortDateTime(epoch)).toBe("12/18（五）02:00");
});

test("a day that is not one gives no time", () => {
  expect(epochOf("", 8)).toBeNull();
  expect(epochOf("2026-13-01", 8)).toBeNull();
});
