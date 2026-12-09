// Kesai capture overlay, local builds only (copied into the checkout by ../up.sh; never committed
// there or pushed). Upstream's own vite.config.ts plus the Kesai source-tag plugin on loopback.
import path from "node:path";
import { defineConfig, mergeConfig } from "vite";
// @ts-expect-error plain .mjs
import { kesaiSourceTags } from "./kesai/kesai-source-tags.mjs";
import base from "./vite.config";

export default defineConfig((env) =>
  mergeConfig(
    {
      plugins: [
        kesaiSourceTags({
          repoRoot: path.resolve(__dirname, "../.."),
          include: ["apps/dashboard/src"],
        }),
      ],
    },
    mergeConfig((base as (e: typeof env) => object)(env), {
      server: { host: "127.0.0.1", port: Number(process.env.NOVU_PORT ?? 3170), strictPort: true },
    }),
  ),
);
