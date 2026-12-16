import { formatDuration, useClock } from "../lib/clock";

/** Counts down alone, so that nothing around it is drawn again every second. */
export function TimeLeft({ until }: { until: number }) {
  return (
    <span className="tabular-nums">
      {useClock((now) => formatDuration(until - now))}
    </span>
  );
}
