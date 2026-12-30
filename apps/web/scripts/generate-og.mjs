#!/usr/bin/env bun
/**
 * Reproducible Open Graph image generator for Kesai (`1200×630` PNGs).
 *
 * Share cards are seen as thumbnails, and the platform already prints the page title and
 * description under them. So a card is one real image plus the name, never a template:
 * - No slogan headline, no two-tone text, no pills or status dots, no fake buttons, no shadows.
 * - Real imagery only: what the page the link opens shows first. The name stands on the page's own
 *   ground, where the page is not cut open.
 * - No slop on a card, even framed as an example: at thumbnail size it reads as ours. The card for
 *   the signs of AI slop sets their names in type and crosses them out.
 *
 * The pictures are the site's own (`public/media`). After the landscape (world-pictures.ts), the hole
 * (paper-edges.ts) or a run's captures change, run this again.
 *
 * Usage:
 *   bun run apps/web/scripts/generate-og.mjs
 *   KESAI_TOKEN="$(kesai-token)" bun run apps/web/scripts/generate-og.mjs --audit
 */

import { createHash } from "node:crypto";
import { existsSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { TELLS } from "@cc/core/design-playbook";
import { openLandscape } from "./landscape.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..", "..", "..");
const PUBLIC_DIR = path.resolve(__dirname, "..", "public");

function findFontFile(pkgFragment, filename) {
  const candidates = [
    path.join(REPO_ROOT, "node_modules", "@fontsource-variable", pkgFragment, "files", filename),
    path.join(
      REPO_ROOT,
      "apps",
      "web",
      "node_modules",
      "@fontsource-variable",
      pkgFragment,
      "files",
      filename,
    ),
  ];
  for (const p of candidates) {
    if (existsSync(p)) return p;
  }
  const req = createRequire(path.join(REPO_ROOT, "apps", "web", "package.json"));
  return req.resolve(`@fontsource-variable/${pkgFragment}/files/${filename}`);
}

const from = createRequire(path.join(REPO_ROOT, "tools", "sites", "package.json"));
const { chromium } = from("playwright");
const sharp = from("sharp");

/** A picture from public/media. */
const media = (file) =>
  `data:image/webp;base64,${readFileSync(path.join(PUBLIC_DIR, "media", file)).toString("base64")}`;

const manropeB64 = readFileSync(
  findFontFile("manrope", "manrope-latin-wght-normal.woff2"),
).toString("base64");
const tokens = readFileSync(path.join(REPO_ROOT, "packages", "ui", "src", "tokens.css"), "utf8");

const BASE_CSS = /* css */ `
@font-face {
  font-family: "Manrope Variable";
  src: url("data:font/woff2;base64,${manropeB64}") format("woff2-variations");
  font-weight: 200 800;
  font-display: block;
}

* { box-sizing: border-box; margin: 0; padding: 0; }

html, body {
  width: 1200px;
  height: 630px;
  overflow: hidden;
  background: var(--bg);
  color: var(--fg);
  font-family: "Manrope Variable", system-ui, sans-serif;
  -webkit-font-smoothing: antialiased;
}

.canvas { position: relative; width: 1200px; height: 630px; overflow: hidden; }
.name { position: absolute; top: 196px; left: 76px; display: flex; align-items: center; gap: 20px; }
.name span { font-size: 84px; font-weight: 600; letter-spacing: -0.045em; line-height: 1; }
.line { position: absolute; top: 316px; left: 78px; font-size: 33px; font-weight: 500; letter-spacing: -0.025em; line-height: 1.28; }
`;

const mark = (
  size,
) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">
  <rect x="2" y="3" width="9" height="18" rx="4.5" fill="#f4f5f8" />
  <rect x="13" y="3" width="9" height="18" rx="4.5" fill="#4f74ff" />
</svg>`;

function page(title, body, css = "") {
  return `<!doctype html>
