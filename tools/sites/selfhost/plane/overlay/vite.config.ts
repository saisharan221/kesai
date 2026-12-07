// Kesai capture overlay (local builds only): upstream's apps/web config, unchanged, with the
// source-tag plugin first. apply.sh moves upstream's file to vite.upstream.config.ts.
// @plane/blocks (Plane's own composite components: property selects, peek, menus) is read from
// its source instead of its tsdown build, so the plugin stamps those elements too; the build is
// a plain per-folder bundle of the same files (packages/blocks/tsdown.config.ts).
import path from "node:path";
import { type ConfigEnv, defineConfig, type Plugin, type UserConfig } from "vite";
// @ts-expect-error: a plain .mjs plugin with no type declarations
import { kesaiSourceTags } from "./kesai-source-tags.mjs";
import upstream from "./vite.upstream.config";

export default defineConfig((env: ConfigEnv) => {
  const base = (typeof upstream === "function" ? upstream(env) : upstream) as UserConfig;
  const alias = base.resolve?.alias ?? {};
  const aliases = Array.isArray(alias)
    ? alias
    : Object.entries(alias).map(([find, replacement]) => ({ find, replacement }));
  return {
    ...base,
    resolve: {
      ...base.resolve,
      alias: [
        {
          find: /^@plane\/blocks\/(.+)$/,
          replacement: path.resolve(__dirname, "../../packages/blocks/src/$1"),
        },
        ...aliases,
      ],
    },
    plugins: [
      kesaiSourceTags({
        repoRoot: path.resolve(__dirname, "../.."),
        include: ["apps/web", "packages/blocks"],
      }) as Plugin,
      ...(base.plugins ?? []),
    ],
  };
});
