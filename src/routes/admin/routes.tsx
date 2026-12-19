import { lazy } from "react";
import { Navigate, Route, Routes } from "react-router";

import { SessionBoundary } from "../../components/boundary";
import { Hud } from "../../components/hud";
import { storeAdmin, useAdminToken } from "../../lib/sessions";
import { AccountsPage } from "./accounts";
import { ContentPage } from "./content";
import { EventsPage } from "./events";
import { LibraryPage } from "./library";
import { AdminLogin } from "./login";
import { MissionsPage } from "./missions";
import { OverviewArea } from "./overview";
import { PairingPage } from "./pairing";
import { PlayersPage } from "./players";
import { RevealPage } from "./reveal";
import { RoundsPage } from "./rounds";
import { EventArea } from "./shell";

const NotFound = lazy(() => import("../not-found"));

export default function AdminRoutes() {
  const token = useAdminToken();
  return token === null ? (
    <AdminLogin />
  ) : (
    <SessionBoundary key={token} onSignedOut={() => storeAdmin(null)}>
      <Routes>
        <Route element={<OverviewArea token={token} />}>
          <Route element={<EventsPage />} index />
          <Route element={<AccountsPage />} path="accounts" />
          <Route element={<LibraryPage />} path="library" />
        </Route>
        <Route element={<EventArea token={token} />} path=":eventId">
          <Route element={<Navigate replace to="players" />} index />
          <Route element={<PlayersPage />} path="players" />
          <Route element={<PairingPage />} path="pairing" />
          <Route element={<MissionsPage />} path="missions" />
          <Route element={<RoundsPage />} path="rounds" />
          <Route element={<ContentPage />} path="content" />
          <Route
            element={
              <Hud color="red">
                <RevealPage />
              </Hud>
            }
            path="reveal"
          />
        </Route>
        <Route element={<NotFound />} path="*" />
      </Routes>
    </SessionBoundary>
  );
}
