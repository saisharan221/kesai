#!/usr/bin/env node
/**
 * Reproducible Open Graph image generator for Kesai (`1200×630` PNGs).
 *
 * Share cards are seen as thumbnails, and the platform already prints the page title and
 * description under them. So a card is one real image plus the name, never a template:
 * - No slogan headline, no two-tone text, no pills or status dots, no fake buttons, no shadows.
 * - Real imagery only: the live hero wall of component previews, or the real builds shown on /design.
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

import { createHash } from "node:crypto";
import { existsSync, readFileSync, statSync, writeFileSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { loopPath, strikePath } from "../src/components/design/pencil.ts";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const REPO_ROOT = path.resolve(__dirname, "..", "..", "..");
const PUBLIC_DIR = path.resolve(__dirname, "..", "public");
const ASSET_DIR = path.resolve(__dirname, "og-assets");
const WALL_PATH = path.join(ASSET_DIR, "hero-wall.jpg");
const PROOF = JSON.parse(
  readFileSync(path.resolve(__dirname, "..", "src", "content", "design-proof.json"), "utf8"),
);
/** --accent in the light theme (packages/ui). */
const COBALT = "oklch(0.53 0.22 265)";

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

// -----------------------------------------------------------------------------
// 1. Primary OG: the homepage hero itself. The wall of real previews, the name, one plain line.
// The platform prints the page title and description under the card, so the card doesn't repeat them.
// -----------------------------------------------------------------------------
function mainCard() {
  return page(
    "Kesai",
    /* html */ `
    <img src="${dataUri(WALL_PATH)}" style="top:-24px; right:-200px; width:1420px" alt="" />
    <div class="brand" style="left:80px; top:220px; flex-direction:column; align-items:flex-start; gap:28px">
      <div style="display:flex; align-items:center; gap:22px">
        ${mark(76)}
        <span class="wordmark" style="font-size:88px">Kesai</span>
      </div>
      <!-- Numbers from the live catalogue (649 libraries, 125,904 components on 2026-12-07),
           rounded down so the card stays true as it grows. -->
      <p class="line" style="font-size:32px; color:#c4c8d2; white-space:nowrap">
        Compare <b style="color:#f4f5f8; font-weight:650">125,000+</b> open&#8209;source UI<br />components from 600+ libraries.
      </p>
    </div>`,
  );
}

/**
 * The /design/tells card shares the homepage's composition: a tilted wall of real
 * screens (same angle as the hero), the brand's fluid tiles between them, the name and one line.
 */
function wallCard({ title, tiles, line }) {
  const tile = (f) => `<img src="${dataUri(path.join(ASSET_DIR, f))}" alt="" />`;
  const fluid = (k) =>
    `<img class="fluid" src="${dataUri(path.join(PUBLIC_DIR, "media", `fluid-${k}.webp`))}" alt="" />`;
  // Five columns of six, filled round-robin like the hero; a fluid tile in alternate columns.
  const cols = [0, 1, 2, 3, 4].map((c) => {
    const items = [0, 1, 2, 3, 4, 5].map((r) => tile(tiles[(r * 5 + c * 2) % tiles.length]));
    if (c % 2 === 0) items[[1, 4, 2][c / 2]] = fluid(c / 2 + 1);
    return `<div class="col" style="translate:0 ${c % 2 ? -14 : 0}%">${items.join("")}</div>`;
  });
  return page(
    title,
    /* html */ `
    <div class="plane">${cols.join("")}</div>
    <div class="fade"></div>
    <div class="brand" style="left:80px; top:220px; flex-direction:column; align-items:flex-start; gap:28px">
      <div style="display:flex; align-items:center; gap:22px">
        ${mark(76)}
        <span class="wordmark" style="font-size:88px">Kesai</span>
      </div>
      <p class="line" style="font-size:32px; color:#c4c8d2; white-space:nowrap">${line}</p>
    </div>`,
    /* css */ `
      .plane {
        position: absolute;
        left: 66%; top: 50%;
        display: flex; gap: 22px;
        width: 1500px;
        align-items: flex-start;
        transform: translate(-50%, -50%) rotateX(50deg) rotateZ(-34deg) scale(0.74);
      }
      .col { display: flex; flex: 1; flex-direction: column; gap: 22px; }
      .col img {
        position: static; display: block; width: 100%;
        border-radius: 18px;
        outline: 1px solid rgb(255 255 255 / 12%);
      }
      .col img.fluid { outline: none; aspect-ratio: 16 / 10; object-fit: cover; }
      .fade {
        position: absolute; inset: 0;
        background:
          linear-gradient(90deg, #0b0c0f 0%, #0b0c0f 34%, rgb(11 12 15 / 0%) 62%),
          linear-gradient(0deg, rgb(11 12 15 / 55%) 0%, rgb(11 12 15 / 0%) 30%);
      }
    `,
  );
}

