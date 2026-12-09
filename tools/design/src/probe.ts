// The screenshot probe: what the DOM audit can't see. It drives real input (hover, keyboard focus,
// mouse press, Tab) and reads pixels, then returns a `probe` object that check_design scores.
// Every pixel comparison runs in a blank page from PNG data URLs, so cross-origin images count.
import type { Browser, Page } from "playwright";

export const PROBE_VERSION = "kesai-probe/1";

interface Box {
  x: number;
  y: number;
  width: number;
  height: number;
}
interface Control {
  i: number;
  desc: string;
  kind: "button" | "link" | "field" | "tab";
  box: Box;
}
export interface StateDelta {
  desc: string;
  kind: Control["kind"];
  hover: number;
  focus: number;
  active: number;
}
export interface Probe {
  v: string;
  reducedMotion: boolean;
  states: { tested: number; deltas: StateDelta[] };
  focusOrder: { stops: number; backward: number; examples: string[] };
  focal: { candidates: number; top: { desc: string; share: number }[]; ratio: number | null };
  blowout: { n: number; examples: string[] };
  /** Stills (images ≥200×120) that are almost one flat colour: an off-frame or failed capture. */
  stills: { checked: number; blank: number; examples: string[] };
  motion: { n: number; examples: string[] } | null;
}

/** Share of pixels (0–1) whose largest channel moved by more than 6 (a #fff → #f4f5f7 hover counts). */
const DIFF_FN = `async ([a, b]) => {
  const load = async (u) => createImageBitmap(await (await fetch(u)).blob());
  const [x, y] = await Promise.all([load(a), load(b)]);
  const w = Math.min(x.width, y.width), h = Math.min(x.height, y.height);
  const c = new OffscreenCanvas(w, h), g = c.getContext("2d");
  g.drawImage(x, 0, 0); const p = g.getImageData(0, 0, w, h).data;
  g.clearRect(0, 0, w, h); g.drawImage(y, 0, 0); const q = g.getImageData(0, 0, w, h).data;
  let n = 0; for (let i = 0; i < p.length; i += 4) if (Math.max(Math.abs(p[i] - q[i]), Math.abs(p[i + 1] - q[i + 1]), Math.abs(p[i + 2] - q[i + 2])) > 6) n++;
  return n / (w * h);
}`;

/** Share of an image's pixels within 0.04 luminance of its median, on a 64-wide downsample. */
const FLAT_FN = `async (png) => {
  const bmp = await createImageBitmap(await (await fetch(png)).blob());
  const w = 64, h = Math.max(1, Math.round((bmp.height / bmp.width) * 64));
  const c = new OffscreenCanvas(w, h), g = c.getContext("2d"); g.drawImage(bmp, 0, 0, w, h);
  const d = g.getImageData(0, 0, w, h).data, L = [];
  for (let i = 0; i < d.length; i += 4) L.push((0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255);
  const m = [...L].sort((a, b) => a - b)[Math.floor(L.length / 2)];
  return L.filter((v) => Math.abs(v - m) < 0.04).length / L.length;
}`;

/** Images worth checking for a blank capture, tagged for screenshots. */
const STILLS_FN = `(max) => {
  const out = [];
  for (const im of document.querySelectorAll("img")) {
    const r = im.getBoundingClientRect();
    if (out.length >= max || r.width < 200 || r.height < 120 || !im.complete || !im.naturalWidth) continue;
    if (im.checkVisibility && !im.checkVisibility({ visibilityProperty: true, opacityProperty: true })) continue;
    im.setAttribute("data-kesai-still", String(out.length));
    out.push((im.alt || im.currentSrc.split("/").pop() || "img").slice(0, 48));
  }
  return out;
}`;

