import { Navigate, Route, Routes } from "react-router";

import { SessionBoundary } from "../../components/boundary";
import { storeAdmin, useAdminToken } from "../../lib/sessions";
import { EventsPage } from "./events";
import { AdminLogin } from "./login";
import { MissionsPage } from "./missions";
import { PairingPage } from "./pairing";
import { PlayersPage } from "./players";
import { RevealPage } from "./reveal";
import { RoundsPage } from "./rounds";
import { EventArea } from "./shell";

export default function AdminRoutes() {
  const token = useAdminToken();
  return token === null ? (
    <AdminLogin />
  ) : (
    <SessionBoundary key={token} onSignedOut={() => storeAdmin(null)}>
      <Routes>
        <Route element={<EventsPage token={token} />} index />
        <Route element={<EventArea token={token} />} path=":eventId">
          <Route element={<Navigate replace to="players" />} index />
          <Route element={<PlayersPage />} path="players" />
          <Route element={<PairingPage />} path="pairing" />
          <Route element={<MissionsPage />} path="missions" />
          <Route element={<RoundsPage />} path="rounds" />
          <Route element={<RevealPage />} path="reveal" />
        </Route>
      </Routes>
    </SessionBoundary>
  );
}
