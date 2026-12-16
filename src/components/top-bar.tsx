import type { ReactNode } from "react";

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
    <header className="sticky top-0 z-10 border-b border-border bg-surface">
      <div className="mx-auto flex h-12 max-w-5xl items-center justify-between gap-3 px-4">
        <h1 className="min-w-0 truncate font-semibold">{title}</h1>
        {children ? (
          <div className="flex shrink-0 items-center gap-2">{children}</div>
        ) : null}
      </div>
    </header>
  );
}
