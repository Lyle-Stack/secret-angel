import { useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { Outlet, useOutletContext } from "react-router";

import { api } from "../../../convex/_generated/api";
import { Loading } from "../../components/layout";
import { LogoutButton } from "../../components/logout-button";
import { PageTabs } from "../../components/nav";
import { TopBar } from "../../components/top-bar";
import { Badge } from "../../components/ui/badge";

export interface Overview {
  data: FunctionReturnType<typeof api.admin.events.list>;
  token: string;
}

export function useOverview(): Overview {
  return useOutletContext<Overview>();
}

/** Around what belongs to no single event: the events, and who manages them. */
export function OverviewArea({ token }: { token: string }) {
  const data = useQuery(api.admin.events.list, { token });

  if (data === undefined) {
    return <Loading />;
  }
  const isSuper = data.admin.role === "super";
  const page = <Outlet context={{ data, token } satisfies Overview} />;
  return (
    <>
      <TopBar
        status={<Badge>{isSuper ? "最高管理員" : "活動管理員"}</Badge>}
        title="後台"
        trail={[]}
      >
        <LogoutButton />
      </TopBar>
      <main className="mx-auto flex max-w-5xl flex-col gap-6 p-4">
        {isSuper ? (
          <PageTabs
            label="後台頁面"
            pages={[
              { text: "活動", to: "/admin" },
              { text: "管理員", to: "/admin/accounts" },
            ]}
          >
            {page}
          </PageTabs>
        ) : (
          page
        )}
      </main>
    </>
  );
}
