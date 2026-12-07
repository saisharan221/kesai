// Kesai capture overlay, local builds only (never committed to the checkout or pushed).
// Wraps upstream's config (moved to next.upstream.config.ts by apply.sh) and runs the Kesai
// source-tag loader on Cal.com's own .tsx before SWC. The repo root is the monorepo root, so
// stamps read `packages/features/…:<line>` as on GitHub. Components from @calcom/ui forward
// data-* to their root element, so they are stamped where Cal.com writes them.
import path from "node:path";
import type { NextConfig } from "next";
import upstream from "./next.upstream.config";

const repoRoot = path.resolve(process.cwd(), "../..");
const kesai = {
  loader: path.join(process.cwd(), "kesai/kesai-source-tags-loader.cjs"),
  options: {
    repoRoot,
    include: ["apps/web", "packages/features", "packages/ui", "packages/platform/atoms"],
    forwarding: [],
  },
};

export default (phase: string): NextConfig => {
  const base = upstream(phase);
  return {
    ...base,
    // Capture builds only: no browser source maps (memory), no standalone output.
    productionBrowserSourceMaps: false,
    turbopack: {
      ...(base.turbopack ?? {}),
      rules: {
        ...(base.turbopack?.rules ?? {}),
        "*.tsx": { loaders: [kesai] },
      },
    },
  };
};
