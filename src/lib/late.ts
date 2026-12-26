import { useEffect, useState } from "react";

/**
 * A value that arrives `ms` later, and what it was one step before. The points
 * of a truth must not give it away while its card is still turning.
 *
 * `step` tells one step from the next. The value itself cannot: whatever
 * changes in a query, all that it answers are new objects.
 */
export function useLate<Value>(value: Value, step: string, ms: number) {
  const [shown, setShown] = useState({ before: value, now: value, step });
  useEffect(() => {
    const isStill = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = setTimeout(
      () =>
        setShown(({ before, now, step: last }) => ({
          before: last === step ? before : now,
          now: value,
          step,
        })),
      isStill ? 0 : ms
    );
    return () => clearTimeout(timer);
  }, [ms, step, value]);
  return shown;
}
