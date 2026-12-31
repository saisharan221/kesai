/**
 * Prints what is on the papers of the home page (components/home/papers). Writes
 *
 *   public/media/home/receipt-*.webp    the papers a part comes with, from its record
 *   public/media/home/compare/*.webp    the pages of the pads: one component, as a library draws it,
 *                                       photographed from its live preview
 *
 *   bun run apps/web/scripts/paper-prints.ts [receipts|pads|<component>]
 */
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import type { Browser } from "playwright";
import { DRAWN, PAGE, PARTS } from "../src/components/home/compare/parts.ts";
import { LICENCE, PAPERS, type Papers, RECEIPT_W } from "../src/components/home/papers/papers.ts";

const root = fileURLToPath(new URL("../../../", import.meta.url));
const { chromium } = createRequire(`${root}tools/kits/package.json`)("playwright");
const sharp = createRequire(`${root}tools/sites/package.json`)("sharp");
const only = process.argv[2];
const out = `${root}apps/web/public/media/home/`;
const SCALE = 2;
const PREVIEWS = "https://previews.kesai.dev";

const font = (pack: string) =>
  `url(data:font/woff2;base64,${readFileSync(
    `${root}apps/web/node_modules/@fontsource-variable/${pack}/files/${pack}-latin-wght-normal.woff2`,
  ).toString("base64")}) format("woff2")`;
const STYLE = `
  @font-face { font-family: Manrope; font-weight: 200 800; src: ${font("manrope")}; }
  @font-face { font-family: Mono; font-weight: 100 900; src: ${font("geist-mono")}; }
  * { box-sizing: border-box; margin: 0; }
  html { background: transparent; color: #12141c; -webkit-font-smoothing: antialiased; }
`;

/* ---------- The papers of a part ---------- */
/** Widths of the bars and the gaps between them, for each value (Code 128, set B). */
const BARS =
  "212222 222122 222221 121223 121322 131222 122213 122312 132212 221213 221312 231212 112232 122132 122231 113222 123122 123221 223211 221132 221231 213212 223112 312131 311222 321122 321221 312212 322112 322211 212123 212321 232121 111323 131123 131321 112313 132113 132311 211313 231113 231311 112133 112331 132131 113123 113321 133121 313121 211331 231131 213113 213311 213131 311123 311321 331121 312113 312311 332111 314111 221411 431111 111224 111422 121124 121421 141122 141221 112214 112412 122114 122411 142112 142211 241211 221114 413111 241112 134111 111242 121142 121241 114212 124112 124211 411212 421112 421211 212141 214121 412121 111143 111341 131141 114113 114311 411113 411311 113141 114131 311141 411131 211412 211214 211232 2331112".split(
    " ",
  );
function bars(text: string, w: number, h: number) {
  const values = [...text].map((c) => c.charCodeAt(0) - 32);
  const sum = values.reduce((all, v, i) => all + v * (i + 1), 104) % 103;
  const widths = [104, ...values, sum, 106].flatMap((v) => [...(BARS[v] as string)].map(Number));
  const unit = w / widths.reduce((a, b) => a + b, 0);
  let x = 0;
  const lines = widths.map((n, i) => {
    const bar = i % 2 ? "" : `<rect x="${x * unit}" width="${n * unit}" height="${h}"/>`;
    x += n;
    return bar;
  });
  return `<svg width="${w}" height="${h}" fill="#12141c">${lines.join("")}</svg>`;
}

/** Torn off against a row of teeth, above and below. */
const teeth = (w: number) => {
  const [wide, high, n] = [8, 5, w / 8];
  const row = (y: string) =>
    Array.from(
      { length: n * 2 + 1 },
      (_, i) => `${(i * wide) / 2}px calc(${y} ${i % 2 ? 0 : high}px)`,
    );
  return `polygon(${[...row("0% +"), ...row("100% -").reverse()].join(",")})`;
};