<html lang="en">
<head><meta charset="utf-8" /><title>${title}</title><style>${tokens}\n${BASE_CSS}\n${css}</style></head>
<body><main class="canvas">${body}</main></body>
</html>`;
}

/** The homepage: its landscape, from where the page's own sheet lies free on the left. */
async function mainCard(browser) {
  const shoot = await openLandscape(browser);
  const picture = await shoot(
    {
      ...{ w: 1200, h: 630, ratio: 2 },
      still: {
        view: "high",
        fade: [0.001, 0.001],
        shore: 9000,
        edge: [480, -20, 0.0033],
        high: { x: 884, y: 330, ahead: 1520, right: 520, tilt: 0.78, away: 2560 },
      },
      app: [-10, 664, 1000, 80],
      stage: [0, 2000, 816, 768],
    },
    "dark",
  );
  return page(
    "Kesai",
    /* html */ `
    <img class="land" src="data:image/png;base64,${picture.toString("base64")}" alt="" />
    <div class="name">${mark(72)}<span>Kesai</span></div>
    <p class="line">Real product UI<br />for your coding agent</p>`,
    ".land { display: block; width: 1200px; height: 630px; }",
  );
}

/** /design: the dashboard its run ended with, in the hole it lies in there. */
const designCard = () =>
  page(
    "How it works",
    /* html */ `
    <div class="hole">
      <img src="${media("run/built-light.webp")}" alt="" />
      <img src="${media("stage/hole-dark.webp")}" alt="" />
    </div>
    <div class="name">${mark(72)}<span>Kesai</span></div>
    <p class="line">One prompt,<br />start to finish</p>`,
    /* css */ `
      .hole { position: absolute; top: 70px; left: 428px; overflow: hidden; width: 1046px; height: 685px; border-radius: 24px; background: rgb(13 17 38); }
      .hole img { position: absolute; inset: 0; display: block; width: 100%; height: 100%; }
      .hole img:first-child { inset: 62px auto auto 69px; width: 908px; height: auto; border-radius: 14px; box-shadow: 3px 5px 10px rgb(2 4 14 / 0.4), 10px 18px 44px rgb(2 4 14 / 0.45); }
    `,
  );

/** The signs named on the /design/tells card: short, and clear without their example. */
const NAMED = ["eyebrow", "card-row", "glow", "nested-frames", "motion"];

/** /design/tells: names of the signs, crossed out. */
function tellsCard() {
  const names = NAMED.map((id) => TELLS.find((t) => t.id === id)?.name ?? "");
  if (names.includes("")) throw new Error(`A sign on the card is gone from the list: ${NAMED}`);
  return page(
    "AI slop signs",
    /* html */ `
    <div class="name">${mark(54)}<span>Kesai</span></div>
    <p class="line">${TELLS.length} signs of AI slop</p>
    <div class="signs">${names.map((n) => `<s>${n}</s>`).join("")}</div>`,
    /* css */ `
      .name { top: 46px; left: 100px; gap: 15px; }
      .name span { font-size: 60px; }
      .line { top: 60px; right: 100px; left: auto; }
      .signs { position: absolute; top: 168px; left: 100px; font-size: 70px; font-weight: 600; letter-spacing: -0.04em; line-height: 1.27; white-space: nowrap; }
      .signs s {
        display: block; width: max-content; text-decoration: none;
        background: linear-gradient(#4f74ff, #4f74ff) 0 57% / 100% 6px no-repeat;
      }
    `,
  );
}

const CARDS = [
  { key: "main", file: "og.png", html: mainCard },
  { key: "design", file: "og-design.png", html: designCard },
  { key: "tells", file: "og-tells.png", html: tellsCard },
];

/**
 * Share sites (X especially) cache an image by URL for days, so every regenerated card gets a new
 * URL: `/og.png?v=<content hash>`. The paths land in src/lib/og-images.ts, which the meta tags use.
 */
function writeImageVersions() {
  const entries = CARDS.map((c) => {
    const hash = createHash("sha256")
      .update(readFileSync(path.join(PUBLIC_DIR, c.file)))
      .digest("hex")
      .slice(0, 10);
    return `  ${c.key}: "/${c.file}?v=${hash}",`;
  });
  const out = path.resolve(__dirname, "..", "src", "lib", "og-images.ts");
  writeFileSync(
    out,
    `// Generated by apps/web/scripts/generate-og.mjs. Do not edit by hand.\n// Each path carries a content hash so share sites fetch the new card after a change.\nexport const OG_IMAGES = {\n${entries.join("\n")}\n} as const;\n`,
  );
  console.log(`Wrote ${path.relative(REPO_ROOT, out)}`);
}

async function main() {
  const runAudit = process.argv.includes("--audit");
  const mcpUrl = (process.env.KESAI_MCP_URL || "https://mcp.kesai.dev").replace(/\/+$/, "");
  const auditScript = runAudit ? await (await fetch(`${mcpUrl}/design/audit.js`)).text() : null;

  // Chrome with the GPU, which draws the landscape.
  const browser = await chromium.launch({ channel: "chrome", args: ["--enable-gpu"] });
  const audits = [];
  try {
    const context = await browser.newContext({
      viewport: { width: 1200, height: 630 },
      colorScheme: "dark",
      deviceScaleFactor: 1,
    });
    const page = await context.newPage();

    for (const c of CARDS) {
      await page.setContent(await c.html(browser), { waitUntil: "load" });
      await page.evaluate(() => document.fonts.ready);
      const outPath = path.join(PUBLIC_DIR, c.file);
      // 256 colours look the same here and weigh a third: chat apps drop a card that is too heavy.
      await sharp(await page.screenshot({ type: "png" }))
        .png({ palette: true, quality: 100, colours: 256, dither: 0.9, effort: 10 })
        .toFile(outPath);
      const sizeKb = (statSync(outPath).size / 1024).toFixed(1);
      console.log(`Generated ${path.relative(REPO_ROOT, outPath)} (${sizeKb} KB)`);
      if (auditScript) {
        const raw = await page.evaluate(auditScript);
        audits.push({ file: c.file, raw: typeof raw === "string" ? raw : JSON.stringify(raw) });
      }
    }
    await context.close();
  } finally {
    await browser.close();
  }
  writeImageVersions();

  if (runAudit && audits.length) {
    const token = process.env.KESAI_TOKEN?.trim();
    const res = await fetch(`${mcpUrl}/design/audits`, {
      method: "POST",
      headers: {
        "content-type": "application/json",
        ...(token ? { authorization: `Bearer ${token}` } : {}),
      },
      body: JSON.stringify({ audits: audits.map((a) => a.raw) }),
    });
    if (!res.ok) {
      throw new Error(`Audit upload failed (HTTP ${res.status}): ${await res.text()}`);
    }
    const uploaded = await res.json();
    console.log(
      "Kesai auditIds:",
      JSON.stringify(audits.map((a, i) => ({ file: a.file, auditId: uploaded.auditIds[i] }))),
    );
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
