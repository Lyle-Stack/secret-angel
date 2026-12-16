import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

/**
 * Where the site will be, without a slash at the end: a link preview needs the
 * whole address of its picture. `SITE_URL` is for a domain of your own.
 */
function siteUrl(mode: string): string {
  const env = loadEnv(mode, process.cwd(), "");
  const url =
    env.SITE_URL ||
    (env.VITE_CONVEX_URL ?? "").replace(/\.convex\.cloud\/?$/u, ".convex.site");
  return url.replace(/\/$/u, "");
}

export default defineConfig(({ mode }) => ({
  build: {
    rolldownOptions: {
      // Convex static hosting caches a file for good only when its hash holds
      // a digit. The default hash is sometimes all letters; hex almost never.
      output: { hashCharacters: "hex" },
    },
  },
  plugins: [
    react(),
    tailwindcss(),
    {
      name: "site-url",
      transformIndexHtml: {
        handler: (html: string) => html.replaceAll("%SITE_URL%", siteUrl(mode)),
        order: "pre",
      },
    },
  ],
}));
