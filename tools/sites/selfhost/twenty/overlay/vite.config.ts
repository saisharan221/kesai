// Kesai capture overlay (local builds only): the upstream config, unchanged, with the
// source-tag plugin first. apply.sh renames upstream's file to vite.upstream.config.ts.
import path from "node:path";
import { defineConfig, type UserConfig } from "vite";
import { kesaiSourceTags } from "./kesai-source-tags.mjs";
import upstream from "./vite.upstream.config";

const PACKAGE = path.basename(__dirname);

export default defineConfig(async (env) => {
  const base = (typeof upstream === "function" ? await upstream(env) : upstream) as UserConfig;
  return {
    ...base,
    plugins: [
      kesaiSourceTags({
        repoRoot: path.resolve(__dirname, "../.."),
        include: [`packages/${PACKAGE}/src`],
      }),
      ...(base.plugins ?? []),
    ],
  };
});
