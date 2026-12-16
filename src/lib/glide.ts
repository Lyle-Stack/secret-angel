import { useLayoutEffect, useRef } from "react";

/**
 * Makes the items of a list glide to their new place when their order changes.
 * An item came from where the item now in its old position stands, so nothing
 * has to be measured in advance, and a resized window cannot confuse it.
 */
export function useGlide<List extends HTMLElement>(ids: readonly string[]) {
  const list = useRef<List>(null);
  const before = useRef(ids);

  useLayoutEffect(() => {
    const was = before.current;
    before.current = ids;
    if (matchMedia("(prefers-reduced-motion: reduce)").matches) {
      return;
    }
    const items = [...(list.current?.children ?? [])].filter(
      (item) => item instanceof HTMLElement
    );
    for (const [index, id] of ids.entries()) {
      const item = items[index];
      const old = items[was.indexOf(id)];
      if (item && old && item !== old) {
        const x = old.offsetLeft - item.offsetLeft;
        const y = old.offsetTop - item.offsetTop;
        item.animate(
          { transform: [`translate(${x}px, ${y}px)`, "none"] },
          { duration: 600, easing: "cubic-bezier(0.32, 0.72, 0, 1)" }
        );
      }
    }
  }, [ids]);

  return list;
}
