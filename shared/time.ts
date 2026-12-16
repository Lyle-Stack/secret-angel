/** Every time in the product is read in Taipei: UTC+8, no daylight saving. */
export const TIME_ZONE = "Asia/Taipei";

export const HOUR_MS = 3_600_000;

const TAIPEI_OFFSET_MS = 8 * HOUR_MS;

/** Taipei is a whole number of hours from UTC, so its whole hours are UTC's. */
export function isWholeHour(epoch: number): boolean {
  return Number.isInteger(epoch) && epoch % HOUR_MS === 0;
}

/** The whole hour that `epoch` falls in. */
export function hourOf(epoch: number): number {
  return Math.floor(epoch / HOUR_MS) * HOUR_MS;
}

/** Taipei's day, as `2026-12-18`, and its hour, 0 to 23. */
export function dayAndHourOf(epoch: number): { day: string; hour: number } {
  const there = new Date(epoch + TAIPEI_OFFSET_MS);
  return {
    day: there.toISOString().slice(0, 10),
    hour: there.getUTCHours(),
  };
}

/** The other way. `null` for a day that is not one, such as an empty field. */
export function epochOf(day: string, hour: number): number | null {
  const midnight = /^\d{4}-\d{2}-\d{2}$/u.test(day)
    ? Date.parse(day)
    : Number.NaN;
  return Number.isNaN(midnight)
    ? null
    : midnight - TAIPEI_OFFSET_MS + hour * HOUR_MS;
}

let formatter: Intl.DateTimeFormat | undefined;

/** `12/18（五）20:00`, where the year goes without saying. */
export function formatShortDateTime(epoch: number): string {
  return formatDateTime(epoch).slice("2026/".length);
}

/** `2026/12/18（五）20:00` */
export function formatDateTime(epoch: number): string {
  formatter ??= new Intl.DateTimeFormat("zh-TW", {
    day: "2-digit",
    hour: "2-digit",
    hourCycle: "h23",
    minute: "2-digit",
    month: "2-digit",
    timeZone: TIME_ZONE,
    weekday: "narrow",
    year: "numeric",
  });
  const part = new Map(
    formatter.formatToParts(epoch).map((p) => [p.type, p.value] as const)
  );
  return `${part.get("year")}/${part.get("month")}/${part.get("day")}（${part.get("weekday")}）${part.get("hour")}:${part.get("minute")}`;
}
