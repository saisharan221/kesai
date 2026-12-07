/**
 * Teardown primitives for one part of a self-hosted product: a screenshot of every state, the source
 * location read from the build-time `data-kesai-src` tags (and checked against the file), part-level
 * specs from computed styles cross-checked against the pixels, an axe run, and focus probes for
 * keyboard walkthroughs. Product scripts (`selfhost/<slug>/parts/*.ts`) drive the states.
 *
 * Output follows the Sites v2 data contract (`source`, `states`, `a11y`); raw measurements that
 * the contract has no field for go to `content/<slug>/evidence/<part>.json`.
 */
import fs from "node:fs";
import path from "node:path";
import { normalizeBox, type PartBox, type PartState, type ScreenVariant } from "@cc/core/sites";
import axe from "axe-core";
import type { Page } from "playwright";
import sharp from "sharp";
import { WEBP } from "./capture.ts";
import { stateImageFile } from "./content.ts";
import { type BackgroundCheck, type Box, crossCheckBackground } from "./crosscheck.ts";
import { CONTENT_DIR } from "./paths.ts";

export type { PartState };
export type Variant = ScreenVariant;

export interface StateShot {
  state: PartState;
  variant: Variant;
  /** `<screen>.<part>.<state>.<variant>.webp`, relative to `content/<site>/`. */
  file: string;
  /** The part's box in that screenshot, relative 0–1 (what build-sites crops). */
  box: PartBox;
  /** The part in CSS pixels of the viewport. */
  rect: { x: number; y: number; width: number; height: number };
  background: BackgroundCheck;
  note?: string;
}

/**
 * Resolve the painted background behind an element: its own, or the nearest painted ancestor's.
 * A half-transparent background (a frosted popover, portalled to the body) is laid over the
 * painted ancestors behind it until the colour is opaque, rather than read as if it were solid:
 * black at 50% over a dark page is a dark grey, not black.
 */
