/**
 * One verification run: the behaviour suite and (optionally) the visual score, against a URL.
 * Writes nothing; `results.ts` turns runs into the file build-sites reads.
 */
import fs from "node:fs";
import path from "node:path";
import { type Browser, type BrowserContextOptions, chromium, type Page } from "playwright";
import sharp from "sharp";
import { runAxe } from "./axe.ts";
import type { OriginalState, PartData } from "./data.ts";
import { applyTheme, driveState } from "./states.ts";
import {
  type Adapter,
  type AxeViolation,
  axeChecks,
  axeOnOpen,
  type CheckResult,
  runCheck,
} from "./suite.ts";
import { compare, marginSides, rasterOf, type VisualScore } from "./visual.ts";

export interface RunOptions {
  url: string;
  adapter: Adapter;
  against: "kit" | "original";
  /** Extra context options, e.g. a logged-in storageState for a self-hosted original. */
  context?: BrowserContextOptions;
  /** Skip the visual score (the original is the baseline; scoring it against itself is moot). */
  visual?: boolean;
  /** Where to save each render (`kit-<state>-<variant>.webp`, the part's own box). */
  rendersDir?: string;
}

export interface StateScore extends VisualScore {
  state: string;
  variant: OriginalState["variant"];
  /** False when the run could not reach or render the state: it scores 0, `note` says why. */
  reached: boolean;
  note?: string;
  /**
   * Size check, 0–1: the rendered part's CSS box against the original's, width ratio × height
   * ratio (each smaller over larger). Independent of the score, which crops to the original box.
   */
  size?: number;
  /** CSS px of the kit's part and the original's box. */
  sizes?: { kit: { w: number; h: number }; original: { w: number; h: number } };
  /** The saved render's file name, in `rendersDir`. */
  render?: string;
}

export interface Visual {
  score: number;
  perState: StateScore[];
  /** States the capture lists that have nothing to compare with: not scored, not dropped. */
  missing: PartData["missing"];
  /** Mean size check over the reached states, 0–1; null when none was reached. */
  size: number | null;
}

export interface Run {
  against: "kit" | "original";
  /** `live`: run by this tool now. `recorded`: transcribed from the capture. */
  origin: "live" | "recorded";
  url: string;
  checkedAt: string;
  /** The kit measured (`@cc/core/kit-hash`), on a kit run whose files are known. */
  kitHash?: string;
  behaviour: { passed: number; total: number; checks: CheckResult[] };
  /** Null: the visual score was not run (`--no-visual`). */
  visual?: Visual | null;
  /** What a virtual screen reader said after each key of the part's flow (screenreader.ts). */
  screenReader?: import("./screenreader.ts").Transcript;
}

const PHONE = { width: 390, height: 844 };

async function behaviour(browser: Browser, part: PartData, o: RunOptions) {
  const checks: CheckResult[] = [];
  for (const c of part.checks) {
    const ctx = await browser.newContext({
      viewport: part.viewport,
      reducedMotion: "reduce",
      ...o.context,
    });
    try {
      const page = await ctx.newPage();
      checks.push(await runCheck(page, o.url, c.id, o.adapter));
    } finally {
      await ctx.close();
    }
  }
  return { passed: checks.filter((c) => c.pass).length, total: checks.length, checks };
}

type AxeFound = { state: string; violations: AxeViolation[] }[];

