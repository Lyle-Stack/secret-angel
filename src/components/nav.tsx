import { Tabs } from "@heroui/react";
import type { ReactNode } from "react";
import { useLocation } from "react-router";

/** The pages of one place as tabs, and below them the page that is open. */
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
  return (
    <Tabs className="gap-4" selectedKey={pathname}>
      <Tabs.ListContainer>
        <Tabs.List aria-label={label}>
          {pages.map(({ text, to }) => (
            <Tabs.Tab className="whitespace-nowrap" href={to} id={to} key={to}>
              {text}
              <Tabs.Indicator />
            </Tabs.Tab>
          ))}
        </Tabs.List>
      </Tabs.ListContainer>
      <Tabs.Panel className="flex flex-col gap-6 p-0" id={pathname}>
        {children}
      </Tabs.Panel>
    </Tabs>
  );
}
