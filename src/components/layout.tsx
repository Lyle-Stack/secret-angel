import { useId } from "react";
import type { ComponentProps, ReactNode } from "react";

import { AsciiBackground } from "./ascii/ascii-background";
import { AsciiSpinner } from "./ascii/ascii-spinner";
import { Frame } from "./frame";
import { SourceLink } from "./source-link";
import { Alert, AlertDescription, AlertTitle } from "./ui/alert";

/** One box in the middle: logins, and messages with nothing else to show. */
export function CenteredCard({
  children,
  description,
  footer,
  title,
}: {
  children?: ReactNode;
  description?: ReactNode;
  /** Below the box, at its end: for the few who are in the wrong place. */
  footer?: ReactNode;
  title: string;
}) {
  return (
    <main className="relative isolate flex min-h-dvh items-center justify-center p-4">
      <AsciiBackground
        className="absolute inset-0 -z-10 text-primary/35"
        fontSize={16}
        fps={12}
        speed={0.4}
        variant="topography"
      />
      <SourceLink className="absolute top-1.5 right-2 bg-background" />
      <div className="flex w-full max-w-md flex-col gap-2">
        <div className="relative flex flex-col gap-4 bg-card p-6">
          <Frame className="text-primary" />
          <h1 className="text-xl font-bold">{title}</h1>
          {description ? (
            <p className="whitespace-pre-line text-muted-foreground">
              {description}
            </p>
          ) : null}
          {children}
        </div>
        {footer ? <div className="flex justify-end">{footer}</div> : null}
      </div>
    </main>
  );
}

export function Loading() {
  return (
    <div className="flex min-h-40 items-center justify-center p-8">
      <AsciiSpinner className="text-4xl text-primary" label="載入中" />
    </div>
  );
}

export function Notice({
  children,
  status = "default",
  title,
}: {
  children?: ReactNode;
  status?: ComponentProps<typeof Alert>["variant"];
  title: string;
}) {
  return (
    <Alert variant={status}>
      <AlertTitle>{title}</AlertTitle>
      {children ? <AlertDescription>{children}</AlertDescription> : null}
    </Alert>
  );
}

/** Where a list would be. */
export function Nothing({
  children,
  title,
}: {
  children?: ReactNode;
  title: string;
}) {
  return (
    <div className="p-4 text-muted-foreground">
      <p className="font-medium text-foreground">{title}</p>
      {children ? <p className="text-sm">{children}</p> : null}
    </div>
  );
}

/** What belongs together, in a box with its heading in the top line. */
export function Section({
  actions,
  children,
  title,
}: {
  actions?: ReactNode;
  children?: ReactNode;
  title: ReactNode;
}) {
  const id = useId();
  return (
    <section
      aria-labelledby={id}
      className="relative flex flex-col gap-3 bg-card px-3 pt-7 pb-5 sm:px-5"
    >
      <Frame
        title={
          <h2
            className="max-w-[calc(100vw-6rem)] truncate font-bold text-primary"
            id={id}
          >
            {title}
          </h2>
        }
      />
      {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
      {children}
    </section>
  );
}