/** Salience and blowout from one viewport screenshot. */
const PIXEL_FN = `async ({ png, cands, media, dpr }) => {
  const bmp = await createImageBitmap(await (await fetch(png)).blob());
  const c = new OffscreenCanvas(bmp.width, bmp.height), g = c.getContext("2d");
  g.drawImage(bmp, 0, 0); const d = g.getImageData(0, 0, bmp.width, bmp.height).data, W = bmp.width, H = bmp.height;
  const L = (i) => (0.2126 * d[i] + 0.7152 * d[i + 1] + 0.0722 * d[i + 2]) / 255;
  // The page's surface: the median luminance of a coarse sample.
  const sample = []; for (let y = 0; y < H; y += 8) for (let x = 0; x < W; x += 8) sample.push(L((y * W + x) * 4));
  sample.sort((a, b) => a - b); const bg = sample[Math.floor(sample.length / 2)];
  const stats = (b) => { const x0 = Math.max(0, Math.round(b.x * dpr)), y0 = Math.max(0, Math.round(b.y * dpr)), x1 = Math.min(W, Math.round((b.x + b.width) * dpr)), y1 = Math.min(H, Math.round((b.y + b.height) * dpr));
    let ink = 0, sum = 0, all = 0, n = 0; for (let y = y0; y < y1; y += 2) for (let x = x0; x < x1; x += 2) { const l = L((y * W + x) * 4), dl = Math.abs(l - bg); n++; all += l; if (dl > 0.15) { ink++; sum += dl; } }
    return { ink: ink * 4 / (dpr * dpr), contrast: ink ? sum / ink : 0, mean: n ? all / n : 0 }; };
  const sal = cands.map((k) => { const s = stats(k.box), cy = (k.box.y + k.box.height / 2) / (H / dpr); return { desc: k.desc, v: s.ink * s.contrast * (1 - 0.4 * Math.min(1, cy)) }; }).filter((k) => k.v > 0).sort((a, b) => b.v - a.v);
  const total = sal.reduce((n, k) => n + k.v, 0) || 1;
  const blow = [];
  for (const m of media) { const inner = stats(m.box), pad = 8, ring = [ { x: m.box.x - pad, y: m.box.y - pad, width: m.box.width + 2 * pad, height: pad }, { x: m.box.x - pad, y: m.box.y + m.box.height, width: m.box.width + 2 * pad, height: pad } ].map(stats);
    const ringMean = (ring[0].mean + ring[1].mean) / 2; if (inner.mean > 0.8 && ringMean < 0.2) blow.push(m.desc + " mean L " + inner.mean.toFixed(2) + " on " + ringMean.toFixed(2)); }
  return { bg, top: sal.slice(0, 3).map((k) => ({ desc: k.desc, share: Math.round((k.v / total) * 100) / 100 })), ratio: sal.length >= 2 ? Math.round((sal[0].v / sal[1].v) * 100) / 100 : null, candidates: sal.length, blow };
}`;

/** Interactive controls in the first viewport, tagged for the probe. */
const CONTROLS_FN = `(max) => {
  const desc = (el) => { const id = el.id ? "#" + el.id : ""; const t = (el.getAttribute("aria-label") || el.innerText || el.value || "").trim().replace(/\\s+/g, " ").slice(0, 24); return el.tagName.toLowerCase() + id + (t ? ' "' + t + '"' : ""); };
  const sel = "a[href],button,input:not([type=hidden]),select,textarea,summary,[role=button],[role=tab],[role=link]";
  const out = [];
  for (const el of document.querySelectorAll(sel)) {
    const r = el.getBoundingClientRect(), s = getComputedStyle(el);
    if (r.width < 8 || r.height < 8 || r.bottom <= 0 || r.top >= innerHeight - 4 || r.right <= 0 || r.left >= innerWidth || s.visibility === "hidden" || +s.opacity < 0.1 || el.closest("[inert],[aria-hidden=true]") || el.disabled) continue;
    const top = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2); if (!top || !(el === top || el.contains(top))) continue;
    const kind = el.matches("input,select,textarea") ? "field" : el.matches("[role=tab]") ? "tab" : el.matches("a,[role=link]") ? "link" : "button";
    el.setAttribute("data-kesai-probe", String(out.length));
    out.push({ i: out.length, desc: desc(el), kind, box: { x: r.left, y: r.top, width: r.width, height: r.height } });
    if (out.length >= max) break;
  }
  return out;
}`;

/** Focal-point candidates and large media in the first viewport. */
const CANDS_FN = `() => {
  const desc = (el) => el.tagName.toLowerCase() + (el.id ? "#" + el.id : "") + ((el.innerText || el.alt || "").trim() ? ' "' + (el.innerText || el.alt).trim().replace(/\\s+/g, " ").slice(0, 24) + '"' : "");
  const box = (r) => ({ x: r.left, y: r.top, width: r.width, height: r.height });
  const vis = (r) => r.width >= 8 && r.height >= 8 && r.bottom > 0 && r.top < innerHeight && r.right > 0 && r.left < innerWidth;
  const cands = [], media = [];
  for (const el of document.querySelectorAll("h1,h2,h3,img,video,canvas,svg,picture,a[href],button,[role=img],p")) {
    const r = el.getBoundingClientRect(); if (!vis(r) || el.closest("[aria-hidden=true]") && el.tagName !== "svg") continue;
    const s = getComputedStyle(el);
    const big = /^(H1|H2|H3|IMG|VIDEO|CANVAS|PICTURE)$/.test(el.tagName) || (el.tagName === "svg" && r.width >= 48) || parseFloat(s.fontSize) >= 28 || (/^(A|BUTTON)$/.test(el.tagName) && s.backgroundColor !== "rgba(0, 0, 0, 0)");
    if (!big) continue;
    if (cands.some((c) => c.el.contains(el))) continue;
    cands.push({ el, desc: desc(el), box: box(r) });
    if (/^(IMG|VIDEO|CANVAS|PICTURE)$/.test(el.tagName) && r.width * r.height >= 0.06 * innerWidth * innerHeight) media.push({ desc: desc(el), box: box(r) });
  }
  return { cands: cands.map(({ desc, box }) => ({ desc, box })), media };
}`;

