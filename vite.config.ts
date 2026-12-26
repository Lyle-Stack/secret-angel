import babel from "@rolldown/plugin-babel";
import tailwindcss from "@tailwindcss/vite";
import react, { reactCompilerPreset } from "@vitejs/plugin-react";
import { defineConfig, loadEnv } from "vite";
import type { Plugin } from "vite";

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

/**
 * React 19 does not memoize by itself: this step of the build does, for every
 * component and hook (docs/adr/0012). One that it cannot take is left as it
 * is, without an error, so each build tells how many it took and which not. A
 * build where it took none is a mistake in the settings, and stops.
 */
function reactCompiler() {
  let taken = 0;
  const left: string[] = [];
  const report: Plugin = {
    apply: "build",
    buildEnd(error) {
      if (!error && taken === 0) {
        this.error("React Compiler compiled nothing");
      }
      this.info(`React Compiler: ${taken} compiled, ${left.length} left as is`);
      for (const one of left) {
        this.warn(`React Compiler left as is: ${one}`);
      }
    },
    name: "react-compiler-report",
  };
  const preset = reactCompilerPreset({
    compilationMode: "infer",
    logger: {
      logEvent(file: string | null, event: { kind: string }) {
        if (event.kind === "CompileSuccess") {
          taken++;
        } else if (event.kind === "CompileError") {
          left.push(file ?? "?");
        }
      },
    },
    panicThreshold: "none",
  });
  return [babel({ presets: [preset] }), report];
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
      reactCompiler(),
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
