// Kesai capture tooling, local builds only. Never upstreamed, never shipped.
//
// webpack / Turbopack loader front end for kesai-source-tags.mjs (Next.js apps). Options:
//   { repoRoot: string, include: string[], forwarding?: string[] }
// It runs before SWC, on the original source, so stamped lines are the file's own lines.
const path = require("node:path");

let ts;
let lib;

module.exports = function kesaiSourceTagsLoader(code) {
  const done = this.async();
  const options = this.getOptions ? this.getOptions() : {};
  const repoRoot = options.repoRoot;
  const file = this.resourcePath;
  (async () => {
    lib ??= await import(path.join(__dirname, "kesai-source-tags.mjs"));
    ts ??= require(require.resolve("typescript", { paths: [repoRoot] }));
    const roots = lib.sourceRoots(repoRoot, options.include ?? ["src"]);
    const result = lib.stampSourceTags(code, file, {
      repoRoot,
      roots,
      ts,
      forwarding: options.forwarding ?? [],
    });
    return result ? result.code : code;
  })().then(
    (out) => done(null, out),
    (error) => done(error),
  );
};
