import { defineConfig } from "vite";
import type { Plugin } from "vite";
import react from "@vitejs/plugin-react";

/* The host answers 404 for paths without a file, so each page of the app gets
   its own copy of index.html. Keep in step with the routes in src/App.tsx. */
const PAGES = ["encomendar", "painel", "privacidade"];
const pageFiles = (): Plugin => ({
  name: "page-files",
  apply: "build",
  enforce: "post",
  generateBundle: {
    order: "post",
    handler(_, bundle) {
      const index = bundle["index.html"];
      if (index?.type !== "asset") this.error("index.html was not generated");
      for (const page of PAGES)
        this.emitFile({
          type: "asset",
          fileName: `${page}/index.html`,
          source: index.source,
        });
    },
  },
});

export default defineConfig({
  plugins: [react(), pageFiles()],
  preview: {
    host: "0.0.0.0",
    allowedHosts: true,
  },
  build: {
    target: ["es2018", "chrome64", "edge79", "firefox67", "safari12"],
    cssTarget: "safari12",
    rolldownOptions: {
      input: ["index.html", "cupons.html", "reset-password.html"],
    },
    chunkSizeWarningLimit: 700,
  },
});
