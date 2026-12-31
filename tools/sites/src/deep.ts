/**
 * Deeper capture for a self-hosted part: what an implementer needs beyond screenshots.
 *
 * - `measurePart`: spacing, radius, type, colour, size per anatomy element from computed styles,
 *   each with the source line that sets it when one can be found and checked (`source` is left
 *   out rather than guessed), plus transitions and animations read with reduced motion off.
 * - `recordFlow`: a short keyboard flow recorded as webm, a cropped frame per step, and what a
 *   virtual screen reader announced after each step.
 *
 * Shapes follow the proposal sent to the coordinator for B's contract (`measured`, `recordings`,
 * `a11y.screenReader`); until the schema has them they are written to the part's evidence file.
 */
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { normalizeBox, type PartBox, type ScreenVariant } from "@cc/core/sites";
import type { Browser, CDPSession, Page } from "playwright";
import sharp from "sharp";
import { cropMargin, cropRect } from "./build.ts";
import { newCaptureContext, WEBP } from "./capture.ts";
import type { CropMargin } from "./content.ts";
import { CONTENT_DIR } from "./paths.ts";
import { screenReaderTool, spokenSince, startScreenReader } from "./screenreader.ts";
import { findFfmpeg, slimRecording } from "./slim.ts";
import { parseColor, toHex } from "./specs.ts";

// ---------------------------------------------------------------------------------------------
// Measured values

export const MEASURED_PROPERTIES = [
  "padding",
  "gap",
  "radius",
  "fontSize",
  "fontWeight",
  "lineHeight",
  "color",
  "background",
  "border",
  "shadow",
  "height",
  "width",
] as const;
export type MeasuredProperty = (typeof MEASURED_PROPERTIES)[number];

type Declared = MeasuredProperty | "transition" | "animation";

/** CSS declarations that can set each measured property (longhands and shorthands). */
const DECLARES: Record<Declared, RegExp> = {
  transition: /^transition(-(property|duration|timing-function|delay))?$/,
  animation: /^animation(-(name|duration|timing-function|delay))?$/,
  padding: /^padding(-(top|right|bottom|left|inline|block)(-(start|end))?)?$/,
  gap: /^(gap|row-gap|column-gap|grid-gap)$/,
  radius: /^border(-(top|bottom)-(left|right))?-radius$/,
  fontSize: /^(font-size|font)$/,
  fontWeight: /^(font-weight|font)$/,
  lineHeight: /^(line-height|font)$/,
  color: /^color$/,
  background: /^background(-color)?$/,
  border: /^border(-(top|right|bottom|left))?(-(width|style|color))?$/,
  shadow: /^box-shadow$/,
  height: /^(height|min-height|block-size)$/,
  width: /^(width|max-width|min-width|inline-size)$/,
};

export interface SourceLine {
  path: string;
  line: number;
}

/** A source line plus the design token it reads (`var(--island-bg-color)` → `--island-bg-color`). */
type Found = SourceLine & { token?: string };

