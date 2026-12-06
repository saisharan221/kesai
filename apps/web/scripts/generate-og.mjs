#!/usr/bin/env node
/**
 * Reproducible Open Graph image generator for Kesai (`1200×630` PNGs).
 *
 * Uses Kesai's exact design tokens (`packages/ui/src/tokens.css`), two-pill Mark (`Logo.tsx`),
 * and local Manrope Variable + Geist Mono Variable font files rendered via headless Chromium.
 *
 * Usage:
 *   node apps/web/scripts/generate-og.mjs
 */

import { existsSync, readFileSync, statSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { fileURLToPath } from "node:url";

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
  // Fallback: scan node_modules/.bun for Bun's hoisted store
  const bunStore = path.join(REPO_ROOT, "node_modules", ".bun");
  if (existsSync(bunStore)) {
    const req = createRequire(path.join(REPO_ROOT, "apps", "web", "package.json"));
    try {
      return req.resolve(`@fontsource-variable/${pkgFragment}/files/${filename}`);
    } catch {
      // fall through
    }
  }
  throw new Error(
    `Could not locate font file @fontsource-variable/${pkgFragment}/files/${filename}`,
  );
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

const manropeB64 = readFileSync(
  findFontFile("manrope", "manrope-latin-wght-normal.woff2"),
).toString("base64");
const geistMonoB64 = readFileSync(
  findFontFile("geist-mono", "geist-mono-latin-wght-normal.woff2"),
).toString("base64");

const BASE_CSS = /* css */ `
@font-face {
  font-family: "Manrope Variable";
  src: url("data:font/woff2;base64,${manropeB64}") format("woff2-variations");
  font-weight: 200 800;
  font-style: normal;
  font-display: block;
}
@font-face {
  font-family: "Geist Mono Variable";
  src: url("data:font/woff2;base64,${geistMonoB64}") format("woff2-variations");
  font-weight: 100 900;
  font-style: normal;
  font-display: block;
}

:root {
  --bg: oklch(0.142 0.005 268);
  --bg-raised: oklch(0.168 0.006 268);
  --surface: oklch(0.192 0.007 268);
  --surface-2: oklch(0.232 0.009 268);
  --stage: oklch(0.122 0.005 268);
  --fg: oklch(0.97 0.004 268);
  --fg-muted: oklch(0.77 0.01 268);
  --fg-subtle: oklch(0.645 0.012 268);
  --line: oklch(0.258 0.009 268);
  --line-strong: oklch(0.335 0.012 268);
  --accent: oklch(0.565 0.215 265);
  --accent-ink: oklch(0.79 0.115 258);
  --accent-soft: oklch(0.565 0.215 265 / 16%);
  --ok: oklch(0.8 0.15 155);
  --ok-soft: oklch(0.8 0.15 155 / 14%);
  --danger: oklch(0.69 0.19 25);
  --danger-soft: oklch(0.69 0.19 25 / 14%);
  --warn: oklch(0.84 0.14 80);
  --font-sans: "Manrope Variable", system-ui, -apple-system, sans-serif;
  --font-mono: "Geist Mono Variable", ui-monospace, monospace;
}

* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

html, body {
  width: 1200px;
  height: 630px;
  overflow: hidden;
  background: var(--bg);
  color: var(--fg);
  font-family: var(--font-sans);
  -webkit-font-smoothing: antialiased;
  text-rendering: optimizeLegibility;
}

.canvas {
  width: 1200px;
  height: 630px;
  display: grid;
  grid-template-columns: 492px 1fr;
  gap: 44px;
  padding: 52px 54px;
  position: relative;
  background: var(--bg);
}

/* Subtle architectural 1px structural framing — zero glow blobs */
.canvas::before {
  content: "";
  position: absolute;
  inset: 0;
  background-image:
    linear-gradient(to right, oklch(0.258 0.009 268 / 28%) 1px, transparent 1px),
    linear-gradient(to bottom, oklch(0.258 0.009 268 / 28%) 1px, transparent 1px);
  background-size: 64px 64px;
  mask-image: linear-gradient(to right, transparent 42%, rgba(0, 0, 0, 0.7) 100%);
  pointer-events: none;
}

.left {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  position: relative;
  z-index: 2;
  min-width: 0;
}

.brand-row {
  display: flex;
  align-items: center;
  gap: 11px;
}

.wordmark {
  font-size: 24px;
  font-weight: 600;
  letter-spacing: -0.035em;
  color: var(--fg);
  line-height: 1;
}

.route-crumb {
  font-family: var(--font-mono);
  font-size: 14px;
  font-weight: 500;
  color: var(--fg-subtle);
  padding-left: 11px;
  margin-left: 2px;
  border-left: 1px solid var(--line-strong);
  line-height: 1.2;
}

.hero-copy {
  display: flex;
  flex-direction: column;
  gap: 22px;
}

.headline {
  font-size: 52px;
  font-weight: 500;
  line-height: 1.04;
  letter-spacing: -0.044em;
  color: var(--fg);
}

.headline .muted {
  color: var(--fg-subtle);
}

.subcopy {
  font-size: 19px;
  font-weight: 400;
  line-height: 1.48;
  letter-spacing: -0.012em;
  color: var(--fg-muted);
  max-width: 470px;
}

.meta-foot {
  display: flex;
  align-items: center;
  gap: 16px;
  padding-top: 20px;
  border-top: 1px solid var(--line);
  font-family: var(--font-mono);
  font-size: 13.5px;
  font-weight: 500;
  color: var(--fg-subtle);
  font-variant-numeric: tabular-nums;
}

.meta-foot .domain {
  color: var(--fg);
}

.meta-foot .sep {
  width: 1px;
  height: 13px;
  background: var(--line-strong);
}

.meta-foot .accent {
  color: var(--accent-ink);
}

.right {
  position: relative;
  z-index: 2;
  display: flex;
  flex-direction: column;
  justify-content: center;
  min-width: 0;
}

.mono {
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
}
`;

const MARK_SVG = `<svg width="26" height="26" viewBox="0 0 24 24" aria-hidden="true">
  <rect x="2" y="3" width="9" height="18" rx="4.5" fill="oklch(0.97 0.004 268)" />
  <rect x="13" y="3" width="9" height="18" rx="4.5" fill="oklch(0.565 0.215 265)" />
</svg>`;

function wrapHtml(body, extraCss = "") {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<style>${BASE_CSS}\n${extraCss}</style>
</head>
<body>${body}</body>
</html>`;
}

// -----------------------------------------------------------------------------
// 1. Primary OG: apps/web/public/og.png
// -----------------------------------------------------------------------------
const MAIN_OG_HTML = wrapHtml(
  `<div class="canvas">
    <div class="left">
      <div class="brand-row">
        ${MARK_SVG}
        <span class="wordmark">Kesai</span>
      </div>
      <div class="hero-copy">
        <h1 class="headline">
          Ship UI that<br />doesn’t look<br /><span class="muted">like everyone else’s.</span>
        </h1>
        <p class="subcopy">
          Measured open-source components, real product references, and 65 anti-slop checks for your coding agent.
        </p>
      </div>
      <div class="meta-foot">
        <span class="domain">kesai.dev</span>
        <span class="sep"></span>
        <span>mcp.kesai.dev</span>
        <span class="sep"></span>
        <span class="accent">Free MCP</span>
      </div>
    </div>

    <div class="right">
      <div class="panel">
        <div class="panel-top">
          <div class="cmd-line mono">
            <span class="cmd-fn">compare_components</span><span class="cmd-dim">(</span><span class="cmd-arg">"date-picker"</span><span class="cmd-dim">)</span>
          </div>
          <span class="count-tag mono">4 measured</span>
        </div>

        <div class="table-head mono">
          <span>Library</span>
          <span>Primitive</span>
          <span class="num">Gzip</span>
          <span class="right-col">Licence</span>
        </div>

        <div class="rows">
          <div class="row picked">
            <div class="lib-cell">
              <span class="lib-name">React Aria</span>
              <span class="pick-pill">Picked</span>
            </div>
            <span class="prim">React Aria</span>
            <div class="size-cell mono">
              <span>14.2 KB</span>
              <span class="bar"><i style="width:45%"></i></span>
            </div>
            <span class="lic mono">Apache-2.0</span>
          </div>

          <div class="row">
            <div class="lib-cell">
              <span class="lib-name">Base UI</span>
            </div>
            <span class="prim">Base UI</span>
            <div class="size-cell mono">
              <span>16.4 KB</span>
              <span class="bar"><i style="width:52%"></i></span>
            </div>
            <span class="lic mono">MIT</span>
          </div>

          <div class="row">
            <div class="lib-cell">
              <span class="lib-name">Radix Themes</span>
            </div>
            <span class="prim">Radix</span>
            <div class="size-cell mono">
              <span>22.8 KB</span>
              <span class="bar"><i style="width:72%"></i></span>
            </div>
            <span class="lic mono">MIT</span>
          </div>

          <div class="row">
            <div class="lib-cell">
              <span class="lib-name">Mantine</span>
            </div>
            <span class="prim">Own</span>
            <div class="size-cell mono">
              <span>31.5 KB</span>
              <span class="bar"><i style="width:100%"></i></span>
            </div>
            <span class="lic mono">MIT</span>
          </div>
        </div>

        <div class="check-strip">
          <div class="check-top">
            <div class="pass-group mono">
              <span class="pass-badge">PASS</span>
              <span class="check-fn">check_design</span>
            </div>
            <span class="check-stats mono">0 fail · 0 warn · 65 checks</span>
          </div>
          <div class="check-pills mono">
            <span>contrast ✓</span>
            <span>hierarchy ✓</span>
            <span>shape-system ✓</span>
            <span>tabular-nums ✓</span>
          </div>
        </div>
      </div>
    </div>
  </div>`,
  /* css */ `
  .panel {
    background: var(--bg-raised);
    border: 1px solid var(--line-strong);
    border-radius: 20px;
    overflow: hidden;
    box-shadow: 0 24px 60px -24px oklch(0 0 0 / 80%);
    display: flex;
    flex-direction: column;
  }
  .panel-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 18px 22px;
    border-bottom: 1px solid var(--line);
    background: var(--stage);
  }
  .cmd-line {
    font-size: 13.5px;
    font-weight: 500;
  }
  .cmd-fn { color: var(--fg); }
  .cmd-dim { color: var(--fg-subtle); }
  .cmd-arg { color: var(--accent-ink); }
  .count-tag {
    font-size: 12px;
    color: var(--fg-subtle);
  }
  .table-head {
    display: grid;
    grid-template-columns: 1.6fr 0.95fr 1fr 0.95fr;
    align-items: center;
    padding: 12px 22px;
    font-size: 11px;
    font-weight: 500;
    letter-spacing: 0.04em;
    text-transform: uppercase;
    color: var(--fg-subtle);
    border-bottom: 1px solid var(--line);
  }
  .table-head .num, .table-head .right-col { text-align: right; }
  .rows {
    display: flex;
    flex-direction: column;
  }
  .row {
    display: grid;
    grid-template-columns: 1.6fr 0.95fr 1fr 0.95fr;
    align-items: center;
    padding: 16px 22px;
    border-bottom: 1px solid var(--line);
    font-size: 15px;
    position: relative;
  }
  .row.picked {
    background: var(--accent-soft);
  }
  .lib-cell {
    display: flex;
    align-items: center;
    gap: 9px;
    min-width: 0;
  }
  .lib-name {
    font-weight: 600;
    letter-spacing: -0.01em;
    color: var(--fg);
  }
  .pick-pill {
    font-size: 11px;
    font-weight: 600;
    padding: 2px 8px;
    border-radius: 999px;
    background: var(--accent);
    color: oklch(0.99 0.003 265);
    letter-spacing: -0.01em;
  }
  .prim {
    font-size: 13.5px;
    color: var(--fg-muted);
  }
  .size-cell {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 5px;
    font-size: 13.5px;
    font-weight: 500;
    color: var(--fg);
  }
  .bar {
    width: 72px;
    height: 4px;
    border-radius: 2px;
    background: var(--surface-2);
    overflow: hidden;
    display: block;
  }
  .bar i {
    display: block;
    height: 100%;
    background: var(--fg-subtle);
    border-radius: 2px;
  }
  .row.picked .bar i {
    background: var(--accent);
  }
  .lic {
    text-align: right;
    font-size: 12.5px;
    color: var(--fg-subtle);
  }
  .check-strip {
    padding: 18px 22px 20px;
    background: var(--stage);
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .check-top {
    display: flex;
    align-items: center;
    justify-content: space-between;
  }
  .pass-group {
    display: flex;
    align-items: center;
    gap: 10px;
  }
  .pass-badge {
    font-size: 11.5px;
    font-weight: 600;
    padding: 3px 9px;
    border-radius: 6px;
    background: var(--ok-soft);
    color: var(--ok);
    letter-spacing: 0.04em;
  }
  .check-fn {
    font-size: 13.5px;
    font-weight: 500;
    color: var(--fg);
  }
  .check-stats {
    font-size: 12.5px;
    color: var(--fg-muted);
  }
  .check-pills {
    display: flex;
    flex-wrap: nowrap;
    gap: 8px;
  }
  .check-pills span {
    font-size: 11.5px;
    color: var(--fg-muted);
    background: var(--surface);
    border: 1px solid var(--line);
    padding: 4px 9px;
    border-radius: 6px;
    white-space: nowrap;
  }
  `,
);

// -----------------------------------------------------------------------------
// 2. Design Playbook OG: apps/web/public/og-design.png
// -----------------------------------------------------------------------------
const DESIGN_OG_HTML = wrapHtml(
  `<div class="canvas">
    <div class="left">
      <div class="brand-row">
        ${MARK_SVG}
        <span class="wordmark">Kesai</span>
        <span class="route-crumb">/design</span>
      </div>
      <div class="hero-copy">
        <h1 class="headline">
          Design from<br />real products,<br /><span class="muted">not model defaults.</span>
        </h1>
        <p class="subcopy">
          Shipped references, measured components, and 65 automated checks for your coding agent.
        </p>
      </div>
      <div class="meta-foot">
        <span class="domain">kesai.dev/design</span>
        <span class="sep"></span>
        <span>65 checks</span>
        <span class="sep"></span>
        <span class="accent">Free MCP</span>
      </div>
    </div>

    <div class="right">
      <div class="compare-grid">
        <div class="card before">
          <div class="card-bar mono">
            <span class="tag bad">× Prompt only</span>
            <span class="score bad">4 fail</span>
          </div>
          <div class="card-body">
            <div class="slop-eyebrow mono">SUPPORT OVERVIEW</div>
            <div class="slop-title">Welcome back to your dashboard</div>
            <div class="slop-kpis">
              <div class="slop-kpi">
                <span class="k-lbl">Tickets</span>
                <span class="k-val">2,451</span>
                <span class="k-delta">+12%</span>
              </div>
              <div class="slop-kpi">
                <span class="k-lbl">Response</span>
                <span class="k-val">41m</span>
                <span class="k-delta">-4%</span>
              </div>
            </div>
            <div class="slop-box">
              <div class="slop-row"><span>● Priya S.</span><span>14 open · High</span></div>
              <div class="slop-row"><span>● Marcus T.</span><span>9 open · Normal</span></div>
              <div class="slop-row"><span>● Hannah L.</span><span>6 open · Low</span></div>
            </div>
          </div>
        </div>

        <div class="card after">
          <div class="card-bar mono">
            <span class="tag good">✓ With Kesai</span>
            <span class="score good">65/65 pass</span>
          </div>
          <div class="card-body">
            <div class="good-head">
              <div>
                <div class="good-title">Queue triage</div>
                <div class="good-sub">Priya is over SLA capacity</div>
              </div>
              <span class="cta-btn">Reassign</span>
            </div>
            <div class="good-hero">
              <div class="hero-metric">
                <span class="m-num mono">212</span>
                <span class="m-cap">open tickets</span>
                <span class="m-flag">31 over SLA</span>
              </div>
              <div class="hero-metric">
                <span class="m-num mono">41m</span>
                <span class="m-cap">median reply</span>
                <span class="m-ok">within target</span>
              </div>
            </div>
            <div class="good-list">
              <div class="g-row">
                <span class="g-name">Priya S.</span>
                <span class="g-bar"><i style="width:94%;background:var(--danger)"></i></span>
                <span class="g-num mono">14</span>
              </div>
              <div class="g-row">
                <span class="g-name">Marcus T.</span>
                <span class="g-bar"><i style="width:62%;background:var(--accent)"></i></span>
                <span class="g-num mono">9</span>
              </div>
              <div class="g-row">
                <span class="g-name">Hannah L.</span>
                <span class="g-bar"><i style="width:42%;background:var(--fg-subtle)"></i></span>
                <span class="g-num mono">6</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>`,
  /* css */ `
  .compare-grid {
    display: grid;
    grid-template-columns: 1fr 1.12fr;
    gap: 16px;
    align-items: stretch;
  }
  .card {
    background: var(--bg-raised);
    border: 1px solid var(--line);
    border-radius: 18px;
    overflow: hidden;
    display: flex;
    flex-direction: column;
  }
  .card.after {
    border-color: var(--line-strong);
    box-shadow: 0 24px 60px -24px oklch(0 0 0 / 80%);
  }
  .card-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 13px 16px;
    background: var(--stage);
    border-bottom: 1px solid var(--line);
    font-size: 11.5px;
    font-weight: 500;
  }
  .tag.bad, .score.bad { color: var(--danger); }
  .tag.good, .score.good { color: var(--ok); }
  .card-body {
    padding: 20px 18px 22px;
    display: flex;
    flex-direction: column;
    gap: 16px;
    flex: 1;
  }
  /* Prompt-only slop specimen (deliberately generic & boxed) */
  .card.before .card-body { opacity: 0.72; }
  .slop-eyebrow {
    font-size: 10px;
    letter-spacing: 0.14em;
    color: var(--fg-subtle);
  }
  .slop-title {
    font-size: 15px;
    font-weight: 600;
    color: var(--fg-muted);
    margin-top: -10px;
  }
  .slop-kpis {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 10px;
  }
  .slop-kpi {
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: 8px;
    padding: 11px;
    display: flex;
    flex-direction: column;
    gap: 3px;
  }
  .k-lbl { font-size: 11px; color: var(--fg-subtle); }
  .k-val { font-size: 20px; font-weight: 600; color: var(--fg-muted); }
  .k-delta { font-size: 11px; color: var(--fg-subtle); }
  .slop-box {
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: 8px;
    padding: 10px;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .slop-row {
    background: var(--bg-raised);
    border: 1px solid var(--line);
    border-radius: 6px;
    padding: 9px 10px;
    font-size: 12px;
    color: var(--fg-subtle);
    display: flex;
    justify-content: space-between;
  }
  /* Kesai crafted specimen */
  .good-head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 10px;
  }
  .good-title {
    font-size: 17px;
    font-weight: 600;
    letter-spacing: -0.025em;
    color: var(--fg);
  }
  .good-sub {
    font-size: 12.5px;
    color: var(--fg-subtle);
    margin-top: 2px;
  }
  .cta-btn {
    font-size: 12px;
    font-weight: 600;
    padding: 6px 12px;
    border-radius: 999px;
    background: var(--accent);
    color: oklch(0.99 0.003 265);
    white-space: nowrap;
  }
  .good-hero {
    display: grid;
    grid-template-columns: 1.2fr 1fr;
    gap: 14px;
    padding: 14px 0;
    border-top: 1px solid var(--line);
    border-bottom: 1px solid var(--line);
  }
  .hero-metric {
    display: flex;
    flex-direction: column;
    gap: 3px;
  }
  .m-num {
    font-size: 30px;
    font-weight: 600;
    letter-spacing: -0.03em;
    line-height: 1;
    color: var(--fg);
  }
  .m-cap {
    font-size: 12px;
    color: var(--fg-subtle);
  }
  .m-flag {
    font-size: 11.5px;
    font-weight: 600;
    color: var(--danger);
  }
  .m-ok {
    font-size: 11.5px;
    font-weight: 500;
    color: var(--ok);
  }
  .good-list {
    display: flex;
    flex-direction: column;
    gap: 13px;
    padding-top: 2px;
  }
  .g-row {
    display: grid;
    grid-template-columns: 74px 1fr 26px;
    align-items: center;
    gap: 10px;
    font-size: 13px;
  }
  .g-name { color: var(--fg-muted); font-weight: 500; }
  .g-bar {
    height: 6px;
    border-radius: 3px;
    background: var(--surface-2);
    overflow: hidden;
    display: block;
  }
  .g-bar i {
    display: block;
    height: 100%;
    border-radius: 3px;
  }
  .g-num {
    text-align: right;
    font-size: 13px;
    font-weight: 600;
    color: var(--fg);
  }
  `,
);

// -----------------------------------------------------------------------------
// 3. Tells Catalogue OG: apps/web/public/og-tells.png
// -----------------------------------------------------------------------------
const TELLS_OG_HTML = wrapHtml(
  `<div class="canvas">
    <div class="left">
      <div class="brand-row">
        ${MARK_SVG}
        <span class="wordmark">Kesai</span>
        <span class="route-crumb">/design/tells</span>
      </div>
      <div class="hero-copy">
        <h1 class="headline">
          30 tells of<br /><span class="muted">AI-generated UI.</span>
        </h1>
        <p class="subcopy">
          Each drawn live as the AI default and as the fix — with clear rules and automated checks.
        </p>
      </div>
      <div class="meta-foot">
        <span class="domain">kesai.dev/design/tells</span>
        <span class="sep"></span>
        <span>30 tells</span>
        <span class="sep"></span>
        <span class="accent">65 checks</span>
      </div>
    </div>

    <div class="right">
      <div class="stack">
        <div class="specimen bad-spec">
          <div class="spec-bar mono">
            <span class="bad">× AI default</span>
            <span class="tell-tags">status-dots · dot-separators · nested-frames</span>
          </div>
          <div class="spec-body">
            <div class="nested-outer">
              <div class="nested-title">Monitors</div>
              <div class="slop-item">
                <span class="left-s"><i class="dot g"></i>checkout-api</span>
                <span class="right-s mono">142 ms · 1m ago</span>
              </div>
              <div class="slop-item">
                <span class="left-s"><i class="dot r"></i>search</span>
                <span class="right-s mono">Timeout · 1m ago</span>
              </div>
              <div class="slop-item">
                <span class="left-s"><i class="dot g"></i>webhooks</span>
                <span class="right-s mono">88 ms · 1m ago</span>
              </div>
            </div>
          </div>
        </div>

        <div class="specimen good-spec">
          <div class="spec-bar mono">
            <span class="good">✓ Fixed</span>
            <span class="tell-tags ok-t">single surface, text status, tabular</span>
          </div>
          <div class="spec-body">
            <div class="clean-head">
              <span class="clean-title">Monitors</span>
              <span class="clean-sub">Checked every minute</span>
            </div>
            <div class="clean-table">
              <div class="c-row">
                <span class="c-name">checkout-api</span>
                <span class="c-status up">Up</span>
                <span class="c-lat mono">142 ms</span>
                <span class="c-age mono">1m ago</span>
              </div>
              <div class="c-row">
                <span class="c-name">search</span>
                <span class="c-status down">Down</span>
                <span class="c-lat mono down-t">Timeout</span>
                <span class="c-age mono">1m ago</span>
              </div>
              <div class="c-row">
                <span class="c-name">webhooks</span>
                <span class="c-status up">Up</span>
                <span class="c-lat mono">88 ms</span>
                <span class="c-age mono">1m ago</span>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>`,
  /* css */ `
  .stack {
    display: flex;
    flex-direction: column;
    gap: 18px;
  }
  .specimen {
    background: var(--bg-raised);
    border: 1px solid var(--line);
    border-radius: 18px;
    overflow: hidden;
  }
  .good-spec {
    border-color: var(--line-strong);
    box-shadow: 0 24px 56px -24px oklch(0 0 0 / 80%);
  }
  .spec-bar {
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 11px 18px;
    background: var(--stage);
    border-bottom: 1px solid var(--line);
    font-size: 12px;
    font-weight: 500;
  }
  .bad { color: var(--danger); }
  .good { color: var(--ok); }
  .tell-tags {
    font-size: 11px;
    color: var(--fg-subtle);
  }
  .tell-tags.ok-t { color: var(--fg-muted); }
  .spec-body {
    padding: 16px 18px 18px;
  }
  /* Slop specimen */
  .bad-spec .spec-body { opacity: 0.78; }
  .nested-outer {
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: 10px;
    padding: 12px 14px;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .nested-title {
    font-size: 13px;
    font-weight: 600;
    color: var(--fg-muted);
    margin-bottom: 2px;
  }
  .slop-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    background: var(--bg-raised);
    border: 1px solid var(--line);
    border-radius: 7px;
    padding: 8px 12px;
    font-size: 13px;
  }
  .left-s {
    display: flex;
    align-items: center;
    gap: 9px;
    color: var(--fg-muted);
  }
  .dot {
    width: 8px;
    height: 8px;
    border-radius: 999px;
    display: inline-block;
  }
  .dot.g { background: var(--ok); box-shadow: 0 0 8px var(--ok); }
  .dot.r { background: var(--danger); box-shadow: 0 0 8px var(--danger); }
  .right-s {
    font-size: 12px;
    color: var(--fg-subtle);
  }
  /* Fixed specimen */
  .clean-head {
    display: flex;
    align-items: baseline;
    justify-content: space-between;
    margin-bottom: 12px;
  }
  .clean-title {
    font-size: 16px;
    font-weight: 600;
    letter-spacing: -0.02em;
    color: var(--fg);
  }
  .clean-sub {
    font-size: 12.5px;
    color: var(--fg-subtle);
  }
  .clean-table {
    display: flex;
    flex-direction: column;
  }
  .c-row {
    display: grid;
    grid-template-columns: 1.45fr 0.75fr 0.9fr 0.7fr;
    align-items: center;
    padding: 10px 0;
    border-top: 1px solid var(--line);
    font-size: 14px;
  }
  .c-name { font-weight: 500; color: var(--fg); }
  .c-status { font-size: 12.5px; font-weight: 600; width: fit-content; }
  .c-status.up { color: var(--fg-muted); font-weight: 500; }
  .c-status.down {
    color: var(--danger);
    background: var(--danger-soft);
    padding: 2px 8px;
    border-radius: 6px;
  }
  .c-lat { text-align: right; font-size: 13px; color: var(--fg-muted); }
  .c-lat.down-t { color: var(--danger); font-weight: 500; }
  .c-age { text-align: right; font-size: 12.5px; color: var(--fg-subtle); }
  `,
);

const CARDS = [
  { file: "og.png", html: MAIN_OG_HTML },
  { file: "og-design.png", html: DESIGN_OG_HTML },
  { file: "og-tells.png", html: TELLS_OG_HTML },
];

async function main() {
  const pw = loadPlaywright();
  const browser = await pw.chromium.launch({ headless: true });
  try {
    const context = await browser.newContext({
      viewport: { width: 1200, height: 630 },
      deviceScaleFactor: 1,
    });
    const page = await context.newPage();

    for (const card of CARDS) {
      await page.setContent(card.html, { waitUntil: "load" });
      await page.evaluate(() => document.fonts.ready);
      const outPath = path.join(PUBLIC_DIR, card.file);
      await page.screenshot({ path: outPath, type: "png" });
      const sizeKb = (statSync(outPath).size / 1024).toFixed(1);
      console.log(`Generated ${path.relative(REPO_ROOT, outPath)} (${sizeKb} KB)`);
    }
    await context.close();
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
