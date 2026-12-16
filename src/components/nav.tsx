import { cn } from "cn";
import { useEffect, useRef } from "react";
import type { ReactNode } from "react";
import { Link, useLocation } from "react-router";

/** The pages of one place, and below them the page that is open. */
export function PageTabs({
  children,
  label,
  pages,
}: {
  children: ReactNode;
  label: string;
  pages: readonly { text: string; to: string }[];
}) {
  const { pathname } = useLocation();
  const nav = useRef<HTMLElement>(null);

  // On a phone the organizer's pages are wider than the screen.
  useEffect(() => {
    nav.current
      ?.querySelector(`[href="${pathname}"]`)
      ?.scrollIntoView({ block: "nearest", inline: "center" });
  }, [pathname]);

  return (
    <div className="flex min-w-0 flex-col gap-6">
      <nav
        ref={nav}
        aria-label={label}
        className="overflow-x-auto border-b border-input"
      >
        <ul className="flex">
          {pages.map(({ text, to }) => {
            const isOpen = to === pathname;
            return (
              <li className="flex-1" key={to}>
                <Link
                  aria-current={isOpen ? "page" : undefined}
                  className={cn(
                    "flex h-10 items-center justify-center px-4 font-medium whitespace-nowrap outline-none focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-ring",
                    isOpen
                      ? "bg-primary text-primary-foreground"
                      : "text-muted-foreground hover:bg-accent hover:text-foreground"
                  )}
                  to={to}
                >
                  {text}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>
      {children}
    </div>
  );
}
