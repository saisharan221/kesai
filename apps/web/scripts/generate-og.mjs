#!/usr/bin/env node
/**
 * Reproducible Open Graph image generator for Kesai (`1200×630` PNGs).
 *
 * Designed and verified with Kesai MCP (`get_design_playbook` overhaul + `find_references` +
 * `check_design` v3.7):
 * - References: `plausible/landing` (hero proof & filled cobalt CTA), `vercel-geist/introduction`
 *   (near-monochrome dark surfaces & 1px hairlines), `huggingface/dataset-viewer` (right-aligned
 *   tabular numeric columns & compact bars).
 * - Strict 5-step type scale: 13 / 16 / 20 / 26 / 52 px (zero sub-12px text).
 * - Strict 4px/8px spacing scale: 4 / 8 / 12 / 16 / 20 / 24 / 40 / 48 px.
 * - Zero background grids, zero glow blobs, zero dot separators, zero clipped edges.
 *
 * Usage:
 *   node apps/web/scripts/generate-og.mjs
 *   KESAI_TOKEN="$(kesai-token)" node apps/web/scripts/generate-og.mjs --audit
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
  --accent-fg: oklch(0.99 0.003 265);
  --accent-ink: oklch(0.79 0.115 258);
  --accent-soft: oklch(0.565 0.215 265 / 16%);
  --ok: oklch(0.8 0.15 155);
  --ok-soft: oklch(0.8 0.15 155 / 14%);
  --danger: oklch(0.69 0.19 25);
  --danger-soft: oklch(0.69 0.19 25 / 14%);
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
  font-size: 16px;
  line-height: 1.5;
  -webkit-font-smoothing: antialiased;
  text-rendering: optimizeLegibility;
}

/* Type scale (5 strict roles): 13 / 16 / 20 / 26 / 52 px */
/* Spacing scale (4px grid): 4 / 8 / 12 / 16 / 20 / 24 / 40 / 48 px */

.canvas {
  width: 1200px;
  height: 630px;
  display: grid;
  grid-template-columns: 484px 1fr;
  gap: 40px;
  padding: 48px;
  background: var(--bg);
}

.left {
  display: flex;
  flex-direction: column;
  justify-content: space-between;
  min-width: 0;
}

.brand-row {
  display: flex;
  align-items: center;
  gap: 12px;
}

.wordmark {
  font-size: 26px;
  font-weight: 600;
  letter-spacing: -0.03em;
  color: var(--fg);
  line-height: 1.1;
}

.route-crumb {
  font-size: 16px;
  font-weight: 500;
  color: var(--fg-subtle);
  padding-left: 12px;
  border-left: 1px solid var(--line-strong);
  line-height: 1.2;
}

.hero-copy {
  display: flex;
  flex-direction: column;
  gap: 20px;
}

.headline {
  font-size: 52px;
  font-weight: 600;
  line-height: 1.04;
  letter-spacing: -0.04em;
  color: var(--fg);
}

.subcopy {
  font-size: 20px;
  font-weight: 400;
  line-height: 1.45;
  color: var(--fg-muted);
}

.action-row {
  display: flex;
  align-items: center;
  gap: 16px;
}

.primary-cta {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 12px 20px;
  border-radius: 999px;
  background: var(--accent);
  color: var(--accent-fg);
  font-size: 16px;
  font-weight: 600;
  line-height: 1.2;
  text-decoration: none;
  border: none;
}

.secondary-note {
  font-size: 16px;
  font-weight: 500;
  color: var(--fg-subtle);
}

.right {
  display: flex;
  flex-direction: column;
  justify-content: center;
  min-width: 0;
}

code, .tabular {
  font-family: var(--font-mono);
  font-variant-numeric: tabular-nums;
}
`;

const MARK_SVG = `<svg width="28" height="28" viewBox="0 0 24 24" aria-hidden="true">
  <rect x="2" y="3" width="9" height="18" rx="4.5" fill="oklch(0.97 0.004 268)" />
  <rect x="13" y="3" width="9" height="18" rx="4.5" fill="oklch(0.565 0.215 265)" />
