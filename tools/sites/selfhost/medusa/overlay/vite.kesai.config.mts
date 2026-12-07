// Kesai capture overlay, local builds only (copied into the checkout by overlay/apply.sh; never
// committed to the checkout or pushed). Upstream's own dashboard config (vite.config.mts), plus:
// - the Kesai source-tag plugin on the dashboard's .tsx (and @medusajs/ui components it uses,
//   which forward data-* to their root element),
// - the backend reached through this same origin (a proxy), so the session cookie is first party,
// - no browser auto-open, no vite-plugin-inspect.
import inject from "@medusajs/admin-vite-plugin";
import react from "@vitejs/plugin-react";
import path from "node:path";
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
      include: ["packages/admin/dashboard/src"],
      forwarding: ["@medusajs/ui"],
    }),
    react(),
    inject({ sources: [] }),
  ],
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