const receipt = ({ name, product, code, own, fixed, checksum }: Papers) => `
  <style>${STYLE}
    .paper { width: ${RECEIPT_W}px; padding: 56px 28px 122px; background: #fff; clip-path: ${teeth(RECEIPT_W)};
      font: 450 13px/24px Mono; letter-spacing: -0.01em; }
    .kesai { display: flex; align-items: center; gap: 8px; font: 600 15px/20px Manrope; letter-spacing: -0.02em; }
    h1 { margin-top: 26px; font: 500 28px/32px Manrope; letter-spacing: -0.035em; }
    .from { margin-top: 2px; color: #5a6072; }
    dl { margin-top: 20px; } dl div { display: flex; justify-content: space-between; }
    dt { color: #5a6072; } dd { font-weight: 550; }
    ul { padding: 0; list-style: none; }
    svg { display: block; } .bars { margin-top: 24px; }
    .sum { display: flex; justify-content: space-between; margin-top: 6px; color: #5a6072; line-height: 18px; }
  </style>
  <div class="paper">
    <div class="kesai"><svg width="18" height="18" viewBox="0 0 24 24"><rect x="2" y="3" width="9" height="18" rx="4.5" fill="#12141c"/><rect x="13" y="3" width="9" height="18" rx="4.5" fill="#2f5bea"/></svg>Kesai</div>
    <h1>${name}</h1>
    <p class="from">${own ? "From" : "Modelled on"} ${product}</p>
    <dl>
      <div><dt>Licence</dt><dd>${LICENCE}</dd></div>
      <div><dt>Code</dt><dd>${code}</dd></div>
      ${own ? "" : `<div><dt>${product} code in it</dt><dd>None</dd></div>`}
    </dl>
    <dl>
      <div><dt>Fixed on the way</dt><dd>${fixed.length}</dd></div>
      <ul>${fixed.map((f) => `<li>${f}</li>`).join("")}</ul>
    </dl>
    <div class="bars">${bars(checksum, RECEIPT_W - 56, 44)}</div>
    <p class="sum">${[...checksum].map((c) => `<span>${c}</span>`).join("")}</p>
  </div>`;

/* ---------- The pages of the pads ---------- */
/** The previews show today's month; this keeps every page on the same one. */
const TODAY = new Date("2026-05-12T10:00:00");
/** These open first: closed, one is as good as another. */
const OPENS = new Set(["date-picker", "dropdown-menu", "combobox", "select", "dialog"]);
/** How wide the window is. The first two want more room than a page has, and run off its edge; what
    opens has its shadow round it; a toast keeps 16px from the sides, everything else 32px. */
const ROOM: Record<string, number> = { "data-table": 720, sidebar: 660, toast: 368 };
/** As long as a page, with a button in the corner that is lifted: drawn smaller, as if in this width. */
const LONG: Record<string, number> = { "form-ant-design": 440 };
/** What opens a preview, the likeliest first (as tools/previews/pipeline/runtime/bridge.ts has it). */
const TRIGGERS = [
  'main button[aria-haspopup]:not([aria-haspopup="false"])',
  'main [aria-haspopup]:not([aria-haspopup="false"])',
  'main button[aria-expanded="false"]',
  "main button",
  'main [role="combobox"]',
  'main input:not([type="hidden"])',
];
const HEAD = 112;

/** What a library draws: a picture as wide as a page, or a dialog's panel by itself. */
async function drawn(browser: Browser, type: string, library: string) {
  const long = LONG[`${type}-${library}`];
  const width = long ?? ROOM[type] ?? (OPENS.has(type) ? 440 : PAGE.w);
  const page = await browser.newPage({
    viewport: { width, height: 640 },
    deviceScaleFactor: long ? (SCALE * (PAGE.w - 64)) / (long - 64) : SCALE,
    reducedMotion: "reduce",
    colorScheme: "light",
  });
  await page.clock.setFixedTime(TODAY);
  const res = await page.goto(`${PREVIEWS}/${library}/p/${type}.html?mode=light`, {
    waitUntil: "networkidle",
  });
  if (!res?.ok()) throw new Error(`${library}/${type}: HTTP ${res?.status()}`);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(500);
  if (OPENS.has(type)) {
    for (const trigger of TRIGGERS) {
      const first = page.locator(trigger).filter({ visible: true }).first();
      if (!(await first.count())) continue;
      await first.click();
      break;
    }
    await page.mouse.move(1, 639);
    await page.waitForTimeout(700);
    if (type === "dialog")
      await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
  }
  const full = sharp(await page.screenshot());
  const corner = await full
    .clone()
    .extract({ left: 0, top: 0, width: 1, height: 1 })
    .removeAlpha()
    .raw()
    .toBuffer();
  const ground = `rgb(${[...corner].join(",")})`;
  const panel = type === "dialog" && (await panelOf(page));
  await page.close();
  const src = async (image: import("sharp").Sharp) =>
    `data:image/png;base64,${(await image.png().toBuffer()).toString("base64")}`;
  if (panel) {
    const [left, top, w, h] = panel.box.map((v) => Math.round(v * SCALE)) as [
      number,
      number,
      number,
      number,
    ];
    return {
      ground: "#fff",
      panel,
      src: await src(full.extract({ left, top, width: w, height: h })),
    };
  }
  // As wide as the page: in the middle of it, or from its margin on.
  const { info } = await full
    .clone()
    .trim({ background: ground, threshold: 6 })
    .toBuffer({ resolveWithObject: true });
  const [x, y] = [-(info.trimOffsetLeft ?? 0), -(info.trimOffsetTop ?? 0)];
  const paper = PAGE.w * SCALE;
  const room = 400 * SCALE;
  const wide = info.width > (PAGE.w - 28) * SCALE;
  const left = Math.round(wide ? x - 32 * SCALE : x + info.width / 2 - paper / 2);
  const cut = await full
    .extend({ top: room, bottom: room, left: room, right: room, background: ground })
    .png()
    .toBuffer();
  return {
    ground,
    src: await src(
      sharp(cut).extract({
        left: left + room,
        top: y + room - 12 * SCALE,
        width: paper,
        height: (PAGE.h - HEAD) * SCALE,
      }),
    ),
  };
}