/** Tab through the page from the top; record each stop's page rect and whether it is pinned. */
const STOP_FN = `() => {
  const el = document.activeElement; if (!el || el === document.body) return null;
  const r = el.getBoundingClientRect(); let pinned = false;
  for (let n = el; n && n.nodeType === 1; n = n.parentElement) { const p = getComputedStyle(n).position; if (p === "fixed" || p === "sticky") pinned = true; }
  const t = (el.getAttribute("aria-label") || el.innerText || "").trim().replace(/\\s+/g, " ").slice(0, 24);
  return { desc: el.tagName.toLowerCase() + (t ? ' "' + t + '"' : ""), x0: r.left + scrollX, x1: r.right + scrollX, y: r.top + scrollY, pinned, visible: r.width > 0 && r.height > 0 };
}`;

/** Running animations that move more than opacity (spinners and progress are exempt). */
const MOTION_FN = `() => {
  const out = [];
  for (const a of document.getAnimations()) {
    if (a.playState !== "running") continue;
    const t = a.effect && a.effect.target; if (!t || t.closest && t.closest("[aria-busy=true],[role=progressbar],[role=status]")) continue;
    const kf = a.effect.getKeyframes ? a.effect.getKeyframes() : [];
    const props = new Set(); for (const k of kf) for (const p of Object.keys(k)) if (!/^(offset|easing|composite|computedOffset)$/.test(p)) props.add(p);
    if (a.transitionProperty) props.add(a.transitionProperty);
    const moving = [...props].filter((p) => p !== "opacity");
    if (moving.length) out.push((t.tagName || "").toLowerCase() + (t.id ? "#" + t.id : "") + (t.className && typeof t.className === "string" ? "." + t.className.split(" ")[0] : "") + " animates " + moving.slice(0, 3).join(", "));
  }
  return out;
}`;

const pad = (b: Box, w: number, h: number): Box => {
  const x = Math.max(0, Math.floor(b.x - 6));
  const y = Math.max(0, Math.floor(b.y - 6));
  return {
    x,
    y,
    width: Math.max(1, Math.min(w - x, Math.ceil(b.width + 12))),
    height: Math.max(1, Math.min(h - y, Math.ceil(b.height + 12))),
  };
};
const dataUrl = (b: Buffer) => `data:image/png;base64,${b.toString("base64")}`;
// biome-ignore lint/suspicious/noExplicitAny: functions passed to page.evaluate as source strings
const fn = (src: string) => new Function(`return (${src})`)() as (...a: any[]) => any;

