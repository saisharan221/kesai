// Kesai capture overlay, local builds only (never committed to the checkout or pushed).
// Wraps upstream's config (moved to vite.upstream.config.ts by apply.sh) and stamps source tags
// on the client's own .tsx. Mantine components forward data-* to their root element, so they are
// stamped where Docmost writes them.

import path from "node:path";
import { defineConfig, type UserConfigFn } from "vite";
import { kesaiSourceTags } from "./kesai/kesai-source-tags.mjs";
import upstream from "./vite.upstream.config";

export default defineConfig(async (env) => {
  const config = await (upstream as UserConfigFn)(env);
  return {
    ...config,
    plugins: [
      kesaiSourceTags({
        repoRoot: path.resolve(__dirname, "../.."),
        include: ["apps/client/src"],
        forwarding: ["@mantine/core"],
      }),
      ...(config.plugins ?? []),
    ],
  };
});
