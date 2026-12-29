// Shared shape and sizing for compare tiles.
import type { Adapter, PreviewFacts } from "./types.ts";

/** Everything one compare tile needs, serialisable for the client. */
export interface CompareEntry {
  id: string;
  lib: string;
  item: string;
  title: string;
  library: string;
  libraryUrl: string;
  componentUrl: string;
  homepage: string | null;
  author: string | null;
  licence: string;
  adapter: Adapter;
  adapterLabel: string;
  /** Taxonomy type (e.g. "date-picker"); decides whether the stage reserves room for an overlay. */
  componentType?: string;
  facts: PreviewFacts;
  sizeKB: number | null;
  install: string;
  path: string;
  sourceFile: string;
  /** `card` is the 16:10 grid image: the component centred on its stage, not a cropped strip. */
  thumbs: { light: string; dark: string; phone: string; card?: string; cardDark?: string };
  height: { desktop: number; phone: number };
  featured: boolean;
  /** Thumbnail shows the open state; the live preview opens itself to match (desktop view). */
  autoOpen?: boolean;
  /**
   * Where the component sits in the desktop thumbnail (open state when `autoOpen`), in capture px.
   * Tiles centre this box, so every library's component lands in the same place.
   */
  content?: { top: number; height: number; width?: number };
  tone?: { light: string; dark: string };
  logo?: string | null;
}

export const VIEW_WIDTH = { desktop: 768, phone: 390 } as const;
export type CompareView = keyof typeof VIEW_WIDTH;
/** Width the desktop thumbnails were captured at (the quality gate's desktop viewport). */
export const THUMB_CAPTURE_WIDTH = 1024;
export const FRAME_HEIGHT = 760;
export const MIN_STAGE = 180;
/** Tallest standard stage, so one oversized demo can't make a whole comparison sprawl. */
export const MAX_STAGE = 560;
/** Overlay comparisons reserve this much, so an opened calendar or list has room without resizing. */
export const OVERLAY_STAGE = 440;
/** Room around the content inside a stage, top and bottom together (logical px). */
export const STAGE_PAD = 64;

/** Components that open a popup (calendar, list, menu, modal) from a trigger. */
export const OVERLAY_TYPES: ReadonlySet<string> = new Set([
  "date-picker",
  "date-range-picker",
  "combobox",
  "select",
  "dropdown-menu",
  "popover",
  "command-menu",
  "dialog",
  "drawer",
]);

/** Open-state previews and overlay types sit at the top of the stage, leaving room below. */
export function isOverlayEntry(e: Pick<CompareEntry, "autoOpen" | "componentType">): boolean {
  return Boolean(e.autoOpen) || OVERLAY_TYPES.has(e.componentType ?? "");
}

/** The content height a tile has to fit: the measured component on desktop, else the page height. */
function contentHeight(e: Pick<CompareEntry, "height" | "content">, view: CompareView): number {
  return view === "desktop" && e.content ? e.content.height : e.height[view];
}

/**
 * One stage height for every tile in a comparison (logical px), so the grid reads as a grid: the
 * typical (75th percentile) content height plus padding, clamped, with room for overlays to open.
 */
export function standardStage(
  entries: readonly Pick<CompareEntry, "height" | "autoOpen" | "componentType" | "content">[],
  view: CompareView,
): number {
  const heights = entries
    .map((e) => contentHeight(e, view))
    .filter((h) => h > 0)
    .sort((a, b) => a - b);
  const typical = heights.length
    ? (heights[Math.min(heights.length - 1, Math.floor(heights.length * 0.75))] ?? MIN_STAGE)
    : MIN_STAGE;
  let stage = Math.max(MIN_STAGE, Math.min(MAX_STAGE, typical + STAGE_PAD));
  if (entries.some(isOverlayEntry)) stage = Math.max(stage, OVERLAY_STAGE);
  return stage;
}

/**
 * Where the preview's top edge goes in the stage (logical px), so its measured component sits in
 * the middle. Content taller than the stage starts just below the top padding instead, so the
 * component's top is never cut. Null when there's no measurement (phone view, older builds).
 */
export function contentOffset(
  e: Pick<CompareEntry, "content">,
  view: CompareView,
  stage: number,
): number | null {
  if (view !== "desktop" || !e.content) return null;
  const { top, height } = e.content;
  const pad = STAGE_PAD / 2;
  if (height + STAGE_PAD >= stage) return pad - top;
  return Math.round((stage - height) / 2 - top);
}

/** "1 file", "3 files". */
export function plural(n: number, word: string, many = `${word}s`): string {
  return `${n} ${n === 1 ? word : many}`;
}

/** The one-line facts summary shown on every tile (primitives · files · packages). */
export function factsLine(entry: Pick<CompareEntry, "facts" | "adapter">): string[] {
  const parts: string[] = [];
  if (entry.facts.primitives.length) parts.push(entry.facts.primitives.join(" + "));
  else if (entry.adapter === "html") parts.push("No JavaScript");
  else parts.push("No headless library");
  if (entry.facts.filesAdded) parts.push(plural(entry.facts.filesAdded, "file"));
  parts.push(plural(entry.facts.packages.length, "package"));
  return parts;
}
