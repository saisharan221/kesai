// Kesai capture overlay (local builds only): Documenso's Remix app config, unchanged, with the
// source-tag plugin first. apply.sh renames upstream's file to vite.upstream.config.ts.
// Stamps the app's own .tsx (apps/remix/app) and its UI package (packages/ui); packages/ee is
// left alone.
import path from "node:path";
import { defineConfig, type UserConfig } from "vite";
import { kesaiSourceTags } from "./kesai-source-tags.mjs";
import upstream from "./vite.upstream.config";

export default defineConfig(async (env) => {
  const base = (typeof upstream === "function" ? await upstream(env) : upstream) as UserConfig;
  return {
    ...base,
    plugins: [
      kesaiSourceTags({
        repoRoot: path.resolve(__dirname, "../.."),
        include: ["apps/remix/app", "packages/ui"],
      }),
      ...(base.plugins ?? []),
    ],
  };
});
