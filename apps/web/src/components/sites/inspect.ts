// Inspect mode's data: a part's measured values (the contract's `deep.measured`) shaped for drawing
// on its capture. Pure and client-safe. Grouping, visual order, source links and the geometry of
// the redlines live here; InspectOverlay.tsx only draws. Nothing is inferred beyond what was
// measured: a value with no verified source line gets no link, an element with no recorded box
// gets no hit area, and a band is drawn only where the numbers agree with the boxes.
import type { PartBox, PartDeep, ScreenVariant } from "@cc/core/sites";
import type { StateImage, StateView } from "../../lib/teardown.ts";

/** What the overlay reads of `part.deep.measured` (`@cc/core/sites`). */
export type InspectMeasured = Pick<
  NonNullable<PartDeep["measured"]>,
  "values" | "motion" | "elements"
>;

type SourceLine = { path: string; line: number };

// ---------------------------------------------------------------------------------------------
// Redline colours. They follow the capture's theme, not the page's: a light product is drawn on
// in cobalt, a dark one in the pale cobalt the site uses for ink on dark (tokens.css `--accent`
// light and `--accent-ink` dark, as sRGB so the contrast can be tested). Lines also carry a halo
// in the capture's own ground colour, so they hold on mid-tones and coloured surfaces.

export interface Redline {
  /** Outlines, bands and label fills. */
  ink: string;
  /** Text on a label. */
  on: string;
  /** The thin edge around lines and labels. */
  halo: string;
}

export const REDLINE: Record<"light" | "dark", Redline> = {
  light: { ink: "#2b5be8", on: "#ffffff", halo: "rgb(255 255 255 / 0.85)" },
  dark: { ink: "#8cbcff", on: "#0c0d10", halo: "rgb(0 0 0 / 0.7)" },
};

/** Phone captures are taken light only. */
export function redlineFor(variant: ScreenVariant): Redline {
  return variant === "dark" ? REDLINE.dark : REDLINE.light;
}

// ---------------------------------------------------------------------------------------------
// Values, grouped

export const INSPECT_GROUPS = ["Spacing", "Type", "Colour", "Shape", "Motion", "Other"] as const;
export type InspectGroup = (typeof INSPECT_GROUPS)[number];

/** Each measured property: its group and the label the panel shows, in display order. */
const PROPERTIES: Record<string, { group: InspectGroup; label: string }> = {
  padding: { group: "Spacing", label: "Padding" },
  gap: { group: "Spacing", label: "Gap" },
  margin: { group: "Spacing", label: "Margin" },
  fontFamily: { group: "Type", label: "Font" },
  fontSize: { group: "Type", label: "Size" },
  fontWeight: { group: "Type", label: "Weight" },
  lineHeight: { group: "Type", label: "Line height" },
  letterSpacing: { group: "Type", label: "Tracking" },
  color: { group: "Colour", label: "Text" },
  background: { group: "Colour", label: "Background" },
  borderColor: { group: "Colour", label: "Border" },
  radius: { group: "Shape", label: "Radius" },
  borderRadius: { group: "Shape", label: "Radius" },
  border: { group: "Shape", label: "Border" },
  shadow: { group: "Shape", label: "Shadow" },
};
const PROPERTY_ORDER = Object.keys(PROPERTIES);

export interface InspectRow {
  group: InspectGroup;
  property: string;
  label: string;
  /** The value as measured; a layered shadow is one line per layer. */
  lines: string[];
  /** A CSS colour to show beside the value, when the value is or carries one. */
  swatch: string | null;
  /** The design token the declaration reads (`--t-spacing-2`). */
  token: string | null;
  /** Null unless the capture found and checked the line that sets it. */
  source: SourceLine | null;
}

/** A band of padding or gap, in fractions of the element's own box. */
export interface Band {
  kind: "padding" | "gap";
  side: "top" | "right" | "bottom" | "left";
  x: number;
  y: number;
  w: number;
  h: number;
  /** The dimension ("12px"), on one band per distinct value so each is said once. */
  label: string | null;
}

