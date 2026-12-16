import { Alert, Card, Spinner } from "@heroui/react";
import type { ReactNode } from "react";

/** One card in the middle: logins, and messages with nothing else to show. */
export function CenteredCard({
  children,
  description,
  title,
}: {
  children?: ReactNode;
  description?: ReactNode;
  title: string;
}) {
  return (
    <main className="mx-auto flex min-h-dvh max-w-md items-center p-4">
      <Card className="w-full">
        <Card.Header>
          <Card.Title>{title}</Card.Title>
          {description ? (
            <Card.Description className="whitespace-pre-line">
              {description}
            </Card.Description>
          ) : null}
        </Card.Header>
        {children ? (
          <Card.Content className="flex flex-col gap-4">
            {children}
          </Card.Content>
        ) : null}
      </Card>
    </main>
  );
}

export function Loading() {
  return (
    <div className="flex min-h-40 items-center justify-center p-8">
      <Spinner aria-label="載入中" />
    </div>
  );
}

export function Notice({
  children,
  status = "default",
  title,
}: {
  children?: ReactNode;
  status?: "accent" | "danger" | "default" | "success" | "warning";
  title: string;
}) {
  return (
    <Alert status={status}>
      <Alert.Indicator />
      <Alert.Content>
        <Alert.Title>{title}</Alert.Title>
        {children ? <Alert.Description>{children}</Alert.Description> : null}
      </Alert.Content>
    </Alert>
  );
}

export function Section({
  actions,
  children,
  title,
}: {
  actions?: ReactNode;
  children: ReactNode;
  title: ReactNode;
}) {
  return (
    <Card>
      <Card.Header className="flex flex-row flex-wrap items-center justify-between gap-2">
        <Card.Title>{title}</Card.Title>
        {actions ? <div className="flex flex-wrap gap-2">{actions}</div> : null}
      </Card.Header>
      <Card.Content className="flex flex-col gap-4">{children}</Card.Content>
    </Card>
  );
}
