#!/usr/bin/env node
/**
 * Reproducible Open Graph image generator for Kesai (`1200×630` PNGs).
 *
 * Share cards are seen as thumbnails, and the platform already prints the page title and
 * description under them. So a card is one real image plus the name, never a template:
 * - No slogan headline, no two-tone text, no pills or status dots, no fake buttons, no shadows.
 * - Real imagery only: the stage of the page the link opens, with the screen that runs on it.
 * - No slop on a card, even framed as an example: at thumbnail size it reads as ours. The card for
 *   the signs of AI slop sets their names in type and crosses them out.
 *
 * The pictures are the site's own (`public/media`). After `tools/kits-demo` or a run's captures
 * change, run this again.
 *
 * Usage:
 *   node apps/web/scripts/generate-og.mjs
 *   KESAI_TOKEN="$(kesai-token)" node apps/web/scripts/generate-og.mjs --audit
 */

import { createHash } from "node:crypto";
import { existsSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { TELLS } from "@cc/core/design-playbook";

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

function loadPlaywright() {
  const searchBases = [
    path.join(REPO_ROOT, "tools", "sites", "package.json"),
    path.join(REPO_ROOT, "package.json"),
  ];
  for (const base of searchBases) {
    if (!existsSync(base)) continue;
    try {
      const req = createRequire(base);
      const pw = req("playwright");
      if (pw?.chromium?.launch) return pw;
    } catch {
      // try next
    }
  }
  throw new Error(
    "Playwright not found. Install playwright in tools/sites or root before running generate-og.mjs.",
  );
}

/** A picture from public/media. */
const media = (file) =>
  `data:image/webp;base64,${readFileSync(path.join(PUBLIC_DIR, "media", file)).toString("base64")}`;

const manropeB64 = readFileSync(
  findFontFile("manrope", "manrope-latin-wght-normal.woff2"),
).toString("base64");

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
  background: #0b0c0f;
  color: #f4f5f8;
  font-family: "Manrope Variable", system-ui, sans-serif;
  -webkit-font-smoothing: antialiased;
}

.canvas { position: relative; width: 1200px; height: 630px; overflow: hidden; }
.photo { position: absolute; display: block; max-width: none; }
.name { position: absolute; top: 46px; left: 100px; display: flex; align-items: center; gap: 15px; }
.name span { font-size: 60px; font-weight: 650; letter-spacing: -0.04em; line-height: 1; }
.line { position: absolute; top: 62px; right: 100px; font-size: 33px; font-weight: 550; letter-spacing: -0.02em; line-height: 1.2; }
.window { position: absolute; top: 148px; left: 100px; display: block; width: 1000px; border-radius: 18px; }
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
<head><meta charset="utf-8" /><title>${title}</title><style>${BASE_CSS}\n${css}</style></head>
<body><main class="canvas">${body}</main></body>
</html>`;
}

const NAME = `<div class="name">${mark(54)}<span>Kesai</span></div>`;

/** A page's stage: its photo, the name, one plain line, and the screen that runs on it. */
const stageCard = ({ title, photo, line, screen }) =>
  page(
    title,
    // The photo is placed so that no bright crest runs behind the name or the line.
    /* html */ `
    <img class="photo" src="${media(photo)}" style="top:-250px; left:-560px; width:1760px" alt="" />
    ${NAME}
    <p class="line">${line}</p>
    <img class="window" src="${media(screen)}" alt="" />`,
  );

/** The homepage. */
const mainCard = () =>
  stageCard({
    title: "Kesai",
    photo: "stage/night.webp",
    line: "Real product UI for your coding agent",
    screen: "stage/analytics-light.webp",
  });

/** /design: the dashboard its run ended with. */
const designCard = () =>
  stageCard({
    title: "How it works",
    photo: "stage/overcast.webp",
    line: "One prompt, start to finish",
    screen: "run/built-light.webp",
  });

/** The signs named on the /design/tells card: short, and clear without their example. */
const NAMED = ["eyebrow", "card-row", "glow", "nested-frames", "motion"];

/** /design/tells: names of the signs, crossed out. */
function tellsCard() {
  const names = NAMED.map((id) => TELLS.find((t) => t.id === id)?.name ?? "");
  if (names.includes("")) throw new Error(`A sign on the card is gone from the list: ${NAMED}`);
  return page(
    "AI slop signs",
    /* html */ `
    ${NAME}
    <p class="line">${TELLS.length} signs of AI slop</p>
    <div class="signs">${names.map((n) => `<s>${n}</s>`).join("")}</div>`,
    /* css */ `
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

  const pw = loadPlaywright();
  const browser = await pw.chromium.launch({ headless: true });
  const audits = [];
  try {
    const context = await browser.newContext({
      viewport: { width: 1200, height: 630 },
      colorScheme: "dark",
      deviceScaleFactor: 1,
    });
    const page = await context.newPage();

    for (const c of CARDS) {
      await page.setContent(c.html(), { waitUntil: "load" });
      await page.evaluate(() => document.fonts.ready);
      const outPath = path.join(PUBLIC_DIR, c.file);
      await page.screenshot({ path: outPath, type: "png" });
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
