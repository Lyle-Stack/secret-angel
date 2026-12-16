import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { Outlet, useOutletContext } from "react-router";

import { api } from "../../../convex/_generated/api";
import { Loading } from "../../components/layout";
import { LogoutButton } from "../../components/logout-button";
import { PageTabs } from "../../components/nav";
import { TopBar } from "../../components/top-bar";
import { storeAdmin } from "../../lib/sessions";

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
  const endSession = useMutation(api.auth.logout);

  if (data === undefined) {
    return <Loading />;
  }
  const isSuper = data.admin.role === "super";
  const page = <Outlet context={{ data, token } satisfies Overview} />;
  return (
    <>
      <TopBar
        title={`${data.admin.name}（${isSuper ? "最高管理員" : "活動管理員"}）`}
      >
        <LogoutButton
          onLogout={() => {
            void endSession({ token }).catch(() => null);
            storeAdmin(null);
          }}
        />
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