const tokenOf = (line: string) => /var\((--[\w-]+)/.exec(line)?.[1];

export interface MeasuredValue {
  element: string;
  property: MeasuredProperty;
  value: string;
  state?: string;
  variant?: ScreenVariant;
  source?: SourceLine;
  /** The CSS custom property the declaration reads, when it reads one. */
  token?: string;
}

export interface MotionValue {
  element: string;
  property: string;
  durationMs: number;
  easing: string;
  delayMs?: number;
  trigger: string;
  source?: SourceLine;
}

/** The evidence schema's cap on motion entries per part. */
export const MAX_MOTION = 60;

/**
 * One entry per element and timing: Tailwind's `transition` lists a dozen properties with the same
 * duration and easing, which would otherwise fill the record with near-identical rows. Merged
 * entries name their properties in one string (at most 120 characters, the rest counted), keep
 * the first one's source line, and the list is capped at `MAX_MOTION`.
 */
export function collapseMotion(motion: MotionValue[]): MotionValue[] {
  const groups = new Map<string, MotionValue[]>();
  for (const m of motion) {
    const key = [m.element, m.durationMs, m.easing, m.delayMs ?? 0, m.trigger].join("|");
    groups.set(key, [...(groups.get(key) ?? []), m]);
  }
  const out: MotionValue[] = [];
  for (const group of groups.values()) {
    const [first] = group;
    if (!first) continue;
    if (group.length === 1) {
      out.push(first);
      continue;
    }
    const names = [...new Set(group.map((m) => m.property))];
    let property = "";
    let shown = 0;
    for (const name of names) {
      const rest = names.length - shown - 1;
      const next = property ? `${property}, ${name}` : name;
      if (next.length + (rest ? ` (+${rest} more)`.length : 0) > 120) break;
      property = next;
      shown++;
    }
    if (shown < names.length) property += ` (+${names.length - shown} more)`;
    const source = group.find((m) => m.source)?.source;
    out.push({ ...first, property, ...(source ? { source } : {}) });
  }
  return out.slice(0, MAX_MOTION);
}

/** Where an anatomy element sits on the part's crop (see `measureElements`). */
export interface MeasuredElement {
  element: string;
  /** 0–1 of the crop image, like a `PartBox` on a screenshot. */
  rect: PartBox;
  variant: ScreenVariant;
}

export interface Measured {
  values: MeasuredValue[];
  motion: MotionValue[];
  /** Element boxes on the default-state crop, per variant; absent on older captures. */
  elements?: MeasuredElement[];
  checkedAt: string;
}

export interface AnatomyEntry {
  /** Name in the dossier: "dialog", "key", "row". */
  element: string;
  selector: string;
  /** What starts this element's motion, if it has any ("open", "hover", "highlight"). */
  trigger?: string;
  /**
   * Repo-relative stylesheet a CSS-module class comes from. Hashed module classes
   * (`_root_1bj9c_2`) do not name their file; without this a value is only sourced when exactly
   * one module file has the rule.
   */
  styleFile?: string;
}

export interface MeasureOptions {
  /** The product checkout at the pinned commit, to resolve and check source lines. */
  checkout: string;
  /** Repo-relative folders whose `.scss`/`.css` files may define the winning rules. */
  styleRoots?: string[];
  state?: string;
  variant?: ScreenVariant;
}

const ms = (s: string) => {
  const v = s.trim();
  if (v.endsWith("ms")) return Number.parseFloat(v);
  if (v.endsWith("s")) return Number.parseFloat(v) * 1000;
  return Number.parseFloat(v) || 0;
};
const px = (v: string) => Number.parseFloat(v) || 0;
const hexOr = (v: string) => {
  const rgb = parseColor(v);
  return rgb ? toHex(rgb) : v;
};

interface Computed {
  values: Partial<Record<MeasuredProperty, string>>;
  transitions: { property: string; durationMs: number; easing: string; delayMs: number }[];
  animations: { name: string; durationMs: number; easing: string; delayMs: number }[];
  styled: { el: string | null; src: string | null };
}

async function computed(page: Page, selector: string): Promise<Computed | null> {
  const raw = await page
    .locator(selector)
    .first()
    .evaluate((el) => {
      const cs = getComputedStyle(el);
      const r = el.getBoundingClientRect();
      return {
        padding: cs.padding,
        gap: cs.gap,
        radius: cs.borderRadius,
        fontSize: cs.fontSize,
        fontWeight: cs.fontWeight,
        lineHeight: cs.lineHeight,
        color: cs.color,
        background: cs.backgroundColor,
        borderTopWidth: cs.borderTopWidth,
        borderTopStyle: cs.borderTopStyle,
        borderTopColor: cs.borderTopColor,
        shadow: cs.boxShadow,
        height: `${Math.round(r.height * 10) / 10}px`,
        width: `${Math.round(r.width * 10) / 10}px`,
        tProperty: cs.transitionProperty,
        tDuration: cs.transitionDuration,
        tEasing: cs.transitionTimingFunction,
        tDelay: cs.transitionDelay,
        aName: cs.animationName,
        aDuration: cs.animationDuration,
        aEasing: cs.animationTimingFunction,
        aDelay: cs.animationDelay,
        el: el.getAttribute("data-kesai-el"),
        src: el.getAttribute("data-kesai-src"),
      };
    })
    .catch(() => null);
  if (!raw) return null;
  const values: Computed["values"] = {
    height: raw.height,
    width: raw.width,
    fontSize: raw.fontSize,
    fontWeight: raw.fontWeight,
    lineHeight: raw.lineHeight,
    color: hexOr(raw.color),
  };
  if (raw.padding && raw.padding !== "0px") values.padding = raw.padding;
  if (raw.gap && raw.gap !== "normal" && raw.gap !== "0px") values.gap = raw.gap;
  if (raw.radius && raw.radius !== "0px") values.radius = raw.radius;
  const bg = parseColor(raw.background);
  if (bg) values.background = toHex(bg);
  // Wide-gamut colours (`color(display-p3 …)`) do not parse: keep them as computed.
  else if (/^color\(/.test(raw.background) && !/\/\s*0\)$/.test(raw.background)) {
    values.background = raw.background;
  }
  if (px(raw.borderTopWidth) > 0 && raw.borderTopStyle !== "none") {
    values.border = `${raw.borderTopWidth} ${raw.borderTopStyle} ${hexOr(raw.borderTopColor)}`;
  }
  if (raw.shadow && raw.shadow !== "none") values.shadow = raw.shadow;
  const list = (s: string) => s.split(/,(?![^(]*\))/).map((x) => x.trim());
  const pick = <T>(arr: T[], i: number) => arr[i % arr.length] as T;
  const tProps = list(raw.tProperty);
  const tDur = list(raw.tDuration);
  const tEase = list(raw.tEasing);
  const tDelay = list(raw.tDelay);
  const transitions = tProps
    .map((property, i) => ({
      property,
      durationMs: ms(pick(tDur, i)),
      easing: pick(tEase, i),
      delayMs: ms(pick(tDelay, i)),
    }))
    .filter((t) => t.durationMs > 0 && t.property !== "none");
  const aNames = list(raw.aName);
  const aDur = list(raw.aDuration);
  const aEase = list(raw.aEasing);
  const aDelay = list(raw.aDelay);
  const animations = aNames
    .map((name, i) => ({
      name,
      durationMs: ms(pick(aDur, i)),
      easing: pick(aEase, i),
      delayMs: ms(pick(aDelay, i)),
    }))
    .filter((a) => a.name !== "none" && a.durationMs > 0);
  return { values, transitions, animations, styled: { el: raw.el, src: raw.src } };
}

// --- source resolution ---------------------------------------------------------------------

/** Lines of a block opened on `start` (the line holding `{` or a template's opening backtick). */
function blockLines(lines: string[], start: number, open: "{" | "`"): number[] {
  const out: number[] = [];
  if (open === "`") {
    for (let i = start + 1; i < lines.length; i++) {
      if ((lines[i] ?? "").includes("`")) break;
      out.push(i);
    }
    return out;
  }
  let depth = 0;
  for (let i = start; i < lines.length; i++) {
    const line = lines[i] ?? "";
    for (const ch of line) {
      if (ch === "{") depth++;
      if (ch === "}") depth--;
    }
    // Only declarations directly in this block (depth 1 after the opening line).
    if (i > start && depth === 1 && !line.includes("{")) out.push(i);
    if (i > start && depth <= 0) break;
  }
  return out;
}

const DECL = /^\s*([a-z-]+)\s*:/;

function findDeclaration(lines: string[], block: number[], property: Declared): number {
  for (const i of block) {
    const m = DECL.exec(lines[i] ?? "");
    if (m?.[1] && DECLARES[property].test(m[1])) return i;
  }
  return -1;
}

/** `const StyledFoo = styled…` in the element's file (or its package), linaria/wyw style. */
function styledSource(
  checkout: string,
  styled: { el: string | null; src: string | null },
  property: Declared,
): Found | undefined {
  if (!styled.el || !styled.src || !/^Styled/.test(styled.el)) return undefined;
  const file = styled.src.replace(/:\d+$/, "");
  const candidates = [file];
  const read = (rel: string) => {
    try {
      return fs.readFileSync(path.join(checkout, rel), "utf8").split("\n");
    } catch {
      return null;
    }
  };
  for (const rel of candidates) {
    const lines = read(rel);
    if (!lines) continue;
    const decl = lines.findIndex((l) =>
      new RegExp(`\\b(const|let)\\s+${styled.el}\\s*=\\s*styled`).test(l),
    );
    if (decl < 0) continue;
    // A typed `styled.div<{ … }>` puts the opening backtick a few lines down.
    const open = lines.slice(decl, decl + 12).findIndex((l) => l.includes("`"));
    if (open < 0) continue;
    const found = findDeclaration(lines, blockLines(lines, decl + open, "`"), property);
    if (found >= 0) return { path: rel, line: found + 1, token: tokenOf(lines[found] ?? "") };
  }
  return undefined;
}

/**
 * Props and utility classes on the element's own JSX that set a property. Design systems built on
 * props (`<Grid padding="2">`, `<Text weight="bold">`) or Tailwind classes (`className="gap-2"`)
 * have no stylesheet rule in the product: the line that sets the value is the element's own tag.
 */
const PROP_SETS: Partial<Record<Declared, RegExp>> = {
  padding: /\bpadding(X|Y|Top|Bottom|Left|Right)?=|["'\s`]p[xytrbl]?-[\d[]/,
  gap: /\bgap(X|Y)?(=|[\s>]|$)|["'\s`]gap(-[xy])?-[\d[]/,
  radius: /\bborderRadius\b|["'\s`]rounded(-[\w[]+)?["'\s`]/,
  fontSize: /\bsize=|["'\s`]text-(xs|sm|base|lg|[2-9]?xl)\b/,
  fontWeight: /\bweight=|["'\s`]font-(thin|light|normal|medium|semibold|bold|black)\b/,
  color: /\bcolor=/,
  background: /\bbackgroundColor=|["'\s`]bg-[a-z]/,
  border: /\bborder(Color)?(=|[\s>]|$)/,
  shadow: /\bshadow=|["'\s`]shadow(-[\w[]+)?["'\s`]/,
};

export function propSource(
  checkout: string,
  own: { src: string | null },
  property: Declared,
): Found | undefined {
  const re = PROP_SETS[property];
  const m = own.src ? /^(.*):(\d+)$/.exec(own.src) : null;
  if (!re || !m?.[1] || !m[2]) return undefined;
  let lines: string[];
  try {
    lines = fs.readFileSync(path.join(checkout, m[1]), "utf8").split("\n");
  } catch {
    return undefined;
  }
  // The opening tag: from its line to the first line that ends it (`>` not part of `=>`).
  const start = Number(m[2]) - 1;
  for (let i = start; i < Math.min(lines.length, start + 30); i++) {
    const line = lines[i] ?? "";
    const text = i === start ? line.slice(line.indexOf("<")) : line;
    if (re.test(text)) return { path: m[1], line: i + 1, token: tokenOf(line) };
    if (/(^|[^=])>\s*(\{.*)?$|\/>/.test(text.replace(/=>/g, ""))) break;
  }
  return undefined;
}

let styleIndex: { root: string; files: { rel: string; lines: string[] }[] } | undefined;

function styleFiles(checkout: string, roots: string[]): { rel: string; lines: string[] }[] {
  const key = `${checkout}|${roots.join(",")}`;
  if (styleIndex?.root === key) return styleIndex.files;
  const files: { rel: string; lines: string[] }[] = [];
  const walk = (dir: string) => {
    for (const ent of fs.readdirSync(dir, { withFileTypes: true })) {
      if (ent.name === "node_modules" || ent.name.startsWith(".")) continue;
      const full = path.join(dir, ent.name);
      if (ent.isDirectory()) walk(full);
      else if (/\.(s?css)$/.test(ent.name)) {
        files.push({
          rel: path.relative(checkout, full).split(path.sep).join("/"),
          lines: fs.readFileSync(full, "utf8").split("\n"),
        });
      }
    }
  };
  for (const r of roots) walk(path.join(checkout, r));
  styleIndex = { root: key, files };
  return files;
}

/**
 * The SCSS rule that sets `property`: Chrome reports which rule wins (CSS.getMatchedStylesForNode),
 * and its last class is found in the source, as `.Block__elem` or BEM-nested `&__elem` inside
 * `.Block`. Pseudo-classes (`:hover`) are looked up as nested `&:hover` blocks.
 */
async function ruleSource(
  cdp: CDPSession,
  page: Page,
  selector: string,
  property: Declared,
  checkout: string,
  roots: string[],
  computedValue?: string,
  styleFile?: string,
): Promise<Found | undefined> {
  const doc = (await cdp.send("DOM.getDocument", { depth: 0 })) as { root: { nodeId: number } };
  // Resolve the same element Playwright measured (first match).
  const handle = await page.locator(selector).first().elementHandle();
  if (!handle) return undefined;
  const marker = `kesai-m-${Math.random().toString(36).slice(2)}`;
  await handle.evaluate((el, m) => el.setAttribute("data-kesai-measure", m), marker);
  try {
    const { nodeId } = (await cdp.send("DOM.querySelector", {
      nodeId: doc.root.nodeId,
      selector: `[data-kesai-measure="${marker}"]`,
    })) as { nodeId: number };
    if (!nodeId) return undefined;
    const matched = (await cdp.send("CSS.getMatchedStylesForNode", { nodeId })) as {
      matchedCSSRules?: {
        rule: {
          origin: string;
          selectorList: { selectors: { text: string }[] };
          style: { cssProperties: { name: string; value: string; disabled?: boolean }[] };
        };
        matchingSelectors: number[];
      }[];
    };
    const rules = (matched.matchedCSSRules ?? []).filter((r) => r.rule.origin === "regular");
    for (let i = rules.length - 1; i >= 0; i--) {
      const r = rules[i];
      if (!r) continue;
      const sets = r.rule.style.cssProperties.some(
        (p) => !p.disabled && DECLARES[property].test(p.name),
      );
      if (!sets) continue;
      const sel = r.rule.selectorList.selectors[r.matchingSelectors[0] ?? 0]?.text ?? "";
      const found = locateRule(
        sel,
        property,
        styleFiles(checkout, roots),
        computedValue,
        styleFile,
      );
      if (found) return found;
      return undefined; // the winning rule was not found in source: do not fall back to a loser
    }
    return undefined;
  } finally {
    await handle.evaluate((el) => el.removeAttribute("data-kesai-measure")).catch(() => {});
  }
}

/** Classes named by the blocks enclosing line `i` (`.Modal`, `&.animations-disabled`). */
function enclosingClasses(lines: string[], i: number): string[] {
  const out: string[] = [];
  let depth = 0;
  for (let j = i - 1; j >= 0; j--) {
    const line = lines[j] ?? "";
    for (const ch of line) {
      if (ch === "}") depth++;
      if (ch === "{") depth--;
    }
    if (depth < 0) {
      for (const m of line.matchAll(/(?:^|[\s,&>+~(])\.([A-Za-z0-9_-]+)/g)) out.push(m[1] ?? "");
      depth = 0;
    }
  }
  return out;
}

/** `_root_1bj9c_2` → `root`: Vite's CSS-module class names (`_[local]_[hash]_[n]`). */
const MODULE_CLASS = /\._([A-Za-z][A-Za-z0-9-]*?)_[A-Za-z0-9-]{5}_\d+(?![\w-])/g;

export function locateRule(
  rawSelector: string,
  property: Declared,
  allFiles: { rel: string; lines: string[] }[],
  computedValue?: string,
  styleFile?: string,
): Found | undefined {
  const isModule = new RegExp(MODULE_CLASS.source).test(rawSelector);
  const selector = rawSelector.replace(MODULE_CLASS, ".$1");
  const files = isModule
    ? allFiles.filter((f) => (styleFile ? f.rel === styleFile : /\.module\.s?css$/.test(f.rel)))
    : allFiles;
  // Module class names are local (`.root` is in many files): only a single hit is trusted.
  const hits: Found[] = [];
  const allClasses = new Set([...selector.matchAll(/\.([A-Za-z0-9_-]+)/g)].map((m) => m[1] ?? ""));
  const last =
    selector
      .trim()
      .split(/\s+|>|\+|~/)
      .filter(Boolean)
      .pop() ?? "";
  const classes = [...last.matchAll(/\.([A-Za-z0-9_-]+)/g)].map((m) => m[1] ?? "");
  const bare = last.replace(/\.[A-Za-z0-9_-]+/g, "");
  const pseudo = /(:[a-z-]+(\([^)]*\))?)+$/.exec(bare.replace(/\[[^\]]*\]/g, ""))?.[0];
  // `[data-highlighted]` on the element: a nested `&[data-highlighted]` block in SCSS.
  const attr = /\[([A-Za-z0-9_-]+)/.exec(bare)?.[1];
  for (const cls of [...classes].reverse()) {
    const bem = /^(.+?)((?:__|--)[A-Za-z0-9-]+)$/.exec(cls);
    for (const f of files) {
      const starts: number[] = [];
      f.lines.forEach((l, i) => {
        const literal = new RegExp(`\\.${cls}(?![\\w-])[^{,]*[{,]`).test(l);
        const nested =
          bem?.[2] &&
          new RegExp(`&${bem[2]}(?![\\w-])[^{,]*[{,]`).test(l) &&
          f.lines.some((x) => x.includes(`.${bem[1]}`));
        if (literal || nested) starts.push(i);
      });
      for (const s of starts) {
        // The block must sit under the selector's own classes: `.x.animations-disabled .y` is a
        // different rule from `.x .y` even though both end in `.y`.
        const outer = [
          ...enclosingClasses(f.lines, s),
          ...[...(f.lines[s] ?? "").matchAll(/\.([A-Za-z0-9_-]+)/g)].map((m) => m[1] ?? ""),
        ];
        if (outer.some((c) => c && !allClasses.has(c) && !bemPrefixOf(c, allClasses))) continue;
        let at = s;
        if (attr && !(f.lines[s] ?? "").includes(`[${attr}`)) {
          const inner = blockLinesAll(f.lines, s).find((i) =>
            (f.lines[i] ?? "").includes(`&[${attr}`),
          );
          if (inner === undefined) continue;
          at = inner;
        }
        // A pseudo state lives in a nested `&:hover {` block (or on the selector line itself).
        if (pseudo && !(f.lines[at] ?? "").includes(pseudo)) {
          const inner = blockLinesAll(f.lines, at).find((i) =>
            (f.lines[i] ?? "").includes(`&${pseudo}`),
          );
          if (inner === undefined) continue;
          at = inner;
        }
        const found = findDeclaration(f.lines, blockLines(f.lines, at, "{"), property);
        if (found < 0) continue;
        const declared = (f.lines[found] ?? "").split(":").slice(1).join(":").trim();
        if (/^none\b/.test(declared) && computedValue && !/^none\b/.test(computedValue)) continue;
        const hit = { path: f.rel, line: found + 1, token: tokenOf(f.lines[found] ?? "") };
        if (!isModule) return hit;
        if (!hits.some((h) => h.path === hit.path)) hits.push(hit);
        break;
      }
    }
    if (isModule && hits.length) break;
  }
  return isModule && hits.length === 1 ? hits[0] : undefined;
}

/** `.HelpDialog` encloses `&__key` for `.HelpDialog__key`: a BEM block of a selector class. */
const bemPrefixOf = (c: string, classes: Set<string>) =>
  [...classes].some((x) => x.startsWith(`${c}__`) || x.startsWith(`${c}--`));

function blockLinesAll(lines: string[], start: number): number[] {
  const out: number[] = [];
  let depth = 0;
  for (let i = start; i < lines.length; i++) {
    for (const ch of lines[i] ?? "") {
      if (ch === "{") depth++;
      if (ch === "}") depth--;
    }
    if (i > start) out.push(i);
    if (i > start && depth <= 0) break;
  }
  return out;
}

/** Measure every anatomy element in the page's current state. */
export async function measurePart(
  page: Page,
  anatomy: AnatomyEntry[],
  options: MeasureOptions,
): Promise<Measured> {
  // Motion is read with reduced motion off; the capture contexts ask for reduce.
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const cdp = await page.context().newCDPSession(page);
  await cdp.send("DOM.enable");
  await cdp.send("CSS.enable");
  const roots = options.styleRoots ?? [];
  const values: MeasuredValue[] = [];
  const motion: MotionValue[] = [];
  try {
    for (const a of anatomy) {
      const c = await computed(page, a.selector);
      if (!c) continue;
      const sourceFor = async (property: Declared, value?: string) =>
        styledSource(options.checkout, c.styled, property) ??
        propSource(options.checkout, c.styled, property) ??
        (roots.length
          ? await ruleSource(
              cdp,
              page,
              a.selector,
              property,
              options.checkout,
              roots,
              value,
              a.styleFile,
            )
          : undefined);
      const motionSrc = async (kind: "transition" | "animation", value: string) => {
        const f = await sourceFor(kind, value);
        return f ? { source: { path: f.path, line: f.line } } : {};
      };
      for (const property of MEASURED_PROPERTIES) {
        const value = c.values[property];
        if (value === undefined) continue;
        const found =
          property === "height" || property === "width"
            ? undefined
            : await sourceFor(property, value);
        values.push({
          element: a.element,
          property,
          value,
          ...(options.state && options.state !== "default" ? { state: options.state } : {}),
          ...(options.variant && options.variant !== "light" ? { variant: options.variant } : {}),
          ...(found ? { source: { path: found.path, line: found.line } } : {}),
          ...(found?.token ? { token: found.token } : {}),
        });
      }
      for (const t of c.transitions) {
        motion.push({
          element: a.element,
          property: t.property,
          durationMs: t.durationMs,
          easing: t.easing,
          ...(t.delayMs ? { delayMs: t.delayMs } : {}),
          trigger: a.trigger ?? "state change",
          ...(await motionSrc("transition", t.property)),
        });
      }
      for (const an of c.animations) {
        motion.push({
          element: a.element,
          property: `animation ${an.name}`,
          durationMs: an.durationMs,
          easing: an.easing,
          ...(an.delayMs ? { delayMs: an.delayMs } : {}),
          trigger: a.trigger ?? "mount",
          ...(await motionSrc("animation", an.name)),
        });
      }
    }
  } finally {
    await cdp.detach().catch(() => {});
    await page.emulateMedia({ reducedMotion: "reduce" });
  }
  return { values, motion: collapseMotion(motion), checkedAt: new Date().toISOString() };
}

/**
 * Source lines for motion: the `transition:`/`animation:` declaration of the rule or styled block
 * that defines it. Resolved separately because motion is read per element, not per property.
 */
export function motionSource(
  checkout: string,
  file: string,
  match: RegExp,
): SourceLine | undefined {
  try {
    const lines = fs.readFileSync(path.join(checkout, file), "utf8").split("\n");
    const i = lines.findIndex((l) => match.test(l));
    return i >= 0 ? { path: file, line: i + 1 } : undefined;
  } catch {
    return undefined;
  }
}

// ---------------------------------------------------------------------------------------------
// Element boxes: where each anatomy element sits on the part's crop

/** Variants whose values are measured: element boxes are recorded for the same ones. */
export const ELEMENT_VARIANTS: readonly ScreenVariant[] = ["light", "dark"];

/** The crop build-sites cuts for a part, in screenshot pixels, and the screenshot's scale. */
export interface CropFrame {
  left: number;
  top: number;
  width: number;
  height: number;
  /** Screenshot pixels per CSS pixel (1.5 on desktop captures). */
  scale: number;
}

type CssRect = { x: number; y: number; width: number; height: number };

/**
 * The crop of `box` on a state screenshot, exactly as build-sites cuts it (`cropRect` with the
 * part's margin), so a box measured against it lands on the published image.
 */
export async function cropFrame(
  screenshot: string,
  box: PartBox,
  margin: CropMargin,
  viewport: { width: number },
): Promise<CropFrame> {
  const meta = await sharp(screenshot).metadata();
  if (!meta.width || !meta.height) throw new Error(`${screenshot}: unreadable image`);
  return {
    ...cropRect(box, meta.width, meta.height, margin),
    scale: meta.width / viewport.width,
  };
}

/**
 * A viewport rect (CSS px) as a box on the crop, 0–1 of the crop. Clipped to the crop; undefined
 * when less than a pixel of it is inside (an element the crop does not show).
 */
export function rectInCrop(rect: CssRect, frame: CropFrame): PartBox | undefined {
  const left = Math.max(frame.left, rect.x * frame.scale);
  const top = Math.max(frame.top, rect.y * frame.scale);
  const right = Math.min(frame.left + frame.width, (rect.x + rect.width) * frame.scale);
  const bottom = Math.min(frame.top + frame.height, (rect.y + rect.height) * frame.scale);
  if (right - left < 1 || bottom - top < 1) return undefined;
  return normalizeBox({
    x: (left - frame.left) / frame.width,
    y: (top - frame.top) / frame.height,
    w: (right - left) / frame.width,
    h: (bottom - top) / frame.height,
  });
}

/**
 * The box of every anatomy element on the part's crop, in the page's current state: the same
 * element `measurePart` reads (the selector's first match), cut to what shows of it (a list
 * taller than its scroll area ends where the scroll area does). Elements that are missing, not
 * rendered or outside the crop are left out, never placed by guess.
 */
export async function measureElements(
  page: Page,
  anatomy: AnatomyEntry[],
  frame: CropFrame,
  variant: ScreenVariant,
): Promise<MeasuredElement[]> {
  const out: MeasuredElement[] = [];
  for (const a of anatomy) {
    const el = page.locator(a.selector).first();
    if (!(await el.count())) continue;
    const css = await el
      .evaluate((node): CssRect | null => {
        if (!node.checkVisibility({ visibilityProperty: true })) return null;
        const r = node.getBoundingClientRect();
        let { left, top, right, bottom } = r;
        // Clip by every ancestor that hides its overflow. An absolutely positioned box is only
        // clipped from its containing block up; a fixed one not at all. On <body> and <html>
        // overflow belongs to the viewport, which the crop already bounds.
        let position = getComputedStyle(node).position;
        for (let p = node.parentElement; p && p !== document.body; p = p.parentElement) {
          if (position === "fixed" || p === document.documentElement) break;
          const cs = getComputedStyle(p);
          if (position === "absolute" && cs.position === "static") continue;
          position = cs.position;
          const b = p.getBoundingClientRect();
          if (cs.overflowX !== "visible") {
            left = Math.max(left, b.left + p.clientLeft);
            right = Math.min(right, b.left + p.clientLeft + p.clientWidth);
          }
          if (cs.overflowY !== "visible") {
            top = Math.max(top, b.top + p.clientTop);
            bottom = Math.min(bottom, b.top + p.clientTop + p.clientHeight);
          }
        }
        return { x: left, y: top, width: right - left, height: bottom - top };
      })
      .catch(() => null);
    const rect = css && rectInCrop(css, frame);
    if (rect) out.push({ element: a.element, rect, variant });
  }
  return out;
}

/**
 * Element boxes for the default state of one variant, measured against that state's stored
 * screenshot and box. The page must be in the state the screenshot shows. Refuses when the part
 * is no longer where the screenshot has it: boxes on a moved part would be drawn off the image.
 */
export async function partElements(
  page: Page,
  opts: {
    anatomy: AnatomyEntry[];
    /** The part's root element (what the box was measured from). */
    selector: string;
    /** The default-state screenshot for this variant. */
    screenshot: string;
    box: PartBox;
    pad: number;
    margin?: CropMargin;
    variant: ScreenVariant;
  },
): Promise<MeasuredElement[]> {
  const vp = page.viewportSize();
  const live = await page.locator(opts.selector).first().boundingBox();
  if (!vp || !live) throw new Error(`${opts.selector} has no box`);
  const stored = {
    left: opts.box.x * vp.width,
    top: opts.box.y * vp.height,
    right: (opts.box.x + opts.box.w) * vp.width,
    bottom: (opts.box.y + opts.box.h) * vp.height,
  };
  const now = {
    left: Math.max(0, live.x - opts.pad),
    top: Math.max(0, live.y - opts.pad),
    right: Math.min(vp.width, live.x + live.width + opts.pad),
    bottom: Math.min(vp.height, live.y + live.height + opts.pad),
  };
  const drift = Math.max(
    ...(["left", "top", "right", "bottom"] as const).map((k) => Math.abs(stored[k] - now[k])),
  );
  if (drift > 1) {
    throw new Error(
      `${opts.variant}: the part is ${drift.toFixed(1)}px from its stored box; re-run the full capture so screenshots and element boxes agree`,
    );
  }
  const frame = await cropFrame(opts.screenshot, opts.box, cropMargin(opts), vp);
  return measureElements(page, opts.anatomy, frame, opts.variant);
}

// ---------------------------------------------------------------------------------------------
// Keyboard flow: recording, frames and screen-reader output

export interface FlowStep {
  /** What the user pressed or did, as shown in the dossier: "?", "Tab", "Shift+Tab", "Escape". */
  key: string;
  note: string;
  /** Defaults to `page.keyboard.press(key)`. */
  run?: (page: Page) => Promise<void>;
  /** Wait after the step before the frame and the screen-reader read (ms). */
  settleMs?: number;
}

export interface Recording {
  flow: string;
  file: string;
  frames: string[];
  steps: { key: string; note: string }[];
  variant: ScreenVariant;
  durationMs: number;
}

export interface ScreenReaderRun {
  tool: string;
  flow: string;
  steps: { key: string; spoken: string[] }[];
  checkedAt: string;
}

export interface FlowOptions {
  site: { slug: string; captureMethod: "self-hosted" };
  screen: string;
  part: string;
  flow: string;
  variant?: ScreenVariant;
  viewport?: { width: number; height: number };
  /** Navigate and get the page to where the flow starts. */
  setup: (page: Page) => Promise<void>;
  steps: FlowStep[];
  /** Frames are cropped to this element's box (plus `pad`), or the viewport when it is gone. */
  frameSelector: string;
  framePad?: number;
}

/** `content/<site>/recordings/<screen>.<part>.<flow>.<variant>.webm` and its frames. */
export function recordingDir(site: string): string {
  return path.join(CONTENT_DIR, site, "recordings");
}

export async function recordFlow(
  browser: Browser,
  opts: FlowOptions,
): Promise<{ recording: Recording; screenReader: ScreenReaderRun }> {
  const variant = opts.variant ?? "light";
  const viewport = opts.viewport ?? { width: 1440, height: 900 };
  // Before recording, not after: the raw webm is re-encoded to fit the budget (slim.ts).
  const ffmpeg = findFfmpeg();
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "kesai-rec-"));
  const context = await newCaptureContext(browser, opts.site, variant, viewport, {
    recordVideo: { dir: tmp, size: { width: 960, height: 600 } },
    reducedMotion: "no-preference",
  });
  const page = await context.newPage();
  const dir = recordingDir(opts.site.slug);
  fs.mkdirSync(dir, { recursive: true });
  const base = `${opts.screen}.${opts.part}.${opts.flow}`;
  const frames: string[] = [];
  const spoken: ScreenReaderRun["steps"] = [];
  const started = Date.now();
  let video: string | undefined;
  try {
    await opts.setup(page);
    await startScreenReader(page);
    await page.waitForTimeout(600);
    for (const [i, step] of opts.steps.entries()) {
      if (step.run) await step.run(page);
      else await page.keyboard.press(step.key);
      await page.waitForTimeout(step.settleMs ?? 700);
      // A step that tabs its way in hears every stop on the way; the record keeps the last 20,
      // where the step lands (the evidence schema's cap).
      const heard = await spokenSince(page).catch(() => [] as string[]);
      spoken.push({ key: step.key, spoken: heard.slice(-20) });
      const frame = path.join(dir, `${base}.${String(i + 1).padStart(2, "0")}.${variant}.webp`);
      const box = await page
        .locator(opts.frameSelector)
        .first()
        .boundingBox({ timeout: 1_000 })
        .catch(() => null);
      const pad = opts.framePad ?? 16;
      const crop = box
        ? {
            x: Math.max(0, box.x - pad),
            y: Math.max(0, box.y - pad),
            width: Math.min(viewport.width - Math.max(0, box.x - pad), box.width + pad * 2),
            height: Math.min(viewport.height - Math.max(0, box.y - pad), box.height + pad * 2),
          }
        : undefined;
      // A closed panel can stay in the DOM, empty or moved off-screen: frame the viewport then.
      const clip = crop && crop.width >= 1 && crop.height >= 1 ? crop : undefined;
      const png = await page.screenshot({
        type: "png",
        caret: "initial",
        ...(clip ? { clip } : {}),
      });
      await sharp(png).resize({ width: 960, withoutEnlargement: true }).webp(WEBP).toFile(frame);
      frames.push(path.relative(path.join(CONTENT_DIR, opts.site.slug), frame));
    }
    await page.waitForTimeout(500);
  } finally {
    const v = page.video();
    await context.close();
    video = await v?.path();
  }
  const file = path.join(dir, `${base}.${variant}.webm`);
  if (!video || !fs.existsSync(video)) throw new Error(`${base}: no video was recorded`);
  fs.copyFileSync(video, file);
  const slim = slimRecording(file, ffmpeg);
  if (slim) fs.writeFileSync(file, slim.data);
  fs.rmSync(tmp, { recursive: true, force: true });
  return {
    recording: {
      flow: opts.flow,
      file: path.relative(path.join(CONTENT_DIR, opts.site.slug), file),
      frames,
      steps: opts.steps.map(({ key, note }) => ({ key, note })),
      variant,
      durationMs: Date.now() - started,
    },
    screenReader: {
      tool: await screenReaderTool(),
      flow: opts.flow,
      steps: spoken,
      checkedAt: new Date().toISOString(),
    },
  };
}