export interface InspectElement {
  name: string;
  /** Its box on the capture (0–1 of the image), or null when the capture did not record one. */
  rect: PartBox | null;
  /** How many measured elements contain it: hit areas stack by it, innermost on top. */
  depth: number;
  /** No measured element sits inside it: these get the resting dot. */
  leaf: boolean;
  /** "383 × 32", from the measured width and height. */
  size: string | null;
  groups: { group: InspectGroup; rows: InspectRow[] }[];
  /** Every fact the panel shows for it: values, size and motion. */
  count: number;
  bands: Band[];
  /** Corner radius as a share of the element's width, to round its outline; 0 when unknown. */
  radius: number;
}

export interface InspectModel {
  /**
   * With boxes: visual order (a container, then what it holds, in reading order). Without: the
   * capture's own order.
   */
  elements: InspectElement[];
  /** Whether any element has a box on this variant's capture. */
  geometry: boolean;
}

const px = (value: string | undefined): number | null => {
  const m = /^(-?\d+(?:\.\d+)?)px$/.exec(value?.trim() ?? "");
  return m ? Number(m[1]) : null;
};
const fmt = (n: number) => `${Math.round(n * 100) / 100}`;
const sentence = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

/** Split on commas that are not inside brackets: shadow layers, font stacks. */
function layers(value: string): string[] {
  return value
    .split(/,(?![^(]*\))/)
    .map((s) => s.trim())
    .filter(Boolean);
}