async function visual(browser: Browser, part: PartData, o: RunOptions, axeFound: AxeFound) {
  const perState: StateScore[] = [];
  if (o.rendersDir) {
    fs.mkdirSync(o.rendersDir, { recursive: true });
    // A state that no longer renders must not keep an old picture.
    for (const f of fs.readdirSync(o.rendersDir)) {
      if (f.startsWith(`${o.against}-`) && f.endsWith(".webp"))
        fs.rmSync(path.join(o.rendersDir, f));
    }
  }
  // The capture clicked the trigger ("Status pressed: …"): open every state that way.
  const clicked = part.states.some(
    (s) => s.state === "default" && /\bpressed\b/i.test(s.note ?? ""),
  );
  for (const st of part.states) {
    const phone = st.variant === "phone";
    const viewport = phone ? PHONE : part.viewport;
    // Render at the original's pixel density (desktop 1.5×, phone 2×), so the kit's render and
    // the original crop are the same size for the same CSS box.
    const meta = await sharp(st.file).metadata();
    const shotWidth = meta.width ?? viewport.width;
    const dpr = Math.round((shotWidth / viewport.width) * 100) / 100;
    const ctx = await browser.newContext({
      viewport,
      deviceScaleFactor: dpr,
      isMobile: phone,
      hasTouch: phone,
      colorScheme: st.variant === "dark" ? "dark" : "light",
      reducedMotion: "reduce",
      ...o.context,
    });
    const base = { state: st.state, variant: st.variant, score: 0, structure: 0, colour: 0 };
    const unreached = (note: string) => ({ ...base, reached: false, note: note.slice(0, 300) });
    try {
      const page = await ctx.newPage();
      await page.goto(o.url, { waitUntil: "load", timeout: 60_000 });
      await applyTheme(page, st.variant);
      const why = await driveState(page, o.adapter, st, clicked);
      if (why) {
        perState.push(unreached(why));
        continue;
      }
      const root = phone ? (o.adapter.phonePart ?? o.adapter.part) : o.adapter.part;
      const { shot, box } = await renderPart(page, root, st, dpr);
      const vp = page.viewportSize() ?? viewport;
      // The box is a fraction of the shot, which can be shorter than the screen's own height
      // (a part captured at 900 on a 1400-tall page).
      const shotHeight = meta.height ? (meta.height * vp.width) / shotWidth : vp.height;
      const original = originalElementSize(st, { width: vp.width, height: shotHeight });
      const { w: ow, h: oh } = originalSizeFor(original, box);
      const ratio = (a: number, b: number) => (a && b ? Math.min(a, b) / Math.max(a, b) : 0);
      const size = Math.round(ratio(box.w, ow) * ratio(box.h, oh) * 1000) / 1000;
      const px = (w: number, h: number) => ({ w: Math.round(w), h: Math.round(h) });
      let render: string | undefined;
      if (o.rendersDir) {
        render = `${o.against}-${st.state}-${st.variant}.webp`;
        await sharp(shot).webp({ quality: 80, effort: 6 }).toFile(path.join(o.rendersDir, render));
      }
      // axe on the part as rendered in this state, after the screenshot so it can't disturb it.
      axeFound.push({ state: `${st.state}.${st.variant}`, violations: await runAxe(page, root) });
      const score = await compare(await rasterOf(st.file, st.box, st.margin), await rasterOf(shot));
      perState.push({
        ...base,
        ...score,
        reached: true,
        size,
        sizes: { kit: px(box.w, box.h), original: px(ow, oh) },
        ...(render ? { render } : {}),
      });
    } catch (err) {
      const msg = err instanceof Error ? (err.message.split("\n")[0] ?? "") : String(err);
      perState.push(unreached(`Could not render: ${msg}`));
    } finally {
      await ctx.close();
    }
  }
  const score = perState.length
    ? Math.round(perState.reduce((s, p) => s + p.score, 0) / perState.length)
    : 0;
  const sized = perState.filter((p) => p.reached && p.size !== undefined);
  const size = sized.length
    ? Math.round((sized.reduce((s, p) => s + (p.size ?? 0), 0) / sized.length) * 1000) / 1000
    : null;
  return { score, perState, missing: part.missing, size };
}

/**
 * The original element's CSS size, as a range per axis. The capture measured `rect ± pad`,
 * clamped at the viewport: an unclamped side lost exactly `pad`, but a side on the viewport edge
 * lost anywhere from 0 to `pad`, which the box alone can't tell.
 */