const B = (n) => `<b style="color:#f4f5f8; font-weight:650">${n}</b>`;

// -----------------------------------------------------------------------------
// 2. /design: the page's own before and after. Both builds, the pencil marks and the counts come from
// the files the page uses (`bun run proof` in tools/design), so the card can't drift from it.
// -----------------------------------------------------------------------------
function designCard() {
  const shot = (f) => dataUri(path.join(PUBLIC_DIR, "media", "design", `${f}.webp`));
  const marks = PROOF.marks.desktop.flatMap((m) =>
    m.lines.map(([x, y, w, h]) => {
      const box = { x, y, w, h };
      const d = m.id === "explainer" ? strikePath(box) : loopPath(box, 11, h > 20 ? 1 : 8);
      return `<path d="${d}" />`;
    }),
  );
  const failed = (n) => `${n} ${n === 1 ? "check" : "checks"} failed`;
  return page(
    "Kesai Design",
    /* html */ `
    <div class="band"></div>
    <div class="brand" style="left:48px; top:44px">
      <svg width="60" height="60" viewBox="0 0 24 24" aria-hidden="true" fill="#fff">
        <rect x="2" y="3" width="9" height="18" rx="4.5" />
        <rect x="13" y="3" width="9" height="18" rx="4.5" opacity="0.6" />
      </svg>
      <span class="wordmark" style="font-size:72px; color:#fff">Kesai</span>
    </div>
    <p class="label" style="left:48px">Prompt only, ${failed(PROOF.promptOnly.fails.length)}</p>
    <p class="label" style="left:628px">With Kesai, ${failed(PROOF.withKesai.fails.length)}</p>
    <div class="side" style="left:0; width:600px">
      <img src="${shot("proof-prompt-only")}" style="left:-96px" alt="" />
      <svg viewBox="0 0 1440 900" style="left:-96px">${marks.join("")}</svg>
    </div>
    <div class="side" style="left:600px; width:600px">
      <img src="${shot("proof-with-kesai")}" style="left:-766px" alt="" />
    </div>
    <div class="rule"></div>`,
    /* css */ `
      .band { position: absolute; inset: 0 0 auto; height: 204px; background: ${COBALT}; }
      .label { position: absolute; top: 146px; font-size: 30px; font-weight: 600; letter-spacing: -0.02em; line-height: 1.3; color: #fff; }
      .side { position: absolute; top: 204px; bottom: 0; overflow: hidden; background: #fff; }
      .side > * { position: absolute; top: 0; width: 1440px; height: 900px; }
      .side path { fill: none; stroke: ${COBALT}; stroke-width: 4; stroke-linecap: round; }
      .rule { position: absolute; top: 204px; bottom: 0; left: 597px; width: 6px; background: ${COBALT}; }
    `,
  );
}

// -----------------------------------------------------------------------------
// 3. /design/tells: the "Fixed" side of each tell, captured from kesai.dev/design/tells into
// og-assets/tells/. No slop on the card.
// -----------------------------------------------------------------------------
const TELL_TILES = [
  "f01",
  "f09",
  "f23",
  "f04",
  "f02",
  "f15",
  "f28",
  "f20",
  "f13",
  "f29",
  "f03",
  "f22",
  "f30",
  "f16",
  "f11",
];

function tellsCard() {
  return wallCard({
    title: "Kesai Tells",
    tiles: TELL_TILES.map((f) => `tells/${f}.jpg`),
    line: `${B("30")} tells of AI&#8209;generated UI,<br />and the fix for each.`,
  });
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