const COLOUR = /^(#[0-9a-f]{3,8}|(?:rgba?|hsla?|oklch|oklab|lab|lch|color)\([^;{}()]*\))$/i;
const COLOUR_IN = /(#[0-9a-f]{3,8}|(?:rgba?|hsla?|oklch|oklab|lab|lch|color)\([^;{}()]*\))/i;

/** The CSS colour a value is (colour, background) or carries (a border's last part). */
export function swatchOf(property: string, value: string): string | null {
  const group = PROPERTIES[property]?.group;
  if (group === "Colour") return COLOUR.test(value.trim()) ? value.trim() : null;
  if (property === "border") return COLOUR_IN.exec(value)?.[1] ?? null;
  return null;
}

/**
 * The default-state values for one variant: the light reading, with the variant's own reading
 * where the capture recorded one (dark colours). Width and height are returned apart.
 */
function valuesFor(measured: InspectMeasured, variant: ScreenVariant) {
  const byElement = new Map<string, Map<string, InspectMeasured["values"][number]>>();
  const put = (v: InspectMeasured["values"][number]) => {
    let own = byElement.get(v.element);
    if (!own) {
      own = new Map();
      byElement.set(v.element, own);
    }
    own.set(v.property, v);
  };
  const rest = measured.values.filter((v) => !v.state);
  for (const v of rest) if (!v.variant || v.variant === "light") put(v);
  if (variant !== "light") for (const v of rest) if (v.variant === variant) put(v);
  return byElement;
}

function rowsOf(
  values: Map<string, InspectMeasured["values"][number]> | undefined,
  motion: InspectMeasured["motion"],
): InspectRow[] {
  const rows: InspectRow[] = [];
  const list = [...(values?.values() ?? [])].filter(
    (v) => v.property !== "width" && v.property !== "height",
  );
  const rank = (p: string) => {
    const i = PROPERTY_ORDER.indexOf(p);
    return i < 0 ? PROPERTY_ORDER.length : i;
  };
  list.sort((a, b) => rank(a.property) - rank(b.property));
  for (const v of list) {
    const known = PROPERTIES[v.property];
    rows.push({
      group: known?.group ?? "Other",
      property: v.property,
      label: known?.label ?? sentence(v.property),
      lines: v.property === "shadow" ? layers(v.value) : [v.value],
      swatch: swatchOf(v.property, v.value),
      token: v.token ?? null,
      source: v.source ? { path: v.source.path, line: v.source.line } : null,
    });
  }
  for (const m of motion) {
    const animation = /^animation\s+(.+)$/.exec(m.property);
    const timing = `${fmt(m.durationMs)}ms ${m.easing}${m.delayMs ? `, ${fmt(m.delayMs)}ms delay` : ""} on ${m.trigger}`;
    rows.push({
      group: "Motion",
      property: m.property,
      label: animation ? "Animation" : sentence(m.property),
      lines: animation ? [animation[1] ?? "", timing] : [timing],
      swatch: null,
      token: null,
      source: m.source ? { path: m.source.path, line: m.source.line } : null,
    });
  }
  return rows;
}

// ---------------------------------------------------------------------------------------------
// Geometry: containment, visual order, bands

const EDGE = 0.002;

function contains(a: PartBox, b: PartBox): boolean {
  return (
    a.x <= b.x + EDGE &&
    a.y <= b.y + EDGE &&
    a.x + a.w >= b.x + b.w - EDGE &&
    a.y + a.h >= b.y + b.h - EDGE
  );
}

/** Reading order: top to bottom, and left to right among boxes that share a line. */
function readingOrder<T extends { rect: PartBox }>(items: T[]): T[] {
  const sorted = [...items].sort((a, b) => a.rect.y - b.rect.y || a.rect.x - b.rect.x);
  const lines: T[][] = [];
  for (const item of sorted) {
    const line = lines[lines.length - 1];
    const first = line?.[0];
    const shared = first
      ? Math.min(first.rect.y + first.rect.h, item.rect.y + item.rect.h) -
        Math.max(first.rect.y, item.rect.y)
      : 0;
    if (line && first && shared > 0.5 * Math.min(first.rect.h, item.rect.h)) line.push(item);
    else lines.push([item]);
  }
  return lines.flatMap((line) => line.sort((a, b) => a.rect.x - b.rect.x));
}

interface Node {
  name: string;
  index: number;
  rect: PartBox;
  parent: Node | null;
  children: Node[];
}

/** The containment tree of the boxes; two boxes that coincide nest in capture order. */
function tree(boxes: { name: string; rect: PartBox }[]): Node[] {
  const nodes: Node[] = boxes.map((b, index) => ({ ...b, index, parent: null, children: [] }));
  const encloses = (a: Node, b: Node) =>
    a !== b && contains(a.rect, b.rect) && (!contains(b.rect, a.rect) || a.index < b.index);
  for (const node of nodes) {
    let best: Node | null = null;
    for (const other of nodes) {
      if (!encloses(other, node)) continue;
      const smaller = best && other.rect.w * other.rect.h < best.rect.w * best.rect.h - 1e-9;
      const same = best && Math.abs(other.rect.w * other.rect.h - best.rect.w * best.rect.h) < 1e-9;
      if (!best || smaller || (same && other.index > best.index)) best = other;
    }
    node.parent = best;
    best?.children.push(node);
  }
  return nodes;
}

/** `8px`, `0px 8px`, `1px 2px 3px 4px` → top, right, bottom, left. Anything not in px: null. */
export function paddingOf(value: string | undefined): [number, number, number, number] | null {
  const parts = (value ?? "").trim().split(/\s+/).map(px);
  if (!parts.length || parts.length > 4 || parts.some((p) => p === null || p < 0)) return null;
  const [t, r = t, b = t, l = r] = parts as number[];
  return [t as number, r as number, b as number, l as number];
}

/** `8px` or `normal 8px` (row gap, then column gap) in px; `normal` and other units are null. */
export function gapOf(value: string | undefined): { row: number | null; column: number | null } {
  const parts = (value ?? "").trim().split(/\s+/).filter(Boolean);
  if (!parts.length || parts.length > 2) return { row: null, column: null };
  const row = px(parts[0]);
  return { row, column: parts.length === 2 ? px(parts[1]) : row };
}

/**
 * Whether the box shows the whole element: its shape on the capture matches its measured width
 * and height. A box cut by the crop or a scroll area does not, and gets no bands (the cut side is
 * not known, so a band could land on the wrong edge).
 */
function whole(rect: PartBox, width: number, height: number, aspect: number): boolean {
  if (!(width > 0 && height > 0 && aspect > 0)) return false;
  const drawn = (rect.w / rect.h) * aspect;
  const measured = width / height;
  return Math.abs(drawn / measured - 1) <= Math.max(0.02, 1.5 / Math.min(width, height));
}

function bandsOf(
  node: Node,
  values: Map<string, InspectMeasured["values"][number]> | undefined,
  aspect: number,
): Band[] {
  const width = px(values?.get("width")?.value);
  const height = px(values?.get("height")?.value);
  if (width === null || height === null || !whole(node.rect, width, height, aspect)) return [];
  const bands: Band[] = [];
  const label = (n: number) => `${fmt(n)}px`;

  const padding = paddingOf(values?.get("padding")?.value);
  const [pt, pr, pb, pl] = padding ?? [0, 0, 0, 0];
  if (padding && pt + pb <= height && pl + pr <= width) {
    const uniform = pt === pr && pr === pb && pb === pl;
    const push = (side: Band["side"], size: number, said: boolean) => {
      if (size <= 0) return;
      const across = side === "top" || side === "bottom";
      bands.push({
        kind: "padding",
        side,
        x: side === "right" ? 1 - size / width : 0,
        y: side === "bottom" ? 1 - size / height : 0,
        w: across ? 1 : size / width,
        h: across ? size / height : 1,
        label: said ? label(size) : null,
      });
    };
    push("top", pt, true);
    push("bottom", pb, pb !== pt);
    push("left", pl, !uniform);
    push("right", pr, pr !== pl);
  }

  // A gap is drawn between two measured boxes inside this one that sit exactly that far apart.
  const gap = gapOf(values?.get("gap")?.value);
  const inner = { x0: pl / width, x1: 1 - pr / width, y0: pt / height, y1: 1 - pb / height };
  const kids = node.children.map((c) => ({
    x: (c.rect.x - node.rect.x) / node.rect.w,
    y: (c.rect.y - node.rect.y) / node.rect.h,
    w: c.rect.w / node.rect.w,
    h: c.rect.h / node.rect.h,
  }));
  const between = (axis: "x" | "y", size: number | null) => {
    if (size === null || size <= 0) return;
    const [pos, len, cross, crossLen, total] =
      axis === "x"
        ? (["x", "w", "y", "h", width] as const)
        : (["y", "h", "x", "w", height] as const);
    const sorted = [...kids].sort((a, b) => a[pos] - b[pos]);
    let said = false;
    for (let i = 0; i + 1 < sorted.length; i++) {
      const a = sorted[i];
      const b = sorted[i + 1];
      if (!a || !b) continue;
      const shared =
        Math.min(a[cross] + a[crossLen], b[cross] + b[crossLen]) - Math.max(a[cross], b[cross]);
      if (shared <= 0.5 * Math.min(a[crossLen], b[crossLen])) continue;
      const start = a[pos] + a[len];
      if (Math.abs((b[pos] - start) * total - size) > 0.75) continue;
      bands.push({
        kind: "gap",
        side: axis === "x" ? "left" : "top",
        x: axis === "x" ? start : inner.x0,
        y: axis === "x" ? inner.y0 : start,
        w: axis === "x" ? b.x - start : inner.x1 - inner.x0,
        h: axis === "x" ? inner.y1 - inner.y0 : b.y - start,
        label: said ? null : label(size),
      });
      said = true;
    }
  };
  between("x", gap.column);
  between("y", gap.row);
  return bands;
}

/**
 * The model the overlay draws. `aspect` is the capture's width over its height (image pixels);
 * without it no bands are drawn.
 */
export function inspectModel(
  measured: InspectMeasured,
  variant: ScreenVariant,
  aspect = 0,
): InspectModel {
  const values = valuesFor(measured, variant);
  const names: string[] = [];
  const seen = new Set<string>();
  const note = (name: string) => {
    if (!seen.has(name)) {
      seen.add(name);
      names.push(name);
    }
  };
  for (const v of measured.values) note(v.element);
  for (const m of measured.motion) note(m.element);

  const boxes = (measured.elements ?? [])
    .filter((e) => e.variant === variant && seen.has(e.element))
    .filter((e, i, all) => all.findIndex((x) => x.element === e.element) === i)
    .sort((a, b) => names.indexOf(a.element) - names.indexOf(b.element))
    .map((e) => ({ name: e.element, rect: e.rect }));
  const nodes = tree(boxes);
  const byName = new Map(nodes.map((n) => [n.name, n]));

  const build = (name: string): InspectElement => {
    const own = values.get(name);
    const node = byName.get(name) ?? null;
    const rows = rowsOf(
      own,
      measured.motion.filter((m) => m.element === name),
    );
    const width = px(own?.get("width")?.value);
    const height = px(own?.get("height")?.value);
    const size =
      own?.has("width") || own?.has("height")
        ? [own.get("width")?.value, own.get("height")?.value]
            .map((v) => (v === undefined ? "auto" : (v.match(/^(.*?)px$/)?.[1] ?? v)))
            .join(" × ")
        : null;
    const radius = px(own?.get("radius")?.value ?? own?.get("borderRadius")?.value);
    let depth = 0;
    for (let p = node?.parent ?? null; p; p = p.parent) depth++;
    return {
      name,
      rect: node?.rect ?? null,
      depth,
      leaf: Boolean(node) && node?.children.length === 0,
      size,
      groups: INSPECT_GROUPS.flatMap((group) => {
        const inGroup = rows.filter((r) => r.group === group);
        return inGroup.length ? [{ group, rows: inGroup }] : [];
      }),
      count: rows.length + (own?.has("width") ? 1 : 0) + (own?.has("height") ? 1 : 0),
      bands: node ? bandsOf(node, own, aspect) : [],
      radius:
        node && radius && width && height && whole(node.rect, width, height, aspect)
          ? Math.min(radius, width / 2, height / 2) / width
          : 0,
    };
  };

  if (!nodes.length) return { elements: names.map(build), geometry: false };

  const ordered: string[] = [];
  const walk = (level: Node[]) => {
    for (const n of readingOrder(level)) {
      ordered.push(n.name);
      walk(n.children);
    }
  };
  walk(nodes.filter((n) => !n.parent));
  // Measured but not on this capture: still listed, after the ones that can be pointed at.
  for (const name of names) if (!byName.has(name)) ordered.push(name);
  return { elements: ordered.map(build), geometry: true };
}

/** "row: 8 measured values": the accessible name of an element's hit area. */
export function hitLabel(element: Pick<InspectElement, "name" | "count">): string {
  return `${element.name}: ${element.count} measured ${element.count === 1 ? "value" : "values"}`;
}

// ---------------------------------------------------------------------------------------------
// Keyboard

/**
 * The element an arrow key, Home or End moves to from `current`, in the order given (visual
 * order). Null for any other key or an empty list. Arrows wrap at the ends.
 */
export function stepTo(
  names: readonly string[],
  current: string | null,
  key: string,
): string | null {
  if (!names.length) return null;
  const at = current === null ? -1 : names.indexOf(current);
  const last = names.length - 1;
  switch (key) {
    case "ArrowDown":
    case "ArrowRight":
      return names[at >= last ? 0 : at + 1] ?? null;
    case "ArrowUp":
    case "ArrowLeft":
      return names[at <= 0 ? last : at - 1] ?? null;
    case "Home":
      return names[0] ?? null;
    case "End":
      return names[last] ?? null;
    default:
      return null;
  }
}

// ---------------------------------------------------------------------------------------------
// Source links

/** Where source links point: the product's repository at the captured commit. */
export interface InspectSource {
  repo: string;
  commit: string;
}

/**
 * The link to the line that sets a value, built as the rest of the page builds it: repo, commit,
 * path, `#L` line. Null when the value has no verified line or the site has no pinned source.
 */
export function sourceUrl(
  source: InspectSource | null | undefined,
  line: SourceLine | null,
): string | null {
  if (!line || !source?.commit || !/^https?:\/\//.test(source.repo)) return null;
  if (!line.path || !Number.isInteger(line.line) || line.line < 1) return null;
  const path = line.path.replace(/^\/+/, "").split("/").map(encodeURIComponent).join("/");
  return `${source.repo.replace(/\/+$/, "")}/blob/${encodeURIComponent(source.commit)}/${path}#L${line.line}`;
}

/** `ListItem.module.scss:18`: the file and line a link shows. */
export function sourceLabel(line: SourceLine): string {
  return `${line.path.split("/").pop() ?? line.path}:${line.line}`;
}

/** A long file name as pieces it may wrap between: camelCase humps, dots, dashes, underscores. */
export function breakable(text: string): string[] {
  return text.split(/(?<=[a-z0-9])(?=[A-Z])|(?=[._-])/).filter(Boolean);
}

// ---------------------------------------------------------------------------------------------
// Which capture

/**
 * The capture boxes are measured on: the part's default state, light or dark. Never the phone
 * capture or another state, where the elements sit elsewhere.
 */
export function inspectCapture(states: readonly StateView[], dark: boolean): StateImage | null {
  const variants = states.find((s) => s.state === "default")?.variants ?? [];
  const pick = (v: ScreenVariant) => variants.find((x) => x.variant === v) ?? null;
  return (dark ? pick("dark") : null) ?? pick("light") ?? pick("dark");
}

// ---------------------------------------------------------------------------------------------
// Placing things in pixels (the drawn size of the capture)

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/** A relative box in pixels of a `width` × `height` drawing. */
export function toPixels(box: PartBox, width: number, height: number): Box {
  return { x: box.x * width, y: box.y * height, w: box.w * width, h: box.h * height };
}

/** A hit area never smaller than `min` px on a side (24: WCAG 2.5.8), centred on its element. */
export function hitBox(box: Box, min = 24): Box {
  const w = Math.max(box.w, min);
  const h = Math.max(box.h, min);
  return { x: box.x - (w - box.w) / 2, y: box.y - (h - box.h) / 2, w, h };
}

const clamp = (v: number, lo: number, hi: number) => Math.min(Math.max(v, lo), Math.max(lo, hi));

/** Labels are set in the mono face at 13px: 0.6em a character, plus the label's own padding. */
export function labelSize(text: string): { w: number; h: number } {
  return { w: Math.ceil(text.length * 7.8) + 12, h: 20 };
}

export interface Label extends Box {
  text: string;
}

/** Keep a run of labels apart along one axis, in order, inside 0…`limit`. */
function pack(labels: Label[], axis: "x" | "y", limit: number): void {
  const size = axis === "x" ? "w" : "h";
  const gap = 4;
  labels.sort((a, b) => a[axis] - b[axis]);
  let edge = 0;
  for (const l of labels) {
    l[axis] = Math.max(l[axis], edge);
    edge = l[axis] + l[size] + gap;
  }
  edge = limit;
  for (const l of [...labels].reverse()) {
    l[axis] = Math.max(0, Math.min(l[axis], edge - l[size]));
    edge = l[axis] - gap;
  }
}

/**
 * Where an element's dimension labels go, in pixels of the drawing. A label sits in its band when
 * the band can hold it. A thinner band's label goes outside the element instead, so it never
 * covers what it measures: above (else below) for a band that runs down the element, beside it
 * (right, else left) for one that runs across. Labels in the same lane are kept apart.
 */
export function placeLabels(
  element: Box,
  bands: readonly Band[],
  image: { w: number; h: number },
): Label[] {
  const out: Label[] = [];
  const above: Label[] = [];
  const beside: Label[] = [];
  const gap = 4;
  for (const band of bands) {
    if (!band.label) continue;
    const size = labelSize(band.label);
    const box = {
      x: element.x + band.x * element.w,
      y: element.y + band.y * element.h,
      w: band.w * element.w,
      h: band.h * element.h,
    };
    const label: Label = {
      text: band.label,
      ...size,
      x: box.x + box.w / 2 - size.w / 2,
      y: box.y + box.h / 2 - size.h / 2,
    };
    if (box.w >= size.w + 2 && box.h >= size.h + 2) out.push(label);
    else if (band.side === "left" || band.side === "right") above.push(label);
    else beside.push(label);
  }
  if (above.length) {
    const h = above[0]?.h ?? 0;
    const over = element.y - h - gap;
    const under = element.y + element.h + gap;
    const y = over >= 0 ? over : under + h <= image.h ? under : element.y + gap;
    for (const l of above) {
      l.y = y;
      l.x = clamp(l.x, 0, image.w - l.w);
    }
    pack(above, "x", image.w);
  }
  if (beside.length) {
    const widest = Math.max(...beside.map((l) => l.w));
    const right = element.x + element.w + gap;
    const left = element.x - gap;
    for (const l of beside) {
      l.x =
        right + widest <= image.w
          ? right
          : left - widest >= 0
            ? left - l.w
            : element.x + element.w - l.w - gap;
      l.y = clamp(l.y, 0, image.h - l.h);
    }
    pack(beside, "y", image.h);
  }
  return [...out, ...above, ...beside];
}

/** Top-left of an element's name tag: above its top-left corner, below it when there is no room. */
export function tagSpot(
  element: Box,
  tag: { w: number; h: number },
  image: { w: number; h: number },
): { x: number; y: number } {
  const gap = 4;
  const above = element.y - tag.h - gap;
  const below = element.y + element.h + gap;
  const y = above >= 0 ? above : below + tag.h <= image.h ? below : element.y + gap;
  return { x: clamp(element.x, 0, image.w - tag.w), y: clamp(y, 0, image.h - tag.h) };
}
