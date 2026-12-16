import { I18nProvider, RouterProvider, Toast } from "@heroui/react";
import { lazy, Suspense } from "react";
import type { ReactNode } from "react";
import {
  BrowserRouter,
  Navigate,
  Route,
  Routes,
  useHref,
  useNavigate,
} from "react-router";

import { CenteredCard, Loading } from "./components/layout";
import { NewVersion } from "./components/new-version";
import { PlayerIndex } from "./routes/player/front";
import { GuessPage } from "./routes/player/guess";
import { HomePage } from "./routes/player/home";
import { LinkLogin } from "./routes/player/login";
import { SettingsPage } from "./routes/player/settings";
import { PlayerArea } from "./routes/player/shell";

/** Only the organizer opens it, so phones do not download it. */
const AdminRoutes = lazy(() => import("./routes/admin/routes"));
const Projector = lazy(() => import("./routes/show/projector"));

export function App() {
  return (
    <I18nProvider locale="zh-TW">
      {/* At the bottom, away from the page's own navigation. */}
      <Toast.Provider maxVisibleToasts={1} placement="bottom" />
      <BrowserRouter>
        <HeroRouter>
          <NewVersion />
          <Suspense fallback={<Loading />}>
            <Routes>
              <Route element={<FrontDoor />} index />
              <Route element={<LinkLogin />} path="j/:code" />
              <Route element={<PlayerArea />} path="e/:code">
                <Route element={<PlayerIndex />} index />
                <Route element={<HomePage />} path="home" />
                <Route element={<GuessPage />} path="guess" />
                <Route element={<SettingsPage />} path="me" />
              </Route>
              <Route element={<AdminRoutes />} path="admin/*" />
              <Route element={<Projector />} path="stage/:eventId" />
              <Route element={<Navigate replace to="/" />} path="*" />
            </Routes>
          </Suspense>
        </HeroRouter>
      </BrowserRouter>
    </I18nProvider>
  );
}

/** Lets every `href` of a HeroUI component change the page without a reload. */
function HeroRouter({ children }: { children: ReactNode }) {
  const navigate = useNavigate();
  return (
    <RouterProvider
      navigate={(path) => {
        void navigate(path);
      }}
      // React Aria calls it as the hook it is.
      // oxlint-disable-next-line react/rules-of-hooks, react/hooks
      useHref={useHref}
    >
      {children}
    </RouterProvider>
  );
}

/** Everyone arrives by a link, so there is nothing to do here. */
function FrontDoor() {
  return (
    <CenteredCard description="請使用主辦人給你的連結" title="神秘小天使" />
  );
}
