import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useEffect, useRef } from "react";
import {
  Link,
  Outlet,
  useNavigate,
  useOutletContext,
  useParams,
} from "react-router";

import { api } from "../../../convex/_generated/api";
import { SessionBoundary } from "../../components/boundary";
import { CenteredCard, Loading } from "../../components/layout";
import { LogoutButton } from "../../components/logout-button";
import { PageTabs } from "../../components/nav";
import { TopBar } from "../../components/top-bar";
import { Button, buttonVariants } from "../../components/ui/button";
import {
  storeAdmin,
  storePlayer,
  useAdminToken,
  usePlayerSession,
} from "../../lib/sessions";
import { useRun } from "../../lib/use-run";
import type { FromGame } from "../admin/events";
import { PlayerLogin, ToFront } from "./login";

type Home = FunctionReturnType<typeof api.player.home>;

export interface PlayerPage {
  game: NonNullable<Home["game"]>;
  home: Home;
  token: string;
}

export function usePlayerPage(): PlayerPage {
  return useOutletContext<PlayerPage>();
}

/** `/e/<code>` and below: the login, or the pages of who is signed in. */
export function PlayerArea() {
  const { code = "" } = useParams();
  const session = usePlayerSession(code);
  return session === null ? (
    <PlayerLogin code={code} key={code} kind="event" />
  ) : (
    <SessionBoundary
      key={session.token}
      onSignedOut={() => storePlayer(code, null)}
    >
      <PlayerPages code={code} token={session.token} />
    </SessionBoundary>
  );
}

function PlayerPages({ code, token }: { code: string; token: string }) {
  const home = useQuery(api.player.home, { token });
  useFollowing(code, home?.event.status);

  if (home === undefined) {
    return <Loading />;
  }
  const { event, game, me } = home;
  if (game === null) {
    return (
      <CenteredCard
        description={event.description}
        footer={<ToFront>回首頁</ToFront>}
        title={`${me.displayName}，歡迎來到「${event.name}」`}
      >
        <p>活動尚未開始，請等主辦人通知。</p>
        <div className="flex items-center gap-2">
          <ToAdmin home={home} token={token} />
          <LogoutButton />
        </div>
      </CenteredCard>
    );
  }

  const page: PlayerPage = { game, home, token };
  const isRunning = event.status === "active";
  const base = `/e/${code}`;
  return (
    <>
      <TopBar title={event.name} trail={[]}>
        <ToAdmin home={home} token={token} />
      </TopBar>
      <main className={`mx-auto p-4 ${isRunning ? "max-w-xl" : "max-w-5xl"}`}>
        <PageTabs
          label="主選單"
          pages={[
            ...(isRunning
              ? [
                  { text: "主頁", to: base },
                  { text: "猜測", to: `${base}/guess` },
                ]
              : [
                  {
                    text: event.status === "reveal" ? "揭曉" : "結算",
                    to: base,
                  },
                  { text: "主頁", to: `${base}/home` },
                  { text: "我的猜測", to: `${base}/guess` },
                ]),
            { text: "設定", to: `${base}/me` },
          ]}
        >
          <Outlet context={page} />
        </PageTabs>
      </main>
    </>
  );
}

/**
 * To the other side of this same event: for its organizer, and for who is
 * signed in to the backend here as well, like the super admin who plays too.
 * Whether that account manages this event is not asked here, as its token may
 * be an old one: the backend's list knows, and goes on to the event.
 */
function ToAdmin({ home, token }: { home: Home; token: string }) {
  const isAdmin = useAdminToken() !== null;
  if (home.me.isOrganizer) {
    return <ManageButton eventId={home.event.id} token={token} />;
  }
  return isAdmin ? (
    <Link
      className={buttonVariants({ size: "sm", variant: "ghost" })}
      state={{ eventId: home.event.id } satisfies FromGame}
      to="/admin"
    >
      後台
    </Link>
  ) : null;
}

/** To the admin pages, without another login. */
function ManageButton({
  eventId,
  token,
}: {
  eventId: Home["event"]["id"];
  token: string;
}) {
  const adminToken = useAdminToken();
  const openAdmin = useMutation(api.player.openAdmin);
  const navigate = useNavigate();
  const { isBusy, run } = useRun();
  return (
    <Button
      isPending={isBusy}
      onClick={() =>
        run(async () => {
          const opened = await openAdmin({ adminToken, token });
          if (opened !== null) {
            storeAdmin(opened);
          }
          void navigate(`/admin/${eventId}/players`);
        })
      }
      size="sm"
      variant="ghost"
    >
      後台
    </Button>
  );
}

/** Takes everyone along, wherever they are, when the reveal begins or ends. */
function useFollowing(
  code: string,
  status: Home["event"]["status"] | undefined
) {
  const navigate = useNavigate();
  const before = useRef(status);
  useEffect(() => {
    if (before.current !== undefined && before.current !== status) {
      void navigate(`/e/${code}`, { replace: true });
    }
    before.current = status;
  }, [code, navigate, status]);
}