export function originalElementSize(st: OriginalState, vp: { width: number; height: number }) {
  const eps = 0.5;
  const axis = (start: number, end: number, edge: number) => {
    const total = end - start;
    const sides = [start > eps, end < edge - eps];
    const sure = sides.filter(Boolean).length * st.pad;
    const unsure = sides.filter((x) => !x).length * st.pad;
    return { min: Math.max(1, total - sure - unsure), max: Math.max(1, total - sure) };
  };
  return {
    w: axis(st.box.x * vp.width, (st.box.x + st.box.w) * vp.width, vp.width),
    h: axis(st.box.y * vp.height, (st.box.y + st.box.h) * vp.height, vp.height),
  };
}

/** The original's size nearest the kit's within its range: the capture can't say more. */
export function originalSizeFor(
  range: ReturnType<typeof originalElementSize>,
  kit: { w: number; h: number },
) {
  const near = (r: { min: number; max: number }, v: number) => Math.min(r.max, Math.max(r.min, v));
  return { w: near(range.w, kit.w), h: near(range.h, kit.h) };
}

/**
 * The part's render. Normally its element; but a part whose root is a full-screen overlay (a
 * modal's backdrop) would compare the whole viewport with a crop of the dialog, so then the page
 * is cut to the original's measured box instead, the same crop the original got. Either way it
 * gets the same margin around the box that build-sites gives the original crop (`margin`).
 */
async function renderPart(
  page: Page,
  root: string,
  st: OriginalState,
  dpr: number,
): Promise<{ shot: Buffer; box: { w: number; h: number } }> {
  const bb = await page.locator(root).first().boundingBox();
  const vp = page.viewportSize();
  if (!bb || !vp) throw new Error("the part has no box on screen");
  const full = 0.9 * vp.width * vp.height;
  // An overlay: the kit's root fills the screen but the original part doesn't (a phone sheet
  // that fills the screen in both is just the part).
  const overlay = bb.width * bb.height >= full && st.box.w * st.box.h < 0.9;
  // The size check needs the part's own box: inside an overlay, the first visible descendant
  // that isn't viewport-sized (the dialog), not the backdrop.
  const box = overlay
    ? await page
        .locator(root)
        .first()
        .evaluate(
          (el, area) => {
            const queue = [...el.children];
            while (queue.length) {
              const n = queue.shift() as Element;
              const r = n.getBoundingClientRect();
              // Skip visually hidden bits (1×1 live regions); the dialog is the first real box.
              if (r.width >= 16 && r.height >= 16 && r.width * r.height < area) {
                return { w: r.width, h: r.height };
              }
              queue.push(...n.children);
            }
            return null;
          },
          0.9 * vp.width * vp.height,
        )
    : { w: bb.width, h: bb.height };
  if (!box) throw new Error("the overlay holds no element smaller than the viewport");
  const r = overlay
    ? {
        x: st.box.x * vp.width,
        y: st.box.y * vp.height,
        w: st.box.w * vp.width,
        h: st.box.h * vp.height,
      }
    : padded(bb, st.pad, vp);
  // The same margin build-sites gives the original crop, in CSS px at this density.
  const sides = marginSides(st.margin);
  const m = {
    left: sides.left / dpr,
    top: sides.top / dpr,
    right: sides.right / dpr,
    bottom: sides.bottom / dpr,
  };
  // Cut on whole device pixels, as build-sites crops the original in image px. Playwright clips
  // on whole CSS px, so a fractional edge (a part on the viewport edge: 238.67 CSS px at 1.5x)
  // came back a pixel short and stretched the render against the original. Shoot the covering
  // whole-CSS-px area, then cut the exact device pixels from it.
  const left = Math.round(Math.max(0, r.x - m.left) * dpr);
  const top = Math.round(Math.max(0, r.y - m.top) * dpr);
  const right = Math.round(Math.min(vp.width, r.x + r.w + m.right) * dpr);
  const bottom = Math.round(Math.min(vp.height, r.y + r.h + m.bottom) * dpr);
  // The covering area's edges must be CSS px that are also whole device px (even CSS px at
  // 1.5x): a clip starting mid device pixel makes Chrome resample, and soften, the whole shot.
  const aligned = (c: number) => Math.abs(c * dpr - Math.round(c * dpr)) < 1e-6;
  const down = (devicePx: number) => {
    let c = Math.floor(devicePx / dpr);
    while (c > 0 && !aligned(c)) c--;
    return c;
  };
  const up = (devicePx: number, limit: number) => {
    let c = Math.ceil(devicePx / dpr);
    while (c < limit && !aligned(c)) c++;
    return Math.min(c, limit);
  };
  const cx = down(left);
  const cy = down(top);
  const area = await page.screenshot({
    animations: "disabled",
    clip: {
      x: cx,
      y: cy,
      width: up(right, vp.width) - cx,
      height: up(bottom, vp.height) - cy,
    },
  });
  const meta = await sharp(area).metadata();
  const ox = left - Math.round(cx * dpr);
  const oy = top - Math.round(cy * dpr);
  const shot = await sharp(area)
    .extract({
      left: ox,
      top: oy,
      width: Math.min(right - left, (meta.width ?? 0) - ox),
      height: Math.min(bottom - top, (meta.height ?? 0) - oy),
    })
    .png()
    .toBuffer();
  return { shot, box };
}

