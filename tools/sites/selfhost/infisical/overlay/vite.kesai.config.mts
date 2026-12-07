// Kesai capture overlay, local builds only (copied into the checkout by ../up.sh; never committed
// there or pushed). Upstream's own vite.config.ts plus the Kesai source-tag plugin and a proxy to
// the local API, so the session cookie is first party.
import path from "node:path";
import { defineConfig, mergeConfig } from "vite";
// @ts-expect-error plain .mjs
import { kesaiSourceTags } from "./kesai/kesai-source-tags.mjs";
import base from "./vite.config";

const API = `http://127.0.0.1:${process.env.INFISICAL_API_PORT ?? 13100}`;

export default defineConfig((env) =>
  mergeConfig(
    {
      plugins: [
        kesaiSourceTags({ repoRoot: path.resolve(__dirname, ".."), include: ["frontend/src"] }),
      ],
    },
    mergeConfig((base as (e: typeof env) => object)(env), {
      server: {
        host: "127.0.0.1",
        port: Number(process.env.INFISICAL_PORT ?? 3100),
        strictPort: true,
        proxy: { "/api": { target: API, changeOrigin: false } },
      },
    }),
  ),
);