/** Where the dialog is, and what is round its corners. */
const panelOf = (page: import("playwright").Page) =>
  page.evaluate(() => {
    const all = document.querySelectorAll<HTMLElement>(
      '[role="dialog"], [role="alertdialog"], dialog[open], [role="dialog"] *',
    );
    for (const el of all) {
      const [r, css] = [el.getBoundingClientRect(), getComputedStyle(el)];
      const plain = css.backgroundColor === "rgba(0, 0, 0, 0)";
      if (r.width < 200 || r.height < 90 || r.height > innerHeight - 8 || plain) continue;
      return { box: [r.x, r.y, r.width, r.height], radius: css.borderRadius };
    }
  });

const sheet = async (
  { name, logo }: { name: string; logo: string },
  { ground, src, panel }: Awaited<ReturnType<typeof drawn>>,
) => `
  <style>${STYLE}
    .paper { position: relative; width: ${PAGE.w}px; height: ${PAGE.h}px; background: ${ground}; }
    h1 { position: absolute; top: 58px; left: 32px; display: flex; align-items: center; gap: 12px; font: 500 26px/28px Manrope; letter-spacing: -0.03em; }
    h1 img { width: 28px; height: 28px; border-radius: 7px; }
    .drawn { position: absolute; top: ${HEAD}px; left: 0; width: ${PAGE.w}px; }
    .panel { position: absolute; top: ${HEAD + 12}px; left: 50%; max-width: ${PAGE.w - 48}px; translate: -50% 0; border-radius: ${panel ? panel.radius : 0}; box-shadow: 0 0 0 1px rgb(20 26 48 / .07), 0 18px 40px -8px rgb(20 26 48 / .22), 0 4px 12px rgb(20 26 48 / .08); }
  </style>
  <div class="paper"><h1><img src="${logo}">${name}</h1><img class="${panel ? "panel" : "drawn"}" src="${src}"></div>`;

const logoOf = async (library: string) => {
  const res = await fetch(`${PREVIEWS}/logos/128/${library}.png`);
  if (!res.ok) throw new Error(`${library}: no logo`);
  return `data:image/png;base64,${Buffer.from(await res.arrayBuffer()).toString("base64")}`;
};

const browser: Browser = await chromium.launch();
try {
  const page = await browser.newPage({
    viewport: { width: 600, height: 900 },
    deviceScaleFactor: SCALE,
  });
  const print = async (file: string, html: string) => {
    await page.setContent(html);
    await page.evaluate(() => document.fonts.ready);
    const shot = await page.locator(".paper").screenshot({ omitBackground: true });
    const { size, width, height } = await sharp(shot)
      .webp({ quality: 90, alphaQuality: 90, smartSubsample: true, effort: 6 })
      .toFile(`${out}${file}.webp`);
    const kb = (size / 1024).toFixed(1);
    console.log(`${file}.webp ${width / SCALE}×${height / SCALE} ${kb} KB`);
  };
  if (!only || only === "receipts")
    for (const papers of PAPERS) await print(`receipt-${papers.id}`, receipt(papers));
  if (only !== "receipts")
    for (const { type, pads } of PARTS.filter((p) => !only || only === "pads" || only === p.type))
      for (const library of pads.flat()) {
        const of = { name: DRAWN[library], logo: await logoOf(library) };
        await print(
          `compare/${type}-${library}`,
          await sheet(of, await drawn(browser, type, library)),
        );
      }
} finally {
  await browser.close();
}
