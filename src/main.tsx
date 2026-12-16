import { ConvexProvider, ConvexReactClient } from "convex/react";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { App } from "./app";
import { SessionBoundary } from "./components/boundary";

import "./styles.css";

const convex = new ConvexReactClient(import.meta.env.VITE_CONVEX_URL);
const root = document.querySelector("#root");

if (!root) {
  throw new Error("index.html has no #root");
}

/** Younger than this a page has just been loaded, and again would not help. */
const FRESH_MS = 10_000;

/** A page opened before a deployment asks for parts of the site that are gone. */
function reloadWhenOutdated() {
  window.addEventListener("vite:preloadError", () => {
    if (performance.now() > FRESH_MS) {
      window.location.reload();
    }
  });
}

reloadWhenOutdated();

createRoot(root).render(
  <StrictMode>
    <ConvexProvider client={convex}>
      <SessionBoundary>
        <App />
      </SessionBoundary>
    </ConvexProvider>
  </StrictMode>
);
