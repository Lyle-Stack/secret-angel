import { useMutation, useQuery } from "convex/react";
import type { FunctionReturnType } from "convex/server";
import { useEffect, useRef } from "react";
import { Outlet, useNavigate, useOutletContext, useParams } from "react-router";

import { api } from "../../../convex/_generated/api";
import { SessionBoundary } from "../../components/boundary";
import { CenteredCard, Loading } from "../../components/layout";
import { LogoutButton } from "../../components/logout-button";
import { Nav } from "../../components/nav";
import { storePlayer, usePlayerSession } from "../../lib/sessions";
import { PlayerLogin } from "./login";

type Home = FunctionReturnType<typeof api.player.home>;

export interface PlayerPage {
  game: NonNullable<Home["game"]>;
  home: Home;
  logout: () => void;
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
  const endSession = useMutation(api.auth.logout);
  useFollowing(code, home?.event.status);

  function logout() {
    // Forgotten here even when the server cannot be reached.
    void endSession({ token }).catch(() => null);
    storePlayer(code, null);
  }

  if (home === undefined) {
    return <Loading />;
  }
  const { event, game, me } = home;
  if (game === null) {
    return (
      <CenteredCard
        description={event.description}
        title={`${me.displayName}，歡迎來到「${event.name}」`}
      >
        <p>活動尚未開始，請等主辦人通知。</p>
        <LogoutButton onLogout={logout} />
      </CenteredCard>
    );
  }

  const page: PlayerPage = { game, home, logout, token };
  const isRunning = event.status === "active";
  const base = `/e/${code}`;
  return (
    <div
      className={`mx-auto flex min-h-dvh flex-col gap-4 p-4 ${
        isRunning ? "max-w-xl" : "max-w-5xl"
      }`}
    >
      <header className="flex flex-col gap-2">
        <h1 className="text-xl font-semibold">{event.name}</h1>
        <Nav
          label="主選單"
          links={[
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
        />
      </header>
      <main className="flex flex-col gap-4">
        <Outlet context={page} />
      </main>
    </div>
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
