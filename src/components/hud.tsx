import { Suspense } from "react";
import type { ReactNode } from "react";

import { Loading } from "./layout";

/**
 * Colour tells what a place is for: green plays, blue sets up, red reveals.
 * Green is what there is without this; inside blue, red wins. The colour goes
 * to the whole page (`styles.css`), so dialogs and toasts have it as well.
 */
export function Hud({
  children,
  color,
}: {
  children: ReactNode;
  color: "blue" | "red";
}) {
  return (
    <div className="contents" data-hud={color}>
      <Suspense fallback={<Loading />}>{children}</Suspense>
    </div>
  );
}
