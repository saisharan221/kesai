// Publish an app an agent built (a Vite build) as one file, so /design can run it in a frame.
//   bun run publish-app <distDir> <out.html> [--notices licences.md] [--ready canvas]
// Its scripts, styles and Latin fonts go inline: a frame without same-origin access can't fetch
// modules or fonts from us. What the agent wrote is not touched. Two things are added:
//   1. the licence notices of the code inside, which a build strips, as a comment at the top;
//   2. a few lines (frameScript, below): the page's theme goes in, and "ready" comes out once the
//      screen has its data, which is when what --ready names is there.
// Opened on its own, without ?theme, the app is exactly as the agent left it.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join, resolve } from "node:path";
import { parseArgs } from "node:util";

const frameScript = (ready: string) => `<script>
/* Added by Kesai, for the frame on kesai.dev. */
(() => {
  const theme = new URLSearchParams(location.search).get("theme");
  if (!theme) return;
  let dark = theme === "dark";
  const told = new Set();
  const real = window.matchMedia.bind(window);
  const list = {
    media: "(prefers-color-scheme: dark)",
    get matches() { return dark; },
    addEventListener: (_, f) => told.add(f),
    removeEventListener: (_, f) => told.delete(f),
  };
  window.matchMedia = (q) => (q === list.media ? list : real(q));
  addEventListener("message", (e) => {
    if (e.source !== parent || e.data?.source !== "kesai-page" || !e.data.theme) return;
    dark = e.data.theme === "dark";
    for (const f of told) f({ matches: dark, media: list.media });
  });
  const wait = setInterval(() => {
    if (!document.querySelector(${JSON.stringify(ready)})) return;
    clearInterval(wait);
    setTimeout(() => parent.postMessage({ source: "kesai-scene", type: "ready", scene: "run" }, "*"), 900);
  }, 100);
})();
</script>
`;

const text = (file: string) => readFileSync(file, "utf8");

/** Keep the font files a Latin interface needs, as data; the other subsets are never asked for. */
function inlineFonts(css: string, dist: string): string {
  return css.replace(/@font-face\s*\{[^}]*\}/g, (face) => {
    const file = face.match(/url\(["']?([^"')]+\.woff2)["']?\)/)?.[1];
    if (!file) return face;
    if (!/-latin(-ext)?-wght/.test(file)) return "";
    const data = readFileSync(join(dist, "assets", file.split("/").pop() as string));
    return face.replace(
      /url\(["']?[^"')]+\.woff2["']?\)/,
      `url(data:font/woff2;base64,${data.toString("base64")})`,
    );
  });
}

export function packApp(dist: string, notices: string, ready = "canvas"): string {
  const assets = readdirSync(join(dist, "assets"));
  const scripts = assets.filter((f) => f.endsWith(".js"));
  if (scripts.length !== 1) throw new Error(`expected one script, found ${scripts.length}`);
  const css = assets.filter((f) => f.endsWith(".css")).map((f) => text(join(dist, "assets", f)));
  // A replacer function each time: "$&" and friends in the code must stay as written.
  return text(join(dist, "index.html"))
    .replace(/^<!doctype html>\n?/i, (d) => `${d}<!--\n${notices.replaceAll("--", "- -")}\n-->\n`)
    .replace(/\s*<link rel="icon"[^>]*>/, "")
    .replace("<head>", (head) => `${head}\n${frameScript(ready).trimEnd()}`)
    .replace(/\s*<link rel="stylesheet"[^>]*>/, () => "")
    .replace(/\s*<script type="module"[^>]*><\/script>/, () => "")
    .replace(
      "</head>",
      () =>
        `  <style>${inlineFonts(css.join("\n"), dist).replaceAll("</style", "<\\/style")}</style>\n  </head>`,
    )
    .replace(
      "</body>",
      () =>
        `  <script type="module">${text(join(dist, "assets", scripts[0] as string)).replaceAll("</script", "<\\/script")}</script>\n  </body>`,
    );
}

if (import.meta.main) {
  const { values, positionals } = parseArgs({
    allowPositionals: true,
    options: { notices: { type: "string" }, ready: { type: "string" } },
  });
  const [dist, out] = positionals;
  if (!dist || !out) {
    console.error(
      "usage: bun run publish-app <distDir> <out.html> [--notices licences.md] [--ready canvas]",
    );
    process.exit(2);
  }
  const notices = values.notices ? text(resolve(values.notices)) : "";
  const html = packApp(resolve(dist), notices, values.ready);
  mkdirSync(dirname(resolve(out)), { recursive: true });
  writeFileSync(resolve(out), html);
  console.log(`${out}: ${(html.length / 1024).toFixed(0)} KB`);
}
