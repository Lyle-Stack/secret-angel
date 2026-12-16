import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";

/**
 * Where the site will be, without a slash at the end: a link preview needs the
 * whole address of its picture.
 */
function siteUrl(env: Record<string, string>): string {
  return (env.VITE_CONVEX_URL ?? "").replace(
    /\.convex\.cloud\/?$/u,
    ".convex.site"
  );
}

/**
 * Optional: without it, copied links use the address that is open. A wrong one
 * stops the build, else it would show only after the links were sent.
 */
function checkLinkUrl(env: Record<string, string>): void {
  const link = env.VITE_LINK_URL;
  if (!link) {
    return;
  }
  const url = URL.parse(link);
  if (url?.protocol !== "https:" || url.hash !== "") {
    throw new Error(
      `VITE_LINK_URL 要是 https:// 開頭的完整網址，不能有 #：${link}`
    );
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "");
  checkLinkUrl(env);
  return {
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
          handler: (html: string) =>
            html.replaceAll("%SITE_URL%", siteUrl(env)),
          order: "pre",
        },
      },
    ],
  };
});
