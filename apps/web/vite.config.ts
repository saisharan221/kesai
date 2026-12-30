import { fileURLToPath } from "node:url";
import { cloudflare } from "@cloudflare/vite-plugin";
import tailwindcss from "@tailwindcss/vite";
import { tanstackStart } from "@tanstack/react-start/plugin/vite";
import viteReact from "@vitejs/plugin-react";
import { defineConfig, type Plugin } from "vite";

const buildId =
  process.env.GITHUB_SHA?.slice(0, 12) ||
  process.env.CF_PAGES_COMMIT_SHA?.slice(0, 12) ||
  Date.now().toString(36);

/** `vite dev` doesn't read public/_headers, so the sandboxed parts in /demo/ get theirs here. */
const demoHeaders: Plugin = {
  name: "kesai-demo-headers",
  configureServer(server) {
    server.middlewares.use((req, res, next) => {
      if (req.url?.startsWith("/demo/")) {
        res.setHeader("Access-Control-Allow-Origin", "*");
        res.setHeader("Content-Security-Policy", "sandbox allow-scripts allow-forms");
      }
      next();
    });
  },
};

export default defineConfig({
  server: { port: 3000 },
  define: {
    __KESAI_BUILD_ID__: JSON.stringify(buildId),
  },
  // Read the monorepo-root .env and expose VITE_* / SITE_* / PREVIEW_* (public, non-secret) to client code.
  envDir: "../..",
  envPrefix: ["VITE_", "SITE_", "PREVIEW_"],
  // Where a part expects the class helper of the project it is installed in, it gets ours.
  resolve: {
    alias: {
      "@/lib/utils": fileURLToPath(new URL("../../packages/ui/src/cn.ts", import.meta.url)),
    },
  },
  plugins: [
    demoHeaders,
    cloudflare({ viteEnvironment: { name: "ssr" } }),
    tailwindcss(),
    tanstackStart(),
    viteReact(),
  ],
});
