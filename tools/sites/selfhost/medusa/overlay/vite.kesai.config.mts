// Kesai capture overlay, local builds only (copied into the checkout by overlay/apply.sh; never
// committed to the checkout or pushed). Upstream's own dashboard config (vite.config.mts), plus:
// - the Kesai source-tag plugin on the dashboard's .tsx and on Medusa UI's own source,
// - @medusajs/ui resolved to that source in the same checkout (packages/design-system/ui/src,
//   the same 4.3.2 release the dashboard pins), so its elements carry their file and line too,
// - the backend reached through this same origin (a proxy), so the session cookie is first party,
// - no browser auto-open, no vite-plugin-inspect.

import path from "node:path";
import inject from "@medusajs/admin-vite-plugin";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vite";
// @ts-expect-error plain .mjs
import { kesaiSourceTags } from "./kesai/kesai-source-tags.mjs";

const PORT = Number(process.env.MEDUSA_ADMIN_PORT ?? 3060);
const BACKEND = `http://127.0.0.1:${process.env.MEDUSA_SERVER_PORT ?? 13060}`;
const repoRoot = path.resolve(__dirname, "../../..");

export default defineConfig({
  plugins: [
    kesaiSourceTags({
      repoRoot,
      include: ["packages/admin/dashboard/src", "packages/design-system/ui/src"],
      forwarding: ["@medusajs/ui"],
    }),
    react(),
    inject({ sources: [] }),
  ],
  resolve: {
    alias: [
      {
        find: /^@medusajs\/ui$/,
        replacement: path.join(repoRoot, "packages/design-system/ui/src/index.ts"),
      },
      // Medusa UI's own path alias (its tsconfig): the dashboard itself never imports from "@/".
      { find: /^@\//, replacement: `${path.join(repoRoot, "packages/design-system/ui/src")}/` },
    ],
  },
  define: {
    __BASE__: JSON.stringify("/"),
    __BACKEND_URL__: JSON.stringify(`http://localhost:${PORT}`),
    __STOREFRONT_URL__: JSON.stringify("http://127.0.0.1:9"),
    __AUTH_TYPE__: JSON.stringify("session"),
    __JWT_TOKEN_STORAGE_KEY__: JSON.stringify(""),
    __MAX_UPLOAD_FILE_SIZE__: JSON.stringify(1024 * 1024),
  },
  server: {
    host: "127.0.0.1",
    port: PORT,
    strictPort: true,
    open: false,
    proxy: {
      "/admin": BACKEND,
      "/auth": BACKEND,
      "/store": BACKEND,
      "/static": BACKEND,
    },
  },
});
