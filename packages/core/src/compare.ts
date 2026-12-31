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
  content?: { left: number; top: number; width: number; height: number };
  tone?: { light: string; dark: string };
  logo?: string | null;
}

export const VIEW_WIDTH = { desktop: 768, phone: 390 } as const;
export type CompareView = keyof typeof VIEW_WIDTH;
/** Width the desktop thumbnails were captured at (the quality gate's desktop viewport). */
export const THUMB_CAPTURE_WIDTH = 1024;
export const FRAME_HEIGHT = 760;
export const MIN_STAGE = 180;
/** How tall a tile may start out: at least the first, for an open calendar or a short form. */
export const STAGE_CAP = { lowest: 440, highest: 560 } as const;
/** Room around the content inside a stage, top and bottom together (logical px). */
export const STAGE_PAD = 64;
/** Room left and right of a component that has to shrink to fit (logical px, each side). */
export const SIDE_PAD = 24;
/** A component as wide as the capture and at least this tall fills its page: no room beside it. */
const FULL_PAGE_HEIGHT = 160;

/** The content height a tile has to fit: the measured component on desktop, else the page height. */
function contentHeight(e: Pick<CompareEntry, "height" | "content">, view: CompareView): number {
  if (view !== "desktop" || !e.content) return e.height[view];
  return Math.round(e.content.height * placePicture(e.content).scale);
}

/**
 * The tallest a tile starts out in a comparison (logical px): what its typical (75th percentile)
 * component needs, within limits, so one oversized demo can't make the whole page sprawl.
 */
export function stageCap(
  entries: readonly Pick<CompareEntry, "height" | "content">[],
  view: CompareView,
): number {
  const heights = entries.map((e) => contentHeight(e, view)).sort((a, b) => a - b);
  const typical = heights[Math.min(heights.length - 1, Math.floor(heights.length * 0.75))] ?? 0;
  return Math.max(STAGE_CAP.lowest, Math.min(STAGE_CAP.highest, typical + STAGE_PAD));
}

/**
 * One tile's own height: its component with room around it, up to the comparison's cap. A row
 * takes the taller of its two, and a tile grows once the reader opens something in it, so a menu's
 * closed button doesn't sit in a field of empty space.
 */
export function restingStage(
  e: Pick<CompareEntry, "height" | "content">,
  view: CompareView,
  cap: number,
): number {
  return Math.max(MIN_STAGE, Math.min(cap, contentHeight(e, view) + STAGE_PAD));
}

/** Where a desktop capture goes on the stage, in the stage's logical px. */
export interface PicturePlace {
  /** 1, or less when the component is wider than the stage, so all of it shows. */
  scale: number;
  /** The capture's left edge. */
  left: number;
  /** From the capture's top edge to the component's top, and to its middle. */
  top: number;
  middle: number;
}

/**
 * Places a capture so its whole component is on the stage. The capture is wider than the stage and
 * normally sits centred, with only empty page cut off at the sides. A component near an edge pulls
 * it across, and one wider than the stage shrinks it.
 */
export function placePicture(content: CompareEntry["content"]): PicturePlace {
  const stage = VIEW_WIDTH.desktop;
  if (!content) return { scale: 1, left: (stage - THUMB_CAPTURE_WIDTH) / 2, top: 0, middle: 0 };
  const { left: x, top: y, width, height } = content;
  const fills = width >= THUMB_CAPTURE_WIDTH - 8 && height >= FULL_PAGE_HEIGHT;
  const pad = fills ? 0 : SIDE_PAD;
  const scale = Math.min(1, (stage - 2 * pad) / width);
  const centred = (stage - THUMB_CAPTURE_WIDTH * scale) / 2;
  const left = Math.min(Math.max(centred, pad - x * scale), stage - pad - (x + width) * scale);
  return { scale, left, top: y * scale, middle: (y + height / 2) * scale };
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