export function effectiveBackground(page: Page, selector: string): Promise<string> {
  return page
    .locator(selector)
    .first()
    .evaluate((el) => {
      // rgb()/rgba() in 0–255, or color(srgb|display-p3 r g b / a) in 0–1.
      const parse = (c: string): [number, number, number, number] | null => {
        const nums = (c.replace(/^color\(\s*[\w-]+/, "").match(/-?[\d.]+%?/g) ?? []).map((n) =>
          n.endsWith("%") ? Number.parseFloat(n) / 100 : Number.parseFloat(n),
        );
        if (/^rgba?\(/.test(c) && nums.length >= 3) {
          return [nums[0] ?? 0, nums[1] ?? 0, nums[2] ?? 0, nums[3] ?? 1];
        }
        if (/^color\(/.test(c) && nums.length >= 3) {
          return [(nums[0] ?? 0) * 255, (nums[1] ?? 0) * 255, (nums[2] ?? 0) * 255, nums[3] ?? 1];
        }
        return null;
      };
      const layers: [number, number, number, number][] = [];
      for (let n: Element | null = el; n; n = n.parentElement) {
        const raw = getComputedStyle(n).backgroundColor;
        const c = raw ? parse(raw) : null;
        if (!c || c[3] <= 0) continue;
        // An unparseable but painted colour: keep the old answer, the colour as given.
        if (layers.length === 0 && c[3] >= 1) return raw;
        layers.push(c);
        if (c[3] >= 1) break;
      }
      if (layers.length === 0) return "rgb(255, 255, 255)";
      let [r, g, b] = [255, 255, 255];
      const last = layers[layers.length - 1];
      if (last && last[3] >= 1) [r, g, b] = [last[0], last[1], last[2]];
      for (let i = layers.length - (last && last[3] >= 1 ? 2 : 1); i >= 0; i--) {
        const [lr, lg, lb, la] = layers[i] ?? [0, 0, 0, 0];
        r = lr * la + r * (1 - la);
        g = lg * la + g * (1 - la);
        b = lb * la + b * (1 - la);
      }
      return `rgb(${Math.round(r)}, ${Math.round(g)}, ${Math.round(b)})`;
    });
}

/**
 * Screenshot the whole viewport with the part in one state and save it where build-sites expects
 * it (`content/<site>/<screen>.<part>.<state>.<variant>.webp`), with the part's measured box (plus
 * `pad` px). The part's computed background is checked against the pixels inside the part.
 */
/** Jump every finite CSS/Web animation to its end state (infinite ones are left alone). */
export async function finishAnimations(page: Page): Promise<void> {
  await page
    .evaluate(() => {
      for (const a of document.getAnimations()) {
        const timing = a.effect?.getComputedTiming();
        if (timing && timing.endTime !== Number.POSITIVE_INFINITY) {
          try {
            a.finish();
          } catch {
            // not finishable: leave it
          }
        }
      }
    })
    .catch(() => {});
}

export async function shootState(
  page: Page,
  opts: {
    site: string;
    screen: string;
    part: string;
    selector: string;
    state: PartState;
    variant: Variant;
    pad?: number;
    note?: string;
  },
): Promise<StateShot> {
  const pad = opts.pad ?? 0;
  const el = page.locator(opts.selector).first();
  await el.waitFor({ state: "visible", timeout: 15_000 });
  // Finish open animations first. FREEZE_CSS pauses them where they are (a dialog at
  // scale(0.9)), and the screenshot below fast-forwards them: measuring before that would box the
  // part smaller than it is drawn.
  await finishAnimations(page);
  const rect = await el.boundingBox();
  const vp = page.viewportSize();
  if (!rect || !vp) throw new Error(`${opts.part}/${opts.state}: ${opts.selector} has no box`);
  const png = await page.screenshot({ type: "png", animations: "disabled", caret: "hide" });
  const left = Math.max(0, rect.x - pad);
  const top = Math.max(0, rect.y - pad);
  const right = Math.min(vp.width, rect.x + rect.width + pad);
  const bottom = Math.min(vp.height, rect.y + rect.height + pad);
  const box = normalizeBox({
    x: left / vp.width,
    y: top / vp.height,
    w: (right - left) / vp.width,
    h: (bottom - top) / vp.height,
  });
  const file = stateImageFile(opts.site, opts.screen, opts.part, opts.state, opts.variant);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  await sharp(png).webp(WEBP).toFile(file);
  const inner: Box = {
    x: rect.x / vp.width,
    y: rect.y / vp.height,
    w: rect.width / vp.width,
    h: rect.height / vp.height,
  };
  const background = await crossCheckBackground({
    measured: await effectiveBackground(page, opts.selector),
    image: png,
    box: inner,
    variant: opts.variant,
  });
  console.log(
    `[teardown] ${opts.part} ${opts.state}/${opts.variant} → ${path.relative(".", file)}  bg ${background.measured} vs ${background.observed} ${background.pass ? "ok" : `FAIL (${background.note})`}`,
  );
  return {
    state: opts.state,
    variant: opts.variant,
    file: path.relative(path.join(CONTENT_DIR, opts.site), file),
    box,
    rect: { x: rect.x, y: rect.y, width: rect.width, height: rect.height },
    background,
    ...(opts.note ? { note: opts.note } : {}),
  };
}

// ---------------------------------------------------------------------------------------------
// Source location from the build-time tags, verified against the checkout.

export interface SourceRef {
  path: string;
  line: number;
  component: string;
  url: string;
}

export interface SourceCheck extends SourceRef {
  /** The tag the DOM element came from (`div`, `StyledFoo`). */
  element: string;
  /** The source line, as found in the checkout at the pinned commit. */
  text: string;
  verified: boolean;
}

export async function sourceOf(
  page: Page,
  selector: string,
  repo: { url: string; commit: string; checkout: string },
): Promise<SourceCheck> {
  const tag = await page
    .locator(selector)
    .first()
    .evaluate((el) => ({
      src: el.getAttribute("data-kesai-src"),
      component: el.getAttribute("data-kesai-component"),
      el: el.getAttribute("data-kesai-el") ?? el.tagName.toLowerCase(),
    }));
  if (!tag.src) throw new Error(`${selector} has no data-kesai-src: is the overlay build running?`);
  const [file, lineText] = tag.src.split(/:(?=\d+$)/);
  const line = Number(lineText);
  const lines = fs.readFileSync(path.join(repo.checkout, file ?? ""), "utf8").split("\n");
  const text = (lines[line - 1] ?? "").trim();
  return {
    path: file ?? "",
    line,
    component: tag.component ?? "",
    url: `${repo.url}/blob/${repo.commit}/${file}#L${line}`,
    element: tag.el,
    text,
    verified:
      text.startsWith(`<${tag.el}`) || text.includes(`<${tag.el} `) || text.includes(`<${tag.el}>`),
  };
}

// ---------------------------------------------------------------------------------------------
// Part specs: computed styles of the part root and, optionally, one item inside it.

export interface ElementSpecs {
  width: number;
  height: number;
  background: string;
  color: string;
  fontFamily: string;
  fontSize: string;
  fontWeight: string;
  lineHeight: string;
  padding: string;
  borderRadius: string;
  border: string;
  boxShadow: string;
  gap: string;
}

export function elementSpecs(page: Page, selector: string): Promise<ElementSpecs> {
  return page
    .locator(selector)
    .first()
    .evaluate((el) => {
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return {
        width: Math.round(r.width * 10) / 10,
        height: Math.round(r.height * 10) / 10,
        background: cs.backgroundColor,
        color: cs.color,
        fontFamily: cs.fontFamily,
        fontSize: cs.fontSize,
        fontWeight: cs.fontWeight,
        lineHeight: cs.lineHeight,
        padding: cs.padding,
        borderRadius: cs.borderRadius,
        border: `${cs.borderTopWidth} ${cs.borderTopStyle} ${cs.borderTopColor}`,
        boxShadow: cs.boxShadow,
        gap: cs.gap,
      };
    });
}

// ---------------------------------------------------------------------------------------------
// Accessibility

export interface AxeResult {
  violations: {
    id: string;
    impact: string | null;
    help: string;
    nodes: number;
    targets: string[];
  }[];
  passes: number;
  incomplete: number;
  checkedAt: string;
}

export async function runAxe(page: Page, include: string): Promise<AxeResult> {
  if (!(await page.evaluate(() => "axe" in window)))
    await page.addScriptTag({ content: axe.source });
  const result = await page.evaluate(async (sel) => {
    // biome-ignore lint/suspicious/noExplicitAny: axe is injected at runtime
    const w = window as any;
    const r = await w.axe.run({ include: [sel] }, { resultTypes: ["violations"] });
    return {
      violations: r.violations.map(
        (v: {
          id: string;
          impact: string | null;
          help: string;
          nodes: { target: string[] }[];
        }) => ({
          id: v.id,
          impact: v.impact,
          help: v.help,
          nodes: v.nodes.length,
          targets: v.nodes.slice(0, 5).map((n) => n.target.join(" ")),
        }),
      ),
      passes: r.passes.length,
      incomplete: r.incomplete.length,
    };
  }, include);
  return { ...result, checkedAt: new Date().toISOString() };
}

/** What has focus right now, described for a keyboard log. */
export function focused(page: Page): Promise<{
  tag: string;
  role: string | null;
  name: string;
  src: string | null;
  inside: boolean;
}> {
  return page.evaluate(() => {
    const el = document.activeElement as HTMLElement | null;
    if (!el || el === document.body)
      return { tag: "body", role: null, name: "", src: null, inside: false };
    const label =
      el.getAttribute("aria-label") ?? el.getAttribute("placeholder") ?? el.textContent ?? "";
    return {
      tag: el.tagName.toLowerCase(),
      role: el.getAttribute("role"),
      name: label.trim().replace(/\s+/g, " ").slice(0, 60),
      src: el.closest("[data-kesai-src]")?.getAttribute("data-kesai-src") ?? null,
      inside: false,
    };
  });
}

export function writeEvidence(site: string, part: string, evidence: unknown): string {
  const file = path.join(CONTENT_DIR, site, "evidence", `${part}.json`);
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, `${JSON.stringify(evidence, null, 2)}\n`);
  return file;
}
