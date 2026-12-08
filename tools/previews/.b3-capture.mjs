// Render each pilot homepage, split it into sections, crop each one and record specs + text for source matching.
process.on("unhandledRejection", (e) => console.log("unhandled", String(e).slice(0, 120)));
import { chromium } from "playwright";
import sharp from "sharp";
import fs from "node:fs";
const [P] = process.argv.slice(2);
const targets = JSON.parse(fs.readFileSync(`${P}/targets.json`, "utf8"));
fs.mkdirSync(`${P}/sections`, { recursive: true });
let browser = await chromium.launch();
function split() {
  const vw = innerWidth;
  const vis = (el) => { const s = getComputedStyle(el); return s.display !== "none" && s.visibility !== "hidden" && +s.opacity !== 0; };
  const big = (el) => { const r = el.getBoundingClientRect(); return r.height >= 140 && r.width >= vw * 0.55 && vis(el); };
  // The container whose big children cover the most page height, preferring more children.
  let best = null, bestScore = 0;
  for (const el of document.body.querySelectorAll("*")) {
    const kids = [...el.children].filter(big);
    if (kids.length < 3) continue;
    const cover = kids.reduce((a, k) => a + k.getBoundingClientRect().height, 0);
    const score = cover * (1 + Math.min(kids.length, 14) / 14);
    if (score > bestScore) { bestScore = score; best = kids; }
  }
  let parts = best ?? [document.body];
  // Split any part taller than 2.2 viewports at its own big children.
  const out = [];
  for (const p of parts) {
    const kids = [...p.children].filter(big);
    if (p.getBoundingClientRect().height > innerHeight * 2.2 && kids.length >= 2) out.push(...kids); else out.push(p);
  }
  const footer = document.querySelector("footer");
  if (footer && big(footer) && !out.some((o) => o.contains(footer))) out.push(footer);
  const fontOf = (el) => { const s = getComputedStyle(el); return { family: s.fontFamily.split(",")[0].replace(/["']/g, ""), size: s.fontSize, weight: s.fontWeight, tracking: s.letterSpacing, leading: s.lineHeight }; };
  return out.map((el) => {
    const r = el.getBoundingClientRect(); const s = getComputedStyle(el);
    const h = el.querySelector("h1, h2, h3");
    const texts = [...el.querySelectorAll("h1,h2,h3,h4,p,button,a,span,li")].map((n) => n.innerText?.trim()).filter((t) => t && t.length > 12 && t.length < 140 && !/\n/.test(t));
    return {
      y: Math.round(r.top + scrollY), h: Math.round(r.height), tag: el.tagName.toLowerCase(), cls: (el.className?.baseVal ?? el.className ?? "").toString().slice(0, 160), id: el.id,
      heading: h?.innerText.trim().slice(0, 120) ?? null, headingFont: h ? fontOf(h) : null, bodyFont: fontOf(el.querySelector("p") ?? el),
      bg: s.backgroundColor, padTop: s.paddingTop, padBottom: s.paddingBottom,
      texts: [...new Set(texts)].slice(0, 12),
      canvas: el.querySelectorAll("canvas").length, video: el.querySelectorAll("video").length, svg: el.querySelectorAll("svg").length, img: el.querySelectorAll("img").length,
      anims: el.getAnimations({ subtree: true }).map((a) => a.animationName || a.constructor.name).slice(0, 8),
    };
  });
}
for (const t of targets) {
  const slug = t.repo.replace("/", "__");
  if (fs.existsSync(`${P}/sections/${slug}.json`)) continue;
  if (!browser.isConnected()) browser = await chromium.launch();
  fs.mkdirSync(`${P}/video`, { recursive: true });
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, deviceScaleFactor: 1, recordVideo: { dir: `${P}/video/tmp`, size: { width: 1440, height: 900 } } });
  const vStart = Date.now();
  const page = await ctx.newPage();
  try {
    await page.goto(t.url, { waitUntil: "load", timeout: 45000 });
    await page.waitForTimeout(2500);
    await page.evaluate(() => { const re = /^(accept( all)?|agree|i agree|got it|allow( all)?|ok(ay)?|dismiss|close|reject( all)?|decline)$/i; for (const b of document.querySelectorAll("button, [role=button], a")) { const t = (b.innerText || "").trim(); const box = b.closest("[class*=cookie i], [id*=cookie i], [class*=consent i], [id*=consent i], [class*=privacy i], [aria-label*=cookie i], dialog, [role=dialog]"); if (box && re.test(t)) { b.click(); } } }).catch(() => {});
    await page.waitForTimeout(500);
    await page.evaluate(async () => { for (let y = 0; y < document.documentElement.scrollHeight && y < 40000; y += 450) { scrollTo(0, y); await new Promise((r) => setTimeout(r, 350)); } await document.fonts?.ready; await Promise.all([...document.images].filter((i) => !i.complete).map((i) => new Promise((r) => { i.onload = i.onerror = r; setTimeout(r, 4000); }))); scrollTo(0, 0); });
    await page.waitForTimeout(2500);
    const parts = await page.evaluate(split);
    // Video pass: scroll at 600px/s and log when each part's top reaches the viewport top.
    const off = Date.now() - vStart;
    const marks = await page.evaluate(async (tops) => { const start = performance.now(); const out = tops.map(() => null); const H = document.documentElement.scrollHeight; for (let y = 0; y < H && y < 40000; y += 30) { scrollTo(0, y); tops.forEach((t, i) => { if (out[i] === null && y >= t - 1) out[i] = Math.round(performance.now() - start); }); await new Promise((r) => setTimeout(r, 50)); } return out; }, parts.map((p) => p.y));
    parts.forEach((p, i) => (p.videoMs = marks[i] === null ? null : off + marks[i]));
    await page.evaluate(() => scrollTo(0, 0)); await page.waitForTimeout(800);
    const full = `${P}/sections/${slug}.full.png`;
    await page.screenshot({ path: full, fullPage: true });
    const meta = await sharp(full).metadata();
    parts.forEach((p, i) => (p.file = `${slug}.${String(i).padStart(2, "0")}.jpg`));
    for (const p of parts) {
      const top = Math.max(0, Math.min(p.y, meta.height - 2)); const height = Math.max(1, Math.min(p.h, meta.height - top, 4000));
      await sharp(full).extract({ left: 0, top, width: meta.width, height }).jpeg({ quality: 78 }).toFile(`${P}/sections/${p.file}`);
    }
    fs.writeFileSync(`${P}/sections/${slug}.json`, JSON.stringify({ ...t, height: meta.height, parts }, null, 1));
    console.log(t.repo, parts.length, "sections", meta.height + "px");
  } catch (e) { console.log(t.repo, "FAILED", String(e).slice(0, 140)); }
  const vid = page.video();
  await ctx.close().catch(() => {});
  if (vid) { try { await vid.saveAs(`${P}/video/${slug}.webm`); await vid.delete(); } catch {} }
}
await browser.close().catch(() => {});
