import { ConvexProvider, ConvexReactClient } from "convex/react";
import { StrictMode } from "react";
import { createRoot } from "react-dom/client";

import { App } from "./app";

import "./styles.css";

const convex = new ConvexReactClient(import.meta.env.VITE_CONVEX_URL);
const root = document.querySelector("#root");

if (!root) {
  throw new Error("index.html has no #root");
}

// While a palette is being chosen: `?hud=green` or `?hud=red`.
function choosePalette() {
  const hud = new URLSearchParams(window.location.search).get("hud");
  if (hud) {
    document.documentElement.dataset.hud = hud;
  }
}

choosePalette();

createRoot(root).render(
  <StrictMode>
    <ConvexProvider client={convex}>
      <App />
    </ConvexProvider>
  </StrictMode>
);
