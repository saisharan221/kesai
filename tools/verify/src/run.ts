/**
 * One verification run: the behaviour suite and (optionally) the visual score, against a URL.
 * Writes nothing; `results.ts` turns runs into the file build-sites reads.
 */
import fs from "node:fs";
import path from "node:path";
import { type Browser, type BrowserContextOptions, chromium, type Page } from "playwright";
import sharp from "sharp";
import type { OriginalState, PartData } from "./data.ts";
import { applyTheme, driveState } from "./states.ts";
import { type Adapter, type CheckResult, runCheck } from "./suite.ts";
import { compare, rasterOf, type VisualScore } from "./visual.ts";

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
  /** Why the state could not be rendered: it scores 0. */
  skipped?: string;
  /** The saved render's file name, in `rendersDir`. */
  render?: string;
}

export interface Run {
  against: "kit" | "original";
  url: string;
  checkedAt: string;
  behaviour: { passed: number; total: number; checks: CheckResult[] };
  visual?: { score: number; perState: StateScore[] };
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

async function visual(browser: Browser, part: PartData, o: RunOptions) {
  const perState: StateScore[] = [];
  if (o.rendersDir) {
    fs.mkdirSync(o.rendersDir, { recursive: true });
    // A state that no longer renders must not keep an old picture.
    for (const f of fs.readdirSync(o.rendersDir)) {
      if (f.startsWith(`${o.against}-`) && f.endsWith(".webp"))
        fs.rmSync(path.join(o.rendersDir, f));
    }
  }
  for (const st of part.states) {
    const phone = st.variant === "phone";
    const viewport = phone ? PHONE : part.viewport;
    // Render at the original's pixel density (desktop 1.5×, phone 2×), so the kit's render and
    // the original crop are the same size for the same CSS box.
    const shotWidth = (await sharp(st.file).metadata()).width ?? viewport.width;
    const ctx = await browser.newContext({
      viewport,
      deviceScaleFactor: Math.round((shotWidth / viewport.width) * 100) / 100,
      isMobile: phone,
      hasTouch: phone,
      colorScheme: st.variant === "dark" ? "dark" : "light",
      reducedMotion: "reduce",
      ...o.context,
    });
    const base = { state: st.state, variant: st.variant, score: 0, structure: 0, colour: 0 };
    try {
      const page = await ctx.newPage();
      await page.goto(o.url, { waitUntil: "load", timeout: 60_000 });
      await applyTheme(page, st.variant);
      const why = await driveState(page, o.adapter, st);
      if (why) {
        perState.push({ ...base, skipped: why });
        continue;
      }
      const root = phone ? (o.adapter.phonePart ?? o.adapter.part) : o.adapter.part;
      const shot = await renderPart(page, root, st);
      let render: string | undefined;
      if (o.rendersDir) {
        render = `${o.against}-${st.state}-${st.variant}.webp`;
        await sharp(shot).webp({ quality: 80, effort: 6 }).toFile(path.join(o.rendersDir, render));
      }
      const score = await compare(await rasterOf(st.file, st.box), await rasterOf(shot));
      perState.push({ ...base, ...score, ...(render ? { render } : {}) });
    } catch (err) {
      const msg = err instanceof Error ? (err.message.split("\n")[0] ?? "") : String(err);
      perState.push({ ...base, skipped: `could not render: ${msg}`.slice(0, 200) });
    } finally {
      await ctx.close();
    }
  }
  const score = perState.length
    ? Math.round(perState.reduce((s, p) => s + p.score, 0) / perState.length)
    : 0;
  return { score, perState };
}

/**
 * The part's render. Normally its element; but a part whose root is a full-screen overlay (a
 * modal's backdrop) would compare the whole viewport with a crop of the dialog, so then the page
 * is cut to the original's measured box instead, the same crop the original got.
 */
async function renderPart(page: Page, root: string, st: OriginalState): Promise<Buffer> {
  const el = page.locator(root).first();
  const bb = await el.boundingBox();
  const vp = page.viewportSize();
  if (bb && vp && bb.width * bb.height >= 0.9 * vp.width * vp.height) {
    return page.screenshot({
      animations: "disabled",
      clip: {
        x: st.box.x * vp.width,
        y: st.box.y * vp.height,
        width: st.box.w * vp.width,
        height: st.box.h * vp.height,
      },
    });
  }
  return el.screenshot({ animations: "disabled" });
}

export async function run(part: PartData, o: RunOptions): Promise<Run> {
  const browser = await chromium.launch();
  try {
    const b = await behaviour(browser, part, o);
    const v = o.visual === false ? undefined : await visual(browser, part, o);
    return {
      against: o.against,
      url: o.url,
      checkedAt: new Date().toISOString(),
      behaviour: b,
      ...(v ? { visual: v } : {}),
    };
  } finally {
    await browser.close();
  }
}
