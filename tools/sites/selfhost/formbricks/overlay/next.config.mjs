// Kesai capture overlay, local builds only (never committed to the checkout or pushed).
// Wraps upstream's config (moved to next.upstream.config.mjs by apply.sh) and runs the Kesai
// source-tag loader on Formbricks' own .tsx before SWC. The repo root is the monorepo root, so
// stamps read `apps/web/modules/…:<line>` as on GitHub.
import path from "node:path";
import upstream from "./next.upstream.config.mjs";

const repoRoot = path.resolve(process.cwd(), "../..");
const kesai = {
  loader: path.join(process.cwd(), "kesai/kesai-source-tags-loader.cjs"),
  options: {
    repoRoot,
    include: ["apps/web/app", "apps/web/modules", "packages/survey-ui/src"],
    forwarding: [],
  },
};

export default {
  ...upstream,
  // Capture builds only: no browser source maps (memory), no standalone output.
  productionBrowserSourceMaps: false,
  output: undefined,
  turbopack: {
    ...(upstream.turbopack ?? {}),
    rules: {
      ...(upstream.turbopack?.rules ?? {}),
      "*.tsx": { loaders: [kesai] },
    },
  },
};
