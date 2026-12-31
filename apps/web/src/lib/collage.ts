// Previews as pictures. A card capture is 1280×800 with the component in the middle and air all
// round (`makeCard` in tools/previews/pipeline/cards.mjs). That suits one big tile; in a small one
// the component ends up a speck. So tiles size the picture by the component in it, and a type's
// collage takes the arrangement its components fit: four buttons, two calendars, one data table.

import type { CompareEntry } from "@cc/core";

/** A component's measured size in its capture, in CSS px. */
export interface PictureSize {
  w: number;
  h: number;
}

export interface PreviewPicture {
  light: string;
  /** The same component captured in dark, or "" when there is none. */
  dark: string;
  tone: { light: string; dark: string } | null;
  /** Null for captures nobody measured; those fill their tile as they are. */
  size: PictureSize | null;
  runsOff?: RunsOff;
}

/** The part of a component that is wider than its tile to show. */
export type RunsOff = "start" | "middle" | undefined;

/** Wide, low components with their content in the middle, besides every dropzone. */
const CENTRED = new Set(["interior/tag-input", "magicui/scroll-progress-demo"]);
const DROPZONE_HEIGHT = 100;

/**
 * A slider or an input as wide as its page would shrink to a line of specks in a small tile. These
 * are drawn at a size people can read instead, and run off its side. Undefined for the rest.
 */
export function runsOff(e: Pick<CompareEntry, "id" | "componentType" | "content">): RunsOff {
  const { width, height } = e.content ?? { width: 0, height: 0 };
  if (width < 520 || height >= width * 0.18) return undefined;
  const dropzone = e.componentType === "file-upload" && height >= DROPZONE_HEIGHT;
  return dropzone || CENTRED.has(e.id) ? "middle" : "start";
}

/** An entry's card capture. The plain thumbnail stands in where a library has no cards. */
export function pictureOf(
  e: Pick<CompareEntry, "id" | "componentType" | "thumbs" | "tone" | "content">,
): PreviewPicture {
  const { card, cardDark, light, dark } = e.thumbs;
  const width = e.content?.width;
  const size = card && e.content && width ? { w: width, h: e.content.height } : null;
  return {
    light: card || light,
    dark: (card ? cardDark : dark) ?? "",
    tone: e.tone ?? null,
    size,
    runsOff: size ? runsOff(e) : undefined,
  };
}

const CARD = { w: 1280, h: 800 } as const;

/** Card px per CSS px of the component: the scale `makeCard` picked for it. */
function cardScale({ w, h }: PictureSize): number {
  return 2 * Math.min(1.5, (CARD.w * 0.86) / (2 * w), (CARD.h * 0.8) / (2 * h));
}

/**
 * How wide to draw a card capture so the component in it comes out at `zoom` times its real size,
 * or as large as fits in `fit` of the tile. The tile has to be a size container.
 */
export function pictureWidth(size: PictureSize, zoom: number, fit = 0.84): string {
  const scale = cardScale(size);
  const real = (CARD.w / scale) * zoom;
  const across = (CARD.w / (size.w * scale)) * fit * 100;
  const down = (CARD.h / (size.h * scale)) * fit * 100 * (CARD.w / CARD.h);
  return `min(${real.toFixed(1)}px, ${across.toFixed(1)}cqw, ${down.toFixed(1)}cqh)`;
}

/** Close to its real size, from its start or its middle, running off the sides of the tile. */
export function longPicture(size: PictureSize, from: NonNullable<RunsOff>, inset = 24) {
  const scale = cardScale(size);
  const down = (CARD.h / (size.h * scale)) * 84 * (CARD.w / CARD.h);
  const width = `min(${((CARD.w / scale) * 0.9).toFixed(1)}px, ${down.toFixed(1)}cqh)`;
  if (from === "middle") return { width };
  // The air left of the component, as a share of the capture: that much of it goes past the edge.
  const air = ((1 - (size.w * scale) / CARD.w) / 2) * 100;
  return { width, left: inset, translate: `-${air.toFixed(2)}% -50%` };
}

