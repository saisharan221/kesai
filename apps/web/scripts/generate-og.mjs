#!/usr/bin/env node
/**
 * Reproducible Open Graph image generator for Kesai (`1200×630` PNGs).
 *
 * Share cards are seen as thumbnails, and the platform already prints the page title and
 * description under them. So a card is one real image plus the name, never a template:
 * - No slogan headline, no two-tone text, no pills or status dots, no fake buttons, no shadows.
 * - Real imagery only: the live hero wall of component previews, or real screenshots from /design.
 * - Slop is shown only as a framed specimen with a caption, so the card itself never reads as slop.
 *
 * The hero wall image (`og-assets/hero-wall.jpg`) is captured from the live homepage with copy,
 * nav and drift hidden. Refresh it with `--capture-wall` (optionally `--url=http://localhost:3000`).
 *
 * Usage:
 *   node apps/web/scripts/generate-og.mjs
 *   node apps/web/scripts/generate-og.mjs --capture-wall
 *   KESAI_TOKEN="$(kesai-token)" node apps/web/scripts/generate-og.mjs --audit
 */

import { existsSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..", "..", "..");
const PUBLIC_DIR = path.resolve(__dirname, "..", "public");
const ASSET_DIR = path.resolve(__dirname, "og-assets");
const WALL_PATH = path.join(ASSET_DIR, "hero-wall.jpg");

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

const MIME = { ".jpg": "image/jpeg", ".png": "image/png", ".webp": "image/webp" };
function dataUri(file) {
  return `data:${MIME[path.extname(file)]};base64,${readFileSync(file).toString("base64")}`;
}
const media = (name) => dataUri(path.join(PUBLIC_DIR, "media", "design", name));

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
.canvas > img { position: absolute; display: block; }

.brand { position: absolute; display: flex; align-items: center; gap: 20px; }
.brand svg { flex: none; }
.wordmark { font-weight: 650; letter-spacing: -0.035em; line-height: 1; }
.line { font-weight: 500; letter-spacing: -0.015em; line-height: 1.3; }
`;

const mark = (size) => `<svg width="${size}" height="${size}" viewBox="0 0 24 24" aria-hidden="true">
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

// -----------------------------------------------------------------------------
// 1. Primary OG: the homepage hero itself. The wall of real previews, the name, one plain line.
// The platform prints the page title and description under the card, so the card doesn't repeat them.
// -----------------------------------------------------------------------------
function mainCard() {
  return page(
    "Kesai",
    /* html */ `
    <img src="${dataUri(WALL_PATH)}" style="top:-24px; right:-200px; width:1420px" alt="" />
    <div class="brand" style="left:80px; top:240px; flex-direction:column; align-items:flex-start; gap:28px">
      <div style="display:flex; align-items:center; gap:22px">
        ${mark(76)}
        <span class="wordmark" style="font-size:88px">Kesai</span>
      </div>
      <p class="line" style="font-size:28px; color:#b4b8c2; max-width:420px">
        Every UI component,<br />compared across libraries.
      </p>
    </div>`,
  );
}

// -----------------------------------------------------------------------------
// 2. /design: a real dashboard built with Kesai, shown flat and large. No before/after theatre.
// -----------------------------------------------------------------------------
function designCard() {
  return page(
    "Kesai Design",
    /* html */ `
    <img src="${media("dashboard-kesai.webp")}" style="left:340px; top:60px; width:1100px; border-radius:14px 0 0 0" alt="" />
    <div class="brand" style="left:72px; top:72px; flex-direction:column; align-items:flex-start; gap:26px">
      <div style="display:flex; align-items:center; gap:16px">
        ${mark(52)}
        <span class="wordmark" style="font-size:56px">Kesai</span>
      </div>
      <p class="line" style="font-size:26px; color:#b4b8c2; width:220px">
        Built by an agent, from real product references.
      </p>
    </div>`,
  );
}

// -----------------------------------------------------------------------------
// 3. /design/tells: the index of tells itself, set as plain type. No slop imagery, so the card can
// never be mistaken for the thing it warns about. Names and numbers are the first tells in
// packages/core/src/design-playbook.ts, in order.
// -----------------------------------------------------------------------------
const TELL_NAMES = [
  "Eyebrow above every heading",
  "Heading + subtitle + description",
  "Same fact said twice",
  "Orphan labels and sprinkled pills",
  "Text where it doesn't earn its place",
  "Sentence-length buttons",
  "Hype vocabulary and AI rhythm",
  "Fake specificity",
  "Dot separators and status dots",
];

function tellsCard() {
  const rows = TELL_NAMES.map(
    (n, i) =>
      `<li><span class="n">${String(i + 1).padStart(2, "0")}</span>${n}</li>`,
  ).join("");
  return page(
    "Kesai Tells",
    /* html */ `
    <ol class="tells">${rows}</ol>
    <div class="brand" style="left:72px; top:72px; flex-direction:column; align-items:flex-start; gap:26px">
      <div style="display:flex; align-items:center; gap:16px">
        ${mark(52)}
        <span class="wordmark" style="font-size:56px">Kesai</span>
      </div>
      <p class="line" style="font-size:26px; color:#b4b8c2; width:270px">
        30 tells of AI&#8209;generated UI, and the fix for each.
      </p>
    </div>`,
    /* css */ `
      .tells {
        position: absolute;
        left: 440px;
        top: 60px;
        right: 0;
        list-style: none;
        border-top: 1px solid #262931;
      }
      .tells li {
        display: flex;
        align-items: baseline;
        gap: 28px;
        padding: 15px 0;
        border-bottom: 1px solid #262931;
        font-size: 30px;
        font-weight: 550;
        letter-spacing: -0.02em;
        white-space: nowrap;
      }
      .tells .n {
        width: 36px;
        font-size: 20px;
        font-weight: 600;
        color: #6f7380;
        font-variant-numeric: tabular-nums;
      }
    `,
  );
}

const CARDS = [
  { file: "og.png", html: mainCard },
  { file: "og-design.png", html: designCard },
  { file: "og-tells.png", html: tellsCard },
];

/** Screenshot the live hero wall with copy, nav, cookie banner and drift hidden. */
async function captureWall(browser) {
  const urlArg = process.argv.find((a) => a.startsWith("--url="));
  const url = urlArg ? urlArg.slice("--url=".length) : "https://kesai.dev";
  const context = await browser.newContext({
    viewport: { width: 1200, height: 630 },
    deviceScaleFactor: 2,
    reducedMotion: "reduce",
    colorScheme: "dark",
  });
  const page = await context.newPage();
  await page.goto(url, { waitUntil: "load" });
  await page.addStyleTag({
    content: `header, nav, .hero-copy, [role=dialog], [aria-label*=ookie], [class*=cookie]
      { visibility: hidden !important }
      .hero-wall-col { animation: none !important }
      .hero-wall-cap { display: none !important }`,
  });
  await page.evaluate(async () => {
    const imgs = [...document.querySelectorAll(".hero-wall img")];
    for (const i of imgs) i.loading = "eager";
    await Promise.all(
      imgs.map((i) =>
        i.complete
          ? null
          : new Promise((r) => {
              i.onload = i.onerror = r;
            }),
      ),
    );
  });
  await page.waitForTimeout(1500);
  const box = await page.locator(".hero").boundingBox();
  if (!box) throw new Error(`No .hero section on ${url}`);
  const buf = await page.screenshot({
    type: "jpeg",
    quality: 82,
    clip: { x: 0, y: box.y, width: 1200, height: Math.min(630, box.height) },
  });
  writeFileSync(WALL_PATH, buf);
  console.log(`Captured ${path.relative(REPO_ROOT, WALL_PATH)} from ${url}`);
  await context.close();
}

async function main() {
  const runAudit = process.argv.includes("--audit");
  const mcpUrl = (process.env.KESAI_MCP_URL || "https://mcp.kesai.dev").replace(/\/+$/, "");
  const auditScript = runAudit ? await (await fetch(`${mcpUrl}/design/audit.js`)).text() : null;

  const pw = loadPlaywright();
  const browser = await pw.chromium.launch({ headless: true });
  const audits = [];
  try {
    if (process.argv.includes("--capture-wall") || !existsSync(WALL_PATH)) {
      await captureWall(browser);
    }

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
