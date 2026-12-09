// Kesai capture overlay, local builds only. Wraps upstream's config (moved to
// next.upstream.config.mjs by apply.sh) and runs the Kesai source-tag loader on web/src .tsx
// before SWC. Paths are stamped relative to the repository root.
import path from "node:path";
import upstream from "./next.upstream.config.mjs";

const kesai = {
  loader: "./kesai/kesai-source-tags-loader.cjs",
  options: { repoRoot: path.resolve(process.cwd(), ".."), include: ["web/src"] },
};

export default {
  ...upstream,
  turbopack: {
    ...upstream.turbopack,
    rules: { ...upstream.turbopack?.rules, "*.tsx": { loaders: [kesai] } },
  },
};