/**
 * Where a capture goes so its component starts `inset` px in from the top left and runs off a tile
 * about 360px wide, at a size its text can still be read.
 */
export function picturePlacement(size: PictureSize, inset: number) {
  const zoom = Math.max(0.62, 400 / size.w);
  const scale = cardScale(size);
  const drawn = zoom / scale;
  return {
    width: Math.round(CARD.w * drawn),
    left: Math.round(inset - ((CARD.w - size.w * scale) / 2) * drawn),
    top: Math.round(inset - ((CARD.h - size.h * scale) / 2) * drawn),
  };
}

/** Channels of a `#rrggbb` colour, lowest and highest. */
function range(hex: string | undefined): [low: number, high: number] | null {
  const m = hex?.match(/^#([0-9a-f]{2})([0-9a-f]{2})([0-9a-f]{2})$/i);
  if (!m) return null;
  const channels = m.slice(1).map((h) => Number.parseInt(h, 16));
  return [Math.min(...channels), Math.max(...channels)];
}

/** Captured on a near-black page, which takes on the colour of the tile it is laid over. */
export function onDarkPage(tone: PreviewPicture["tone"]): boolean {
  const dark = range(tone?.dark);
  return Boolean(dark && dark[1] <= 0x24);
}

/** Captured on a plain page: near white in light, near black in dark. */
export function onPlainPage(tone: PreviewPicture["tone"]): boolean {
  const light = range(tone?.light);
  return Boolean(light && light[0] >= 0xf0 && onDarkPage(tone));
}

/**
 * The filter that turns a light capture's off-white page into the tile's white, so a page of
 * `#f4f4f5` doesn't sit in its tile as a grey patch. Undefined when it is white already.
 */
export function whiten(tone: PreviewPicture["tone"]): string | undefined {
  const low = range(tone?.light)?.[0];
  return low && low < 0xff ? `brightness(${(0xff / low).toFixed(3)})` : undefined;
}

/**
 * Four small ones, wide ones stacked, tall ones side by side, one large one running off the edges,
 * or one capture whole, for the ones that bring their own backdrop.
 */
export type CollageLayout = "quad" | "rows" | "columns" | "single" | "whole";

/** A closer look at a whole capture: how much larger, and the point that stays where it is. */
export interface CloseUp {
  scale: number;
  origin: string;
}

/** Tiles each arrangement has room for. */
export const COLLAGE_TILES: Record<CollageLayout, number> = {
  quad: 4,
  rows: 2,
  columns: 2,
  single: 1,
  whole: 1,
};

function median(values: number[]): number {
  const sorted = [...values].sort((a, b) => a - b);
  return sorted[Math.floor(sorted.length / 2)] ?? 0;
}

const FITS: Record<CollageLayout, (s: PictureSize) => boolean> = {
  quad: ({ w, h }) => w <= 340 && h <= 90,
  rows: ({ w, h }) => w / h >= 1.6 && h <= 260 && w >= 240,
  columns: ({ w, h }) => w >= 140 && w <= 420 && h >= 120 && h <= 420,
  single: ({ w, h }) => w >= 420 && h >= 200,
  whole: () => true,
};

/** The arrangement that suits most of a type's components. */
export function collageLayout(sizes: readonly PictureSize[]): CollageLayout {
  if (!sizes.length) return "quad";
  const typical = { w: median(sizes.map((s) => s.w)), h: median(sizes.map((s) => s.h)) };
  return (["quad", "rows", "columns"] as const).find((l) => FITS[l](typical)) ?? "single";
}

/** The items to show, in the order given: the ones that suit the arrangement first. */
export function pickForCollage<T extends { size: PictureSize }>(
  items: readonly T[],
  layout: CollageLayout,
  count = COLLAGE_TILES[layout],
): T[] {
  const [fits, rest] = [true, false].map((want) =>
    items.filter((i) => FITS[layout](i.size) === want),
  );
  return [...(fits ?? []), ...(rest ?? [])].slice(0, count);
}
