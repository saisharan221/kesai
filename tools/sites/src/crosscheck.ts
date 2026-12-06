/**
 * Measured colours must agree with the pixels they describe.
 *
 * Computed styles can lie about what is on screen: `body` stays white while a full-screen app
 * root paints the page dark, a theme is applied by a class the measurement ran before, or specs
 * from the light run get attached to a dark screenshot. The pipeline once shipped a white
 * `palette.background` for a dark capture. This module compares a measured background colour with
 * the dominant colour of the screenshot (or of one part's crop) and fails when they disagree.
 */
import sharp from "sharp";
import { luminance, parseColor, type Rgb, toHex } from "./specs.ts";

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * The most common colour of an image region (relative box, 0–1), quantised to 4 bits per channel
 * and then averaged within the winning bin. Text and icons are thin, so for a surface the mode is
 * its fill.
 */
export async function dominantColour(
  image: string | Buffer,
  box?: Box,
): Promise<{ rgb: Rgb; share: number }> {
  let pipeline = sharp(image);
  if (box) {
    const meta = await sharp(image).metadata();
    const W = meta.width ?? 0;
    const H = meta.height ?? 0;
    const left = Math.max(0, Math.round(box.x * W));
    const top = Math.max(0, Math.round(box.y * H));
    pipeline = pipeline.extract({
      left,
      top,
      width: Math.max(1, Math.min(W - left, Math.round(box.w * W))),
      height: Math.max(1, Math.min(H - top, Math.round(box.h * H))),
    });
  }
  const { data, info } = await pipeline
    .removeAlpha()
    .resize(160, 160, { fit: "inside", kernel: "nearest" })
    .raw()
    .toBuffer({ resolveWithObject: true });
  const bins = new Map<number, { n: number; r: number; g: number; b: number }>();
  const pixels = info.width * info.height;
  for (let i = 0; i < pixels; i++) {
    const r = data[i * 3] ?? 0;
    const g = data[i * 3 + 1] ?? 0;
    const b = data[i * 3 + 2] ?? 0;
    const key = ((r >> 4) << 8) | ((g >> 4) << 4) | (b >> 4);
    const bin = bins.get(key) ?? { n: 0, r: 0, g: 0, b: 0 };
    bin.n++;
    bin.r += r;
    bin.g += g;
    bin.b += b;
    bins.set(key, bin);
  }
  let best = { n: 0, r: 0, g: 0, b: 0 };
  for (const bin of bins.values()) if (bin.n > best.n) best = bin;
  const n = Math.max(1, best.n);
  return {
    rgb: { r: Math.round(best.r / n), g: Math.round(best.g / n), b: Math.round(best.b / n) },
    share: best.n / Math.max(1, pixels),
  };
}

/** Euclidean distance in sRGB, 0–441. Small (< 24) means "the same colour" after compression. */
export function rgbDistance(a: Rgb, b: Rgb): number {
  return Math.hypot(a.r - b.r, a.g - b.g, a.b - b.b);
}

export interface BackgroundCheck {
  pass: boolean;
  measured: string;
  observed: string;
  /** Share of the region's pixels in the dominant colour. */
  share: number;
  distance: number;
  note?: string;
}

/** Above this sRGB distance the measured background is not what the screenshot shows. */
export const MAX_BACKGROUND_DISTANCE = 40;

/**
 * Compare a measured background with the screenshot. Fails when the colours differ, when one is
 * light and the other dark (the white-on-dark bug), or when a `dark` variant is light.
 */
export async function crossCheckBackground(input: {
  measured: string;
  image: string | Buffer;
  box?: Box;
  variant?: "light" | "dark" | "phone";
}): Promise<BackgroundCheck> {
  const measuredRgb = parseColor(input.measured);
  const { rgb, share } = await dominantColour(input.image, input.box);
  const observed = toHex(rgb);
  if (!measuredRgb) {
    return {
      pass: false,
      measured: input.measured,
      observed,
      share,
      distance: 441,
      note: "unparseable colour",
    };
  }
  const measured = toHex(measuredRgb);
  const distance = Math.round(rgbDistance(measuredRgb, rgb));
  const lm = luminance(measuredRgb);
  const lo = luminance(rgb);
  const notes: string[] = [];
  if (lm > 0.5 !== lo > 0.5 && Math.abs(lm - lo) > 0.3) {
    notes.push(
      `measured ${lm > 0.5 ? "light" : "dark"} but the screenshot is ${lo > 0.5 ? "light" : "dark"}`,
    );
  }
  if (input.variant === "dark" && lo > 0.5) notes.push("dark variant renders a light background");
  if (distance > MAX_BACKGROUND_DISTANCE) notes.push(`colours differ by ${distance}`);
  return {
    pass: notes.length === 0,
    measured,
    observed,
    share: Number(share.toFixed(3)),
    distance,
    ...(notes.length ? { note: notes.join("; ") } : {}),
  };
}
