// Kesai capture overlay (local builds only): the upstream excalidraw-app config, unchanged, with
// the source-tag plugin first. apply.sh moves upstream's file to vite.upstream.config.ts.
// Synchronous and extensionless on purpose: upstream's vite-plugin-checker type-checks this file.
import path from "node:path";
import { type ConfigEnv, defineConfig, type Plugin, type UserConfig } from "vite";
// @ts-expect-error: a plain .mjs plugin with no type declarations
import { kesaiSourceTags } from "./kesai-source-tags.mjs";
import upstream from "./vite.upstream.config";

export default defineConfig((env: ConfigEnv) => {
  const base = (typeof upstream === "function" ? upstream(env) : upstream) as UserConfig;
  return {
    ...base,
    plugins: [
      kesaiSourceTags({
        repoRoot: path.resolve(__dirname, ".."),
        include: ["excalidraw-app", "packages/excalidraw"],
      }) as Plugin,
      ...(base.plugins ?? []),
    ],
  };
});
