import { lazy } from "react";

import { Hud } from "../../components/hud";
import { HomePage } from "./home";
import { usePlayerPage } from "./shell";

const Show = lazy(() => import("../show/show"));

/** What matters most now: one's own page, then the reveal, then the results. */
export function PlayerIndex() {
  const { home, token } = usePlayerPage();
  return home.event.status === "active" ? (
    <HomePage />
  ) : (
    <Hud color="red">
      <Show eventId={home.event.id} meId={home.me.id} token={token} />
    </Hud>
  );
}
