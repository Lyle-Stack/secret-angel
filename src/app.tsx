import { lazy, Suspense } from "react";
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useLocation,
} from "react-router";

import { pageOfShortLink } from "../shared/links";
import { Hud } from "./components/hud";
import { Loading } from "./components/layout";
import { NewVersion } from "./components/new-version";
import { Toaster } from "./components/ui/sonner";
import { PlayerIndex } from "./routes/player/front";
import { GuessPage } from "./routes/player/guess";
import { HomePage } from "./routes/player/home";
import { LinkLogin } from "./routes/player/login";
import { SettingsPage } from "./routes/player/settings";
import { PlayerArea } from "./routes/player/shell";

/** Only the organizer opens it, so phones do not download it. */
const AdminRoutes = lazy(() => import("./routes/admin/routes"));
/** For whoever comes without a link: players never download them. */
const Board = lazy(() => import("./routes/board/board"));
const CardSet = lazy(() => import("./routes/board/card-set"));
const NotFound = lazy(() => import("./routes/not-found"));
const Projector = lazy(() => import("./routes/show/projector"));

export function App() {
  return (
    <>
      <Toaster />
      <BrowserRouter>
        <NewVersion />
        <Routes>
          <Route element={<FrontDoor />} index />
          <Route element={<LinkLogin />} path="j/:code" />
          <Route element={<PlayerArea />} path="e/:code">
            <Route element={<PlayerIndex />} index />
            <Route element={<HomePage />} path="home" />
            <Route element={<GuessPage />} path="guess" />
            <Route
              element={
                <Hud color="blue">
                  <SettingsPage />
                </Hud>
              }
              path="me"
            />
          </Route>
          <Route
            element={
              <Hud color="blue">
                <AdminRoutes />
              </Hud>
            }
            path="admin/*"
          />
          <Route
            element={
              <Hud color="red">
                <Projector />
              </Hud>
            }
            path="stage/:eventId"
          />
          <Route
            element={
              <Suspense fallback={<Loading />}>
                <CardSet />
              </Suspense>
            }
            path="cards/:setId"
          />
          <Route
            element={
              <Suspense fallback={<Loading />}>
                <NotFound />
              </Suspense>
            }
            path="*"
          />
        </Routes>
      </BrowserRouter>
    </>
  );
}

/**
 * Players arrive by a link. A short one ends here and names the page; without
 * one, this is the front page.
 */
function FrontDoor() {
  const page = pageOfShortLink(useLocation().search);
  return page ? (
    <Navigate replace to={page} />
  ) : (
    <Suspense fallback={<Loading />}>
      <Board />
    </Suspense>
  );
}
