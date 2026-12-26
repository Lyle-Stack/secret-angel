import { Fragment } from "react";
import type { ReactNode } from "react";
import { Link } from "react-router";

import { SourceLink } from "./source-link";

interface Page {
  text: string;
  to: string;
}

const FRONT: readonly Page[] = [{ text: "首頁", to: "/" }];

/**
 * The bar that stays at the top of every signed-in page. Always two lines at
 * its start: the pages before this one, then this one and its status. A name
 * that is too long is cut, so neither line ever becomes two.
 */
export function TopBar({
  children,
  status,
  title,
  trail,
}: {
  /** At the end: what can be done from anywhere. */
  children?: ReactNode;
  /** Behind the title, and never cut. */
  status?: ReactNode;
  title: string;
  /** The pages between the front page and this one. */
  trail: readonly Page[];
}) {
  return (
    <header className="sticky top-0 z-10 border-b border-border bg-card">
      {/* On a phone the buttons share the first line only, so that the title
          has all of the second. */}
      <div className="mx-auto grid max-w-5xl grid-cols-[minmax(0,1fr)_auto] items-center gap-x-3 px-4 py-1">
        <nav
          aria-label="上一頁"
          className="flex items-center text-sm whitespace-nowrap"
        >
          {[...FRONT, ...trail].map(({ text, to }, index) => (
            <Fragment key={to}>
              {index > 0 ? (
                <span aria-hidden className="px-1.5 text-muted-foreground">
                  /
                </span>
              ) : null}
              <Link
                className="py-2 text-primary outline-none hover:underline focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring"
                to={to}
              >
                {text}
              </Link>
            </Fragment>
          ))}
        </nav>
        <div className="flex shrink-0 items-center sm:row-span-2 sm:gap-2">
          {children}
          <SourceLink className="-me-2" />
        </div>
        <h1 className="flex min-w-0 items-center gap-2 pb-1 leading-tight font-semibold whitespace-nowrap max-sm:col-span-2">
          <span className="truncate" title={title}>
            {title}
          </span>
          {status}
        </h1>
      </div>
    </header>
  );
}