export async function runProbe(
  page: Page,
  browser: Browser,
  opts: { reducedMotion?: boolean; maxControls?: number } = {},
): Promise<Probe> {
  const vp = page.viewportSize() ?? { width: 1440, height: 900 };
  const lab = await browser.newPage();
  const diff = async (a: Buffer, b: Buffer) =>
    (await lab.evaluate(fn(DIFF_FN), [dataUrl(a), dataUrl(b)])) as number;
  try {
    await page.evaluate(() => window.scrollTo(0, 0));
    await page.mouse.move(0, 0);
    await page.waitForTimeout(150);

    // Pixels: salience and blowout from the resting first viewport.
    const shot = await page.screenshot();
    const dpr = (await page.evaluate(() => devicePixelRatio)) as number;
    const { cands, media } = (await page.evaluate(fn(CANDS_FN))) as {
      cands: { desc: string; box: Box }[];
      media: { desc: string; box: Box }[];
    };
    const px = (await lab.evaluate(fn(PIXEL_FN), { png: dataUrl(shot), cands, media, dpr })) as {
      top: { desc: string; share: number }[];
      ratio: number | null;
      candidates: number;
      blow: string[];
    };

    // Motion under reduced motion: what runs at rest.
    const motion = opts.reducedMotion ? ((await page.evaluate(fn(MOTION_FN))) as string[]) : null;

    // States: rest, hover, keyboard focus, press.
    const controls = (await page.evaluate(fn(CONTROLS_FN), opts.maxControls ?? 12)) as Control[];
    await page.keyboard.press("Shift"); // keyboard modality, so focus() shows :focus-visible
    const deltas: StateDelta[] = [];
    for (const c of controls) {
      const clip = pad(c.box, vp.width, vp.height);
      const loc = page.locator(`[data-kesai-probe="${c.i}"]`);
      const rest = await page.screenshot({ clip });
      const cx = c.box.x + c.box.width / 2;
      const cy = c.box.y + c.box.height / 2;
      await page.mouse.move(cx, cy);
      await page.waitForTimeout(220);
      const hover = await page.screenshot({ clip });
      if (motion) motion.push(...((await page.evaluate(fn(MOTION_FN))) as string[]));
      await page.mouse.down();
      await page.waitForTimeout(90);
      const active = await page.screenshot({ clip });
      // Release off the control: no click lands on it, so nothing navigates or submits.
      await page.mouse.move(vp.width - 2, vp.height - 2);
      await page.mouse.up();
      await page.evaluate(() => (document.activeElement as HTMLElement | null)?.blur());
      await page.waitForTimeout(150);
      const rest2 = await page.screenshot({ clip });
      await page.keyboard.press("Shift");
      await loc.evaluate((el) => (el as HTMLElement).focus({ preventScroll: true }));
      await page.waitForTimeout(180);
      const focus = await page.screenshot({ clip });
      await loc.evaluate((el) => (el as HTMLElement).blur());
      // Something that changes on its own (a carousel, a caret) would read as a state change.
      if ((await diff(rest, rest2)) > 0.01) continue;
      deltas.push({
        desc: c.desc,
        kind: c.kind,
        hover: await diff(rest, hover),
        focus: await diff(rest, focus),
        active: await diff(hover, active),
      });
    }

    // Blank stills: a capture that is ≥98.5% one flat colour (a panel with one stray line).
    const stillNames = (await page.evaluate(fn(STILLS_FN), 10)) as string[];
    const blank: string[] = [];
    for (const [i, name] of stillNames.entries()) {
      const loc = page.locator(`[data-kesai-still="${i}"]`);
      try {
        await loc.scrollIntoViewIfNeeded({ timeout: 2000 });
        const flat = (await lab.evaluate(
          fn(FLAT_FN),
          dataUrl(await loc.screenshot({ timeout: 4000 })),
        )) as number;
        if (flat >= 0.985)
          blank.push(`img "${name}" is ${Math.round(flat * 1000) / 10}% one colour`);
      } catch {
        // An image that can't be shot (detached, zero-size after layout) isn't judged.
      }
    }

    // Focus order: Tab from the top, compare each step with the visual order.
    await page.goto(page.url(), { waitUntil: "networkidle" });
    await page.evaluate(() => window.scrollTo(0, 0));
    const stops: { desc: string; x0: number; x1: number; y: number; pinned: boolean }[] = [];
    for (let k = 0; k < 40; k++) {
      await page.keyboard.press("Tab");
      const s = (await page.evaluate(fn(STOP_FN))) as
        | ((typeof stops)[number] & {
            visible: boolean;
          })
        | null;
      if (!s) break;
      if (stops.some((o) => o.desc === s.desc && o.y === s.y && o.x0 === s.x0)) break;
      if (s.visible) stops.push(s);
    }
    const back: string[] = [];
    for (let k = 1; k < stops.length; k++) {
      const a = stops[k - 1];
      const b = stops[k];
      if (!a || !b || a.pinned || b.pinned) continue;
      const overlap = Math.min(a.x1, b.x1) - Math.max(a.x0, b.x0) > 0;
      if (overlap && b.y < a.y - 24)
        back.push(`${a.desc} → ${b.desc} (${Math.round(a.y - b.y)}px up)`);
    }

    return {
      v: PROBE_VERSION,
      reducedMotion: !!opts.reducedMotion,
      states: { tested: deltas.length, deltas },
      focusOrder: { stops: stops.length, backward: back.length, examples: back.slice(0, 3) },
      focal: { candidates: px.candidates, top: px.top, ratio: px.ratio },
      blowout: { n: px.blow.length, examples: px.blow.slice(0, 3) },
      stills: { checked: stillNames.length, blank: blank.length, examples: blank.slice(0, 3) },
      motion: motion
        ? { n: new Set(motion).size, examples: [...new Set(motion)].slice(0, 3) }
        : null,
    };
  } finally {
    await lab.close();
  }
}
