#!/usr/bin/env node
/**
 * Reproducible Open Graph image generator for Kesai (`1200×630` PNGs).
 *
 * Share cards are seen as thumbnails (Slack, X, iMessage, LinkedIn render them at 400 to 600 px
 * wide), so every card follows three rules:
 * - One idea: a short headline at 68px in the site's two-tone style, one line of support, the URL.
 * - Real imagery, never a mock-up of UI drawn in tiny type: the live hero wall of component
 *   previews, or real screenshots from /design.
 * - No fake buttons. Nothing in a share card is clickable.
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

:root {
  --bg: #0b0c0f;
  --fg: #f4f5f8;
  --fg-muted: #a3a7b3;
  --fg-dim: #6f7380;
  --line: #2a2d35;
  --cobalt: #4f74ff;
  --danger: #ff6b5b;
  --ok: #4fd18b;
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

.canvas {
  position: relative;
  width: 1200px;
  height: 630px;
  overflow: hidden;
  background: var(--bg);
}

/* Visual layer: sits right, bleeds off the edges, fades into the copy side. */
.visual { position: absolute; inset: 0; }
.visual::after {
  content: "";
  position: absolute;
  inset: 0;
  background: linear-gradient(90deg, var(--bg) 0%, var(--bg) 34%, rgb(11 12 15 / 0%) 62%);
  pointer-events: none;
}

.copy {
  position: absolute;
  z-index: 2;
  left: 72px;
  top: 64px;
  bottom: 64px;
  width: 620px;
  display: flex;
  flex-direction: column;
  justify-content: space-between;
}

.brand { display: flex; align-items: center; gap: 14px; }
.wordmark { font-size: 32px; font-weight: 650; letter-spacing: -0.03em; }
.crumb {
  font-size: 26px;
  font-weight: 500;
  color: var(--fg-dim);
  letter-spacing: -0.02em;
}

.headline {
  font-size: 68px;
  font-weight: 650;
  line-height: 1.02;
  letter-spacing: -0.045em;
}
.headline .dim { color: var(--fg-dim); }

.sub {
  margin-top: 24px;
  font-size: 26px;
  line-height: 1.35;
  font-weight: 500;
  color: var(--fg-muted);
  max-width: 520px;
  letter-spacing: -0.01em;
}

.url { font-size: 24px; font-weight: 600; color: var(--fg-muted); letter-spacing: -0.01em; }
.url b { color: var(--fg); font-weight: 650; }

/* Screenshot frames for /design and /design/tells. */
.shot {
  position: absolute;
  border-radius: 18px;
  overflow: hidden;
  border: 1px solid rgb(255 255 255 / 14%);
  box-shadow: 0 40px 80px -20px rgb(0 0 0 / 85%);
  background: #fff;
}
.shot img { display: block; width: 100%; height: auto; }
.tag {
  position: absolute;
  white-space: nowrap;
  z-index: 3;
  display: inline-flex;
  align-items: center;
  gap: 10px;
  padding: 10px 18px;
  border-radius: 999px;
  font-size: 22px;
  font-weight: 650;
  letter-spacing: -0.01em;
  background: #111318;
  border: 1px solid var(--line);
  box-shadow: 0 12px 30px -8px rgb(0 0 0 / 70%);
}
.tag i { width: 12px; height: 12px; border-radius: 99px; display: block; }
`;

const MARK_SVG = `<svg width="40" height="40" viewBox="0 0 24 24" aria-hidden="true">
  <rect x="2" y="3" width="9" height="18" rx="4.5" fill="#f4f5f8" />
  <rect x="13" y="3" width="9" height="18" rx="4.5" fill="#4f74ff" />
