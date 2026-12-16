import type { ReactNode } from "react";

import { SourceLink } from "./source-link";

/** The bar that stays at the top of every signed-in page. */
export function TopBar({
  children,
  title,
}: {
  /** At the end: what can be done from anywhere. */
  children?: ReactNode;
  title: ReactNode;
}) {
  return (
    <header className="sticky top-0 z-10 border-b border-border bg-card">
      <div className="mx-auto flex min-h-12 max-w-5xl items-center justify-between gap-3 px-4 py-1">
        <h1 className="min-w-0 leading-tight font-semibold wrap-anywhere max-sm:text-sm">
          {title}
        </h1>
        <div className="flex shrink-0 items-center sm:gap-2">
          {children}
          <SourceLink className="-me-2" />
        </div>
      </div>
    </header>
  );
}
