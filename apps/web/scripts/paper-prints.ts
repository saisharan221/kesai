/**
 * Prints what is on the papers of the home page (components/home/papers). Writes
 *
 *   public/media/home/receipt-*.webp    the papers a part comes with, from its record
 *   public/media/home/calendar-*.webp   the same month, as four libraries draw it: photographed
 *                                       from their live previews
 *
 *   bun run apps/web/scripts/paper-prints.ts [receipts|calendars]
 */
import { readFileSync } from "node:fs";
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import type { Browser } from "playwright";
import {
  LIBRARIES,
  LICENCE,
  PAGE,
  PAPERS,
  type Papers,
  RECEIPT_W,
} from "../src/components/home/papers/papers.ts";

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

/* ---------- The calendar ---------- */
/** The previews show today's month; this keeps every page on the same one. */
const TODAY = new Date("2026-05-12T10:00:00");
async function calendar(browser: Browser, library: string) {
  const page = await browser.newPage({
    viewport: { width: 1000, height: 900 },
    deviceScaleFactor: 4,
    reducedMotion: "reduce",
    colorScheme: "light",
  });
  await page.clock.setFixedTime(TODAY);
  const res = await page.goto(`${PREVIEWS}/${library}/p/calendar.html?mode=light`, {
    waitUntil: "networkidle",
  });
  if (!res?.ok()) throw new Error(`${library}: HTTP ${res?.status()}`);
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(800);
  const full = await page.screenshot();
  await page.close();
  const corner = await sharp(full)
    .extract({ left: 0, top: 0, width: 1, height: 1 })
    .removeAlpha()
    .raw()
    .toBuffer();
  const ground = `rgb(${[...corner].join(",")})`;
  const cut = await sharp(full).trim({ background: ground, threshold: 6 }).png().toBuffer();
  return { ground, src: `data:image/png;base64,${cut.toString("base64")}` };
}
const sheet = (name: string, { ground, src }: { ground: string; src: string }) => `
  <style>${STYLE}
    .paper { display: grid; width: ${PAGE.w}px; height: ${PAGE.h}px; padding: 56px 36px 0; grid-template-rows: 36px 1fr; background: ${ground}; }
    h1 { font: 500 30px/36px Manrope; letter-spacing: -0.035em; }
    img { max-width: 328px; max-height: 350px; margin-top: 30px; justify-self: center; align-self: start; }
  </style>
  <div class="paper"><h1>${name}</h1><img src="${src}"></div>`;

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
  if (!only || only === "calendars")
    for (const { id, name } of LIBRARIES)
      await print(`calendar-${id}`, sheet(name, await calendar(browser, id)));
} finally {
  await browser.close();
}