/** `bb` grown by `pad` CSS px on each side, clamped to the viewport: the capture's box recipe. */
function padded(
  bb: { x: number; y: number; width: number; height: number },
  pad: number,
  vp: { width: number; height: number },
) {
  const x = Math.max(0, bb.x - pad);
  const y = Math.max(0, bb.y - pad);
  return {
    x,
    y,
    w: Math.min(vp.width, bb.x + bb.width + pad) - x,
    h: Math.min(vp.height, bb.y + bb.height + pad) - y,
  };
}

/** axe on the opened part, for a run that renders no states. */
async function axeDefault(browser: Browser, part: PartData, o: RunOptions): Promise<AxeFound> {
  const ctx = await browser.newContext({ viewport: part.viewport, ...o.context });
  try {
    const page = await ctx.newPage();
    return [{ state: "default", violations: await axeOnOpen(page, o.url, o.adapter, runAxe) }];
  } catch (err) {
    const msg = err instanceof Error ? (err.message.split("\n")[0] ?? "") : String(err);
    throw new Error(`axe could not run on the open part: ${msg}`);
  } finally {
    await ctx.close();
  }
}

export async function run(part: PartData, o: RunOptions & { kitHash?: string }): Promise<Run> {
  const browser = await chromium.launch();
  try {
    const b = await behaviour(browser, part, o);
    const found: AxeFound = [];
    const v = o.visual === false ? undefined : await visual(browser, part, o, found);
    if (!v) found.push(...(await axeDefault(browser, part, o).catch(() => [])));
    // axe joins the behaviour checks: one per rule the original violated, plus any the kit adds.
    // Without a single scan (the part never rendered) there is nothing to judge, so none are added.
    const keyboard = b.checks.map((c) => ({ ...c, kind: "keyboard" as const }));
    const axe = found.length
      ? axeChecks(found, part.axe?.rules ?? []).map((c) => ({ ...c, kind: "axe" as const }))
      : [];
    const checks = [...keyboard, ...axe];
    return {
      against: o.against,
      origin: "live",
      url: o.url,
      checkedAt: new Date().toISOString(),
      ...(o.kitHash ? { kitHash: o.kitHash } : {}),
      behaviour: { passed: checks.filter((c) => c.pass).length, total: checks.length, checks },
      visual: v ?? null,
    };
  } finally {
    await browser.close();
  }
}
