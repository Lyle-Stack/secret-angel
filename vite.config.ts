import tailwindcss from "@tailwindcss/vite";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";

export default defineConfig({
  build: {
    rolldownOptions: {
      // Convex static hosting caches a file for good only when its hash holds
      // a digit. The default hash is sometimes all letters; hex almost never.
      output: { hashCharacters: "hex" },
    },
  },
  plugins: [react(), tailwindcss()],
});
