import { Navbar } from "@heroui-pro/react";
import { Typography } from "@heroui/react";
import type { ReactNode } from "react";

/** The bar at the top of every signed-in page. */
export function TopBar({
  children,
  title,
}: {
  /** At the end: what can be done from anywhere. */
  children?: ReactNode;
  title: ReactNode;
}) {
  return (
    <Navbar
      className="border-b border-border bg-surface"
      maxWidth="xl"
      position="static"
      size="sm"
    >
      <Navbar.Header>
        <Navbar.Brand className="min-w-0 shrink">
          <Typography.Heading className="text-base" level={1} truncate>
            {title}
          </Typography.Heading>
        </Navbar.Brand>
        <Navbar.Spacer />
        <Navbar.Content className="shrink-0">{children}</Navbar.Content>
      </Navbar.Header>
    </Navbar>
  );
}