</svg>`;

function wrapHtml(title, body, extraCss = "") {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>${title}</title>
<style>${BASE_CSS}\n${extraCss}</style>
</head>
<body>${body}</body>
</html>`;
}

// -----------------------------------------------------------------------------
// 1. Primary OG: apps/web/public/og.png
// -----------------------------------------------------------------------------
const MAIN_OG_HTML = wrapHtml(
  "Kesai — Measured UI components & anti-slop MCP",
  `<main class="canvas">
    <section class="left">
      <div class="brand-row">
        ${MARK_SVG}
        <span class="wordmark">Kesai</span>
      </div>
      <div class="hero-copy">
        <h1 class="headline">
          Ship UI that<br />doesn’t look like<br />everyone else’s.
        </h1>
        <p class="subcopy">
          Measured open-source components, real product references, and 65 checks via MCP.
        </p>
      </div>
      <div class="action-row">
        <a class="primary-cta" href="https://kesai.dev">Start comparing</a>
        <span class="secondary-note">kesai.dev / Free MCP</span>
      </div>
    </section>

    <section class="right">
      <div class="panel">
        <header class="panel-top">
          <code class="cmd-line"><span class="cmd-fn">compare_components</span>(<span class="cmd-arg">"date-picker"</span>)</code>
          <span class="count-tag">4 measured</span>
        </header>

        <div class="cmp-table" role="table" aria-label="Measured date picker components">
          <div class="cmp-head" role="row">
            <span role="columnheader">Library</span>
            <span role="columnheader">Primitive</span>
            <span role="columnheader" class="num">Gzip</span>
            <span role="columnheader" class="num">Licence</span>
          </div>
          <div class="cmp-row picked" role="row">
            <div class="lib-cell" role="cell">
              <span class="lib-name">React Aria</span>
              <span class="pick-pill">Picked</span>
            </div>
            <span class="prim" role="cell">React Aria</span>
            <div class="size-cell" role="cell">
              <span class="tabular">14.2 KB</span>
              <span class="bar"><i style="width:45%"></i></span>
            </div>
            <span class="lic" role="cell">Apache-2.0</span>
          </div>
          <div class="cmp-row" role="row">
            <span class="lib-name" role="cell">Base UI</span>
            <span class="prim" role="cell">Base UI</span>
            <div class="size-cell" role="cell">
              <span class="tabular">16.4 KB</span>
              <span class="bar"><i style="width:52%"></i></span>
            </div>
            <span class="lic" role="cell">MIT</span>
          </div>
          <div class="cmp-row" role="row">
            <span class="lib-name" role="cell">Radix Themes</span>
            <span class="prim" role="cell">Radix</span>
            <div class="size-cell" role="cell">
              <span class="tabular">22.8 KB</span>
              <span class="bar"><i style="width:72%"></i></span>
            </div>
            <span class="lic" role="cell">MIT</span>
          </div>
          <div class="cmp-row" role="row">
            <span class="lib-name" role="cell">Mantine</span>
            <span class="prim" role="cell">Own</span>
            <div class="size-cell" role="cell">
              <span class="tabular">31.5 KB</span>
              <span class="bar"><i style="width:100%"></i></span>
            </div>
            <span class="lic" role="cell">MIT</span>
          </div>
        </div>

        <footer class="check-strip">
          <div class="check-top">
            <div class="pass-group">
              <span class="pass-badge">Pass</span>
              <code class="check-fn">check_design</code>
            </div>
            <span class="check-stats tabular">0 fail, 0 warn, 65 checks</span>
          </div>
          <div class="check-tags">
            <span>Contrast</span>
            <span>Hierarchy</span>
            <span>Shape system</span>
            <span>Tabular numbers</span>
          </div>
        </footer>
      </div>
    </section>
  </main>`,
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
    padding: 16px 24px;
    border-bottom: 1px solid var(--line);
  }
  .cmd-line {
    font-size: 16px;
    font-weight: 500;
    color: var(--fg-subtle);
  }
  .cmd-fn { color: var(--fg); }
  .cmd-arg { color: var(--accent-ink); }
  .count-tag {
    font-size: 13px;
    font-weight: 500;
    color: var(--fg-subtle);
  }
  .cmp-table {
    padding: 8px 12px 0;
    display: flex;
    flex-direction: column;
  }
  .cmp-head, .cmp-row {
    display: grid;
    grid-template-columns: 1.65fr 0.95fr 0.95fr 0.9fr;
    align-items: center;
    padding: 12px;
  }
  .cmp-head {
    font-size: 13px;
    font-weight: 500;
    color: var(--fg-subtle);
  }
  .cmp-head .num { text-align: right; }
  .cmp-row {
    font-size: 16px;
    padding: 16px 12px;
    border-top: 1px solid var(--line);
  }
  .cmp-row.picked {
    background: var(--accent-soft);
    border-radius: 12px;
    border-top-color: transparent;
  }
  .cmp-row.picked + .cmp-row {
    border-top-color: transparent;
  }
  .lib-cell {
    display: flex;
    align-items: center;
    gap: 8px;
  }
  .lib-name {
    font-weight: 600;
    color: var(--fg);
    white-space: nowrap;
  }
  .pick-pill {
    font-size: 13px;
    font-weight: 600;
    padding: 4px 12px;
    border-radius: 999px;
    background: var(--accent);
    color: var(--accent-fg);
    line-height: 1.1;
  }
  .prim {
    font-size: 16px;
    color: var(--fg-muted);
    white-space: nowrap;
  }
  .size-cell {
    display: flex;
    flex-direction: column;
    align-items: flex-end;
    gap: 4px;
    font-size: 16px;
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
  .cmp-row.picked .bar i {
    background: var(--accent);
  }
  .lic {
    text-align: right;
    font-size: 13px;
    color: var(--fg-subtle);
    white-space: nowrap;
  }
  .check-strip {
    margin: 12px;
    padding: 12px 16px;
    background: var(--stage);
    border-radius: 12px;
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
    gap: 12px;
  }
  .pass-badge {
    font-size: 13px;
    font-weight: 600;
    padding: 4px 12px;
    border-radius: 999px;
    background: var(--ok-soft);
    color: var(--ok);
    line-height: 1.1;
  }
  .check-fn {
    font-size: 16px;
    font-weight: 500;
    color: var(--fg);
  }
  .check-stats {
    font-size: 13px;
    color: var(--fg-muted);
  }
  .check-tags {
    display: flex;
    gap: 16px;
    font-size: 13px;
    font-weight: 500;
    color: var(--fg-subtle);
  }
  `,
);

// -----------------------------------------------------------------------------
// 2. Design Playbook OG: apps/web/public/og-design.png
// -----------------------------------------------------------------------------
const DESIGN_OG_HTML = wrapHtml(
  "Kesai Design — Real product references & 65 checks",
  `<main class="canvas">
    <section class="left">
      <div class="brand-row">
        ${MARK_SVG}
        <span class="wordmark">Kesai</span>
        <span class="route-crumb">/design</span>
      </div>
      <div class="hero-copy">
        <h1 class="headline">
          Design from<br />real products,<br />not model defaults.
        </h1>
        <p class="subcopy">
          Shipped references, measured components, and 65 automated checks for your coding agent.
        </p>
      </div>
      <div class="action-row">
        <a class="primary-cta" href="https://kesai.dev/design">Connect MCP</a>
        <span class="secondary-note">kesai.dev/design</span>
      </div>
    </section>

    <section class="right">
      <div class="compare-grid">
        <article class="card before" data-kesai-ignore="true">
          <header class="card-bar">
            <span class="tag bad">Prompt only</span>
            <span class="score bad tabular">4 fail</span>
          </header>
          <div class="card-body">
            <div class="slop-title">Support overview</div>
            <div class="slop-kpis">
              <div class="slop-kpi">
                <span class="k-lbl">Tickets</span>
                <span class="k-val tabular">2,451</span>
                <span class="k-delta">+12%</span>
              </div>
              <div class="slop-kpi">
                <span class="k-lbl">Reply</span>
                <span class="k-val tabular">41m</span>
                <span class="k-delta">-4%</span>
              </div>
            </div>
            <div class="slop-box">
              <div class="slop-row"><span>● Priya S.</span><span>14 open</span></div>
              <div class="slop-row"><span>● Marcus T.</span><span>9 open</span></div>
              <div class="slop-row"><span>● Hannah L.</span><span>6 open</span></div>
            </div>
          </div>
        </article>

        <article class="card after">
          <header class="card-bar">
            <span class="tag good">With Kesai</span>
            <span class="score good tabular">65/65 pass</span>
          </header>
          <div class="card-body">
            <div class="good-head">
              <div>
                <h2 class="good-title">Queue triage</h2>
                <p class="good-sub">Priya is over SLA capacity</p>
              </div>
              <button type="button" class="mini-cta">Reassign</button>
            </div>
            <div class="good-hero">
              <div class="hero-metric">
                <span class="m-num tabular">212</span>
                <span class="m-cap">open tickets</span>
                <span class="m-flag">31 over SLA</span>
              </div>
              <div class="hero-metric">
                <span class="m-num tabular">41m</span>
                <span class="m-cap">median reply</span>
                <span class="m-ok">within target</span>
              </div>
            </div>
            <div class="good-list">
              <div class="g-row">
                <span class="g-name">Priya S.</span>
                <span class="g-bar"><i style="width:94%;background:var(--danger)"></i></span>
                <span class="g-num tabular">14</span>
              </div>
              <div class="g-row">
                <span class="g-name">Marcus T.</span>
                <span class="g-bar"><i style="width:62%;background:var(--accent)"></i></span>
                <span class="g-num tabular">9</span>
              </div>
              <div class="g-row">
                <span class="g-name">Hannah L.</span>
                <span class="g-bar"><i style="width:42%;background:var(--fg-subtle)"></i></span>
                <span class="g-num tabular">6</span>
              </div>
            </div>
          </div>
        </article>
      </div>
    </section>
  </main>`,
  /* css */ `
  .compare-grid {
    display: grid;
    grid-template-columns: 1fr 1.18fr;
    gap: 16px;
    align-items: stretch;
  }
  .card {
    background: var(--bg-raised);
    border: 1px solid var(--line);
    border-radius: 20px;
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
    padding: 12px 16px;
    background: var(--stage);
    border-bottom: 1px solid var(--line);
    font-size: 13px;
    font-weight: 600;
  }
  .tag.bad, .score.bad { color: var(--danger); }
  .tag.good, .score.good { color: var(--ok); }
  .card-body {
    padding: 20px 16px;
    display: flex;
    flex-direction: column;
    gap: 16px;
    flex: 1;
  }
  /* Prompt-only slop specimen */
  .card.before .card-body { opacity: 0.7; }
  .slop-title {
    font-size: 16px;
    font-weight: 600;
    color: var(--fg-muted);
  }
  .slop-kpis {
    display: grid;
    grid-template-columns: 1fr 1fr;
    gap: 8px;
  }
  .slop-kpi {
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: 8px;
    padding: 12px;
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .k-lbl { font-size: 13px; color: var(--fg-subtle); }
  .k-val { font-size: 20px; font-weight: 600; color: var(--fg-muted); line-height: 1.1; }
  .k-delta { font-size: 13px; color: var(--fg-subtle); }
  .slop-box {
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: 8px;
    padding: 8px;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .slop-row {
    background: var(--bg-raised);
    border: 1px solid var(--line);
    border-radius: 8px;
    padding: 8px 12px;
    font-size: 13px;
    color: var(--fg-subtle);
    display: flex;
    justify-content: space-between;
  }
  /* Kesai crafted specimen */
  .good-head {
    display: flex;
    align-items: flex-start;
    justify-content: space-between;
    gap: 12px;
  }
  .good-title {
    font-size: 20px;
    font-weight: 600;
    letter-spacing: -0.02em;
    color: var(--fg);
    line-height: 1.2;
  }
  .good-sub {
    font-size: 13px;
    color: var(--fg-subtle);
    margin-top: 4px;
  }
  .mini-cta {
    font-family: var(--font-sans);
    font-size: 13px;
    font-weight: 600;
    padding: 8px 16px;
    border-radius: 999px;
    background: var(--surface-2);
    color: var(--fg);
    border: 1px solid var(--line-strong);
    white-space: nowrap;
    line-height: 1.1;
  }
  .good-hero {
    display: grid;
    grid-template-columns: 1.15fr 1fr;
    gap: 16px;
    padding: 16px 0;
    border-top: 1px solid var(--line);
    border-bottom: 1px solid var(--line);
  }
  .hero-metric {
    display: flex;
    flex-direction: column;
    gap: 4px;
  }
  .m-num {
    font-size: 26px;
    font-weight: 600;
    letter-spacing: -0.03em;
    line-height: 1.1;
    color: var(--fg);
  }
  .m-cap {
    font-size: 13px;
    color: var(--fg-subtle);
  }
  .m-flag {
    font-size: 13px;
    font-weight: 600;
    color: var(--danger);
  }
  .m-ok {
    font-size: 13px;
    font-weight: 500;
    color: var(--ok);
  }
  .good-list {
    display: flex;
    flex-direction: column;
    gap: 12px;
  }
  .g-row {
    display: grid;
    grid-template-columns: 80px 1fr 24px;
    align-items: center;
    gap: 12px;
    font-size: 13px;
  }
  .g-name { color: var(--fg-muted); font-weight: 500; }
  .g-bar {
    height: 8px;
    border-radius: 4px;
    background: var(--surface-2);
    overflow: hidden;
    display: block;
  }
  .g-bar i {
    display: block;
    height: 100%;
    border-radius: 4px;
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
  "30 tells of AI-generated UI — Kesai",
  `<main class="canvas">
    <section class="left">
      <div class="brand-row">
        ${MARK_SVG}
        <span class="wordmark">Kesai</span>
        <span class="route-crumb">/design/tells</span>
      </div>
      <div class="hero-copy">
        <h1 class="headline">
          30 tells of<br />AI-generated UI.
        </h1>
        <p class="subcopy">
          Each drawn live as the AI default and as the fix, with rules and automated checks.
        </p>
      </div>
      <div class="action-row">
        <a class="primary-cta" href="https://kesai.dev/design/tells">Browse 30 tells</a>
        <span class="secondary-note">65 checks</span>
      </div>
    </section>

    <section class="right">
      <div class="stack">
        <article class="specimen bad-spec" data-kesai-ignore="true">
          <header class="spec-bar">
            <span class="bad">AI default</span>
            <span class="tell-tags">status-dots, nested-frames, dot-separators</span>
          </header>
          <div class="spec-body">
            <div class="nested-outer">
              <div class="nested-title">Monitors</div>
              <div class="slop-item">
                <span class="left-s"><i class="dot g"></i>checkout-api</span>
                <span class="right-s tabular">142 ms · 1m ago</span>
              </div>
              <div class="slop-item">
                <span class="left-s"><i class="dot r"></i>search</span>
                <span class="right-s tabular">Timeout · 1m ago</span>
              </div>
              <div class="slop-item">
                <span class="left-s"><i class="dot g"></i>webhooks</span>
                <span class="right-s tabular">88 ms · 1m ago</span>
              </div>
            </div>
          </div>
        </article>

        <article class="specimen good-spec">
          <header class="spec-bar">
            <span class="good">Fixed</span>
            <span class="tell-tags ok-t">Single surface, text status, tabular columns</span>
          </header>
          <div class="spec-body">
            <div class="clean-head">
              <h2 class="clean-title">Monitors</h2>
              <span class="clean-sub">Checked every minute</span>
            </div>
            <table class="clean-table" aria-label="Service monitors">
              <tbody>
                <tr>
                  <td class="c-name">checkout-api</td>
                  <td><span class="c-status up">Up</span></td>
                  <td class="c-lat tabular">142 ms</td>
                  <td class="c-age tabular">1m ago</td>
                </tr>
                <tr>
                  <td class="c-name">search</td>
                  <td><span class="c-status down">Down</span></td>
                  <td class="c-lat tabular down-t">Timeout</td>
                  <td class="c-age tabular">1m ago</td>
                </tr>
                <tr>
                  <td class="c-name">webhooks</td>
                  <td><span class="c-status up">Up</span></td>
                  <td class="c-lat tabular">88 ms</td>
                  <td class="c-age tabular">1m ago</td>
                </tr>
              </tbody>
            </table>
          </div>
        </article>
      </div>
    </section>
  </main>`,
  /* css */ `
  .stack {
    display: flex;
    flex-direction: column;
    gap: 16px;
  }
  .specimen {
    background: var(--bg-raised);
    border: 1px solid var(--line);
    border-radius: 20px;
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
    padding: 12px 20px;
    background: var(--stage);
    border-bottom: 1px solid var(--line);
    font-size: 13px;
    font-weight: 600;
  }
  .bad { color: var(--danger); }
  .good { color: var(--ok); }
  .tell-tags {
    font-size: 13px;
    font-weight: 400;
    color: var(--fg-subtle);
  }
  .tell-tags.ok-t { color: var(--fg-muted); }
  .spec-body {
    padding: 16px 20px;
  }
  /* Slop specimen */
  .bad-spec .spec-body { opacity: 0.76; }
  .nested-outer {
    background: var(--surface);
    border: 1px solid var(--line);
    border-radius: 12px;
    padding: 12px;
    display: flex;
    flex-direction: column;
    gap: 8px;
  }
  .nested-title {
    font-size: 13px;
    font-weight: 600;
    color: var(--fg-muted);
  }
  .slop-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    background: var(--bg-raised);
    border: 1px solid var(--line);
    border-radius: 8px;
    padding: 8px 12px;
    font-size: 13px;
  }
  .left-s {
    display: flex;
    align-items: center;
    gap: 8px;
    color: var(--fg-muted);
  }
  .dot {
    width: 8px;
    height: 8px;
    border-radius: 999px;
    display: inline-block;
  }
  .dot.g { background: var(--ok); }
  .dot.r { background: var(--danger); }
  .right-s {
    font-size: 13px;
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
    font-size: 20px;
    font-weight: 600;
    letter-spacing: -0.02em;
    color: var(--fg);
  }
  .clean-sub {
    font-size: 13px;
    color: var(--fg-subtle);
  }
  .clean-table {
    width: 100%;
    border-collapse: collapse;
  }
  .clean-table td {
    padding: 8px 0;
    border-top: 1px solid var(--line);
    font-size: 16px;
    vertical-align: middle;
  }
  .c-name { font-weight: 500; color: var(--fg); width: 42%; }
  .c-status { font-size: 13px; font-weight: 600; display: inline-block; }
  .c-status.up { color: var(--fg-muted); font-weight: 500; }
  .c-status.down {
    color: var(--danger);
    background: var(--danger-soft);
    padding: 4px 12px;
    border-radius: 999px;
    line-height: 1.1;
  }
  .c-lat { text-align: right; font-size: 13px; color: var(--fg-muted); width: 22%; }
  .c-lat.down-t { color: var(--danger); font-weight: 500; }
  .c-age { text-align: right; font-size: 13px; color: var(--fg-subtle); width: 16%; }
  `,
);

const CARDS = [
  { file: "og.png", html: MAIN_OG_HTML },
  { file: "og-design.png", html: DESIGN_OG_HTML },
  { file: "og-tells.png", html: TELLS_OG_HTML },
];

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

    for (const card of CARDS) {
      await page.setContent(card.html, { waitUntil: "load" });
      await page.evaluate(() => document.fonts.ready);
      const outPath = path.join(PUBLIC_DIR, card.file);
      await page.screenshot({ path: outPath, type: "png" });
      const sizeKb = (statSync(outPath).size / 1024).toFixed(1);
      console.log(`Generated ${path.relative(REPO_ROOT, outPath)} (${sizeKb} KB)`);
      if (auditScript) {
        const raw = await page.evaluate(auditScript);
        audits.push({ file: card.file, raw: typeof raw === "string" ? raw : JSON.stringify(raw) });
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