</svg>`;

function card({ title, crumb, headline, sub, url, visual, extraCss = "" }) {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${title}</title>
<style>${BASE_CSS}\n${extraCss}</style>
</head>
<body>
<main class="canvas">
  <div class="visual">${visual}</div>
  <section class="copy">
    <div class="brand">
      ${MARK_SVG}
      <span class="wordmark">Kesai</span>
      ${crumb ? `<span class="crumb">${crumb}</span>` : ""}
    </div>
    <div>
      <h1 class="headline">${headline}</h1>
      <p class="sub">${sub}</p>
    </div>
    <div class="url">${url}</div>
  </section>
</main>
</body>
</html>`;
}

// -----------------------------------------------------------------------------
// 1. Primary OG: the homepage hero, as people will see it when they click through.
// -----------------------------------------------------------------------------
function mainCard() {
  return card({
    title: "Kesai: compare UI components across libraries",
    headline: `Ship UI that<br />doesn’t look like<br /><span class="dim">everyone else’s.</span>`,
    sub: "Compare real components live. Your AI agent installs the one you pick.",
    url: "<b>kesai.dev</b>",
    visual: `<img class="wall" src="${dataUri(WALL_PATH)}" alt="" />`,
    extraCss: /* css */ `
      .wall {
        position: absolute;
        top: -40px;
        right: -170px;
        width: 1420px;
        height: auto;
      }
      .visual::after {
        background: linear-gradient(90deg, var(--bg) 0%, var(--bg) 30%, rgb(11 12 15 / 0%) 58%);
      }
    `,
  });
}

// -----------------------------------------------------------------------------
// 2. /design: the same brief built by an agent alone, then with Kesai.
// -----------------------------------------------------------------------------
function designCard() {
  return card({
    title: "Kesai Design: design from real products",
    crumb: "/ design",
    headline: `Design from<br />real products,<br /><span class="dim">not model defaults.</span>`,
    sub: "Shipped references and automated checks for your coding agent.",
    url: "<b>kesai.dev</b>/design",
    visual: /* html */ `
      <div class="shot before"><img src="${media("dashboard-baseline.webp")}" alt="" /></div>
      <div class="shot after"><img src="${media("dashboard-kesai.webp")}" alt="" /></div>
      <span class="tag tag-before"><i style="background:var(--danger)"></i>Prompt only</span>
      <span class="tag tag-after"><i style="background:var(--ok)"></i>With Kesai</span>
    `,
    extraCss: /* css */ `
      .visual::after { display: none; }
      .before { left: 690px; top: 40px; width: 640px; opacity: 0.55; filter: saturate(0.7); }
      .after { left: 790px; top: 236px; width: 640px; }
      .tag-before { left: 1010px; top: 60px; }
      .tag-after { left: 760px; top: 214px; }
      .copy { width: 600px; }
    `,
  });
}

// -----------------------------------------------------------------------------
// 3. /design/tells: real examples of the patterns that give AI-made UI away.
// -----------------------------------------------------------------------------
function tellsCard() {
  return card({
    title: "Kesai: 30 tells of AI-generated UI",
    crumb: "/ tells",
    headline: `30 tells of<br /><span class="dim">AI-generated UI.</span>`,
    sub: "Each one drawn as the AI default and as the fix, with a check that catches it.",
    url: "<b>kesai.dev</b>/design/tells",
    visual: /* html */ `
      <div class="shot glow"><img src="${media("tell-glow.webp")}" alt="" /></div>
      <div class="shot tiles"><img src="${media("tell-icon-tiles.webp")}" alt="" /></div>
      <span class="tag tag-glow"><i style="background:var(--danger)"></i>Gradient glow</span>
      <span class="tag tag-tiles"><i style="background:var(--danger)"></i>Icon tiles</span>
    `,
    extraCss: /* css */ `
      .visual::after { display: none; }
      .glow { left: 690px; top: 96px; width: 700px; background: #120f1f; }
      .tiles { left: 740px; top: 410px; width: 700px; }
      .tag-glow { left: 706px; top: 54px; }
      .tag-tiles { left: 756px; top: 368px; }
    `,
  });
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
