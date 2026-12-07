// The shared source-tag transform with TypeScript 5: the checkout's root `typescript` is 7, which
// has no JavaScript compiler API.
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { sourceRoots, stampSourceTags } from "./kesai-source-tags.mjs";

const repoRoot = fileURLToPath(new URL("../../..", import.meta.url));
const ts = createRequire(import.meta.url)(
  `${repoRoot}/node_modules/.pnpm/typescript@5.9.3/node_modules/typescript`,
);
const roots = sourceRoots(repoRoot, ["apps/webapp/app"]);

export const kesaiSourceTags = () => ({
  name: "kesai-source-tags",
  enforce: "pre",
  transform(code, id) {
    const out = stampSourceTags(code, id.split("?")[0], {
      repoRoot: repoRoot.replace(/\/$/, ""),
      roots,
      ts,
    });
    return out ? { code: out.code, map: null } : null;
  },
});
