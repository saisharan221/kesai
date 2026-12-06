// Kesai capture overlay, local builds only (never committed to the checkout or pushed).
// Wraps upstream's config (moved to next.upstream.config.ts by apply.sh) and runs the Kesai
// source-tag loader on Umami's own .tsx before SWC. Components from @umami/react-zen forward
// data-* to their root element, so they are stamped where Umami writes them.
import upstream from "./next.upstream.config";

const kesai = {
  loader: "./kesai/kesai-source-tags-loader.cjs",
  options: { repoRoot: process.cwd(), include: ["src"], forwarding: ["@umami/react-zen"] },
};

export default {
  ...upstream,
  turbopack: {
    ...(upstream.turbopack ?? {}),
    rules: {
      ...(upstream.turbopack?.rules ?? {}),
      "*.tsx": { loaders: [kesai] },
    },
  },
};
