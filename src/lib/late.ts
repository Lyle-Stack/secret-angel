import { useEffect, useState } from "react";

/**
 * A value that arrives `ms` later, and what it was before. The points of a
 * truth must not give it away while its card is still turning.
 */
export function useLate<Value>(value: Value, ms: number) {
  const [shown, setShown] = useState({ before: value, now: value });
  useEffect(() => {
    const isStill = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const timer = setTimeout(
      () =>
        setShown(({ now }) =>
          now === value ? { before: now, now } : { before: now, now: value }
        ),
      isStill ? 0 : ms
    );
    return () => clearTimeout(timer);
  }, [ms, value]);
  return shown;
}
