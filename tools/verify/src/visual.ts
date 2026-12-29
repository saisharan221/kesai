/**
 * Visual score: how close a render is to the original state crop, 0–100.
 *
 * Both images are normalised first. Each is cropped to the measured box and scaled to the same
 * width (128 px, keeping its aspect ratio) and blurred slightly (σ = 1 px). The shorter one is then padded to the taller one's
 * height with its own edge colour. A kit that is shorter than the original is compared as if it
 * sat on its own background, so the rows it lacks count against it.
 *
 * The score combines two measures:
 * - structure: SSIM on luminance over 8×8 windows (stride 4). Each window is weighted by how much
 *   detail it holds, so the empty background two panels share can't carry the score.
 * - colour: 1 minus the mean colour distance over 8×8 px blocks, which catches a theme mismatch.
 *
 * Before scoring, the render is aligned on the original: the shift within ±5% of each of the
 * original's dimensions (min 1 px) that lines their structure up best. Placement a few pixels off is not a different
 * look; a different layout finds no shift that fits.
 *
 * score = 100 × structure^STRUCTURE_POWER × colour^COLOUR_POWER, clamped to 0–100.
 *
 * `visual.test.ts` holds the calibration: identical images score 100; the same image re-encoded
 * or shifted by a pixel stays near the top; light vs dark of the same part and a plain list in
 * place of the part score low.
 */
import sharp from "sharp";
import type { Box } from "./data.ts";

export const NORMAL_WIDTH = 128;
/** Gaussian blur (px at NORMAL_WIDTH) before comparing: layout counts, sub-pixel glyph placement does not. */
export const BLUR = 1;
const WINDOW = 8;
const STRIDE = 4;
/** Detail floor (luma std-dev units): a flat window still counts, just very little. */
const FLAT_WEIGHT = 1;
const C1 = (0.01 * 255) ** 2;
const C2 = (0.03 * 255) ** 2;
export const STRUCTURE_POWER = 1.5;
export const COLOUR_POWER = 2;

export interface Raster {
  /** RGB, 3 bytes per pixel. */
  data: Uint8Array;
  width: number;
  height: number;
}

/** Image px kept around a box: the same on every side, or one number per side. */
export type Margin = number | { top: number; right: number; bottom: number; left: number };
export const marginSides = (m: Margin) =>
  typeof m === "number" ? { top: m, right: m, bottom: m, left: m } : m;

/** `input`, cut to `box` (relative) plus `margin` image px around it when given. */
export async function rasterOf(
  input: Buffer | string,
  box?: Box,
  margin: Margin = 0,
): Promise<Raster> {
  let img = sharp(input).removeAlpha();
  if (box) {
    const meta = await sharp(input).metadata();
    const W = meta.width ?? 1;
    const H = meta.height ?? 1;
    const m = marginSides(margin);
    const left = Math.max(0, Math.round(box.x * W) - m.left);
    const top = Math.max(0, Math.round(box.y * H) - m.top);
    const right = Math.min(W, Math.round((box.x + box.w) * W) + m.right);
    const bottom = Math.min(H, Math.round((box.y + box.h) * H) + m.bottom);
    const width = Math.max(1, right - left);
    const height = Math.max(1, bottom - top);
    img = sharp(input).removeAlpha().extract({ left, top, width, height });
  }
  const { data, info } = await img.raw().toBuffer({ resolveWithObject: true });
  return { data: new Uint8Array(data), width: info.width, height: info.height };
}

async function scaleTo(r: Raster, width: number): Promise<Raster> {
  const height = Math.max(WINDOW, Math.round((r.height * width) / r.width));
  const { data, info } = await sharp(Buffer.from(r.data), {
    raw: { width: r.width, height: r.height, channels: 3 },
  })
    .resize(width, height, { fit: "fill", kernel: "lanczos3" })
    .blur(BLUR)
    .raw()
    .toBuffer({ resolveWithObject: true });
  return { data: new Uint8Array(data), width: info.width, height: info.height };
}

/** The most common colour on the bottom edge (coarse buckets): what the image sits on. */
export function edgeTone(r: Raster): [number, number, number] {
  const counts = new Map<number, { n: number; rgb: [number, number, number] }>();
  const y = r.height - 1;
  for (let x = 0; x < r.width; x++) {
    const i = (y * r.width + x) * 3;
    const rgb: [number, number, number] = [r.data[i] ?? 0, r.data[i + 1] ?? 0, r.data[i + 2] ?? 0];
    const key = ((rgb[0] >> 3) << 10) | ((rgb[1] >> 3) << 5) | (rgb[2] >> 3);
    const c = counts.get(key);
    if (c) c.n++;
    else counts.set(key, { n: 1, rgb });
  }
  let best: { n: number; rgb: [number, number, number] } = { n: 0, rgb: [255, 255, 255] };
  for (const c of counts.values()) if (c.n > best.n) best = c;
  return best.rgb;
}

function padTo(r: Raster, height: number): Raster {
  if (r.height >= height) return r;
  const out = new Uint8Array(r.width * height * 3);
  out.set(r.data);
  const [cr, cg, cb] = edgeTone(r);
  for (let i = r.data.length; i < out.length; i += 3) {
    out[i] = cr;
    out[i + 1] = cg;
    out[i + 2] = cb;
  }
  return { data: out, width: r.width, height };
}

/** Same width, same height: ready to compare pixel for pixel. */
export async function normalise(
  a: Raster,
  b: Raster,
  width = NORMAL_WIDTH,
): Promise<[Raster, Raster]> {
  // Same width: pad to the same height first, so both scale by one factor. Scaling 771 and 772
  // rows separately rounds each height, which drifts the rows apart down the image (a one-row
  // difference cost 7 points on a 1748x771 crop).
  if (a.width === b.width && a.height !== b.height) {
    const h = Math.max(a.height, b.height);
    [a, b] = [padTo(a, h), padTo(b, h)];
  }
  const [sa, sb] = await Promise.all([scaleTo(a, width), scaleTo(b, width)]);
  const h = Math.max(sa.height, sb.height);
  return [padTo(sa, h), padTo(sb, h)];
}

function luma(r: Raster): Float64Array {
  const out = new Float64Array(r.width * r.height);
  for (let p = 0; p < out.length; p++) {
    const i = p * 3;
    out[p] = 0.299 * (r.data[i] ?? 0) + 0.587 * (r.data[i + 1] ?? 0) + 0.114 * (r.data[i + 2] ?? 0);
  }
  return out;
}

/** Detail-weighted mean SSIM over luminance windows, -1..1. */
export function structure(a: Raster, b: Raster): number {
  const la = luma(a);
  const lb = luma(b);
  const w = a.width;
  let sum = 0;
  let weights = 0;
  const n = WINDOW * WINDOW;
  for (let y = 0; y + WINDOW <= a.height; y += STRIDE) {
    for (let x = 0; x + WINDOW <= w; x += STRIDE) {
      let ma = 0;
      let mb = 0;
      for (let dy = 0; dy < WINDOW; dy++) {
        for (let dx = 0; dx < WINDOW; dx++) {
          const p = (y + dy) * w + x + dx;
          ma += la[p] ?? 0;
          mb += lb[p] ?? 0;
        }
      }
      ma /= n;
      mb /= n;
      let va = 0;
      let vb = 0;
      let cov = 0;
      for (let dy = 0; dy < WINDOW; dy++) {
        for (let dx = 0; dx < WINDOW; dx++) {
          const p = (y + dy) * w + x + dx;
          const da = (la[p] ?? 0) - ma;
          const db = (lb[p] ?? 0) - mb;
          va += da * da;
          vb += db * db;
          cov += da * db;
        }
      }
      va /= n - 1;
      vb /= n - 1;
      cov /= n - 1;
      const ssim =
        ((2 * ma * mb + C1) * (2 * cov + C2)) / ((ma * ma + mb * mb + C1) * (va + vb + C2));
      const weight = Math.sqrt(Math.max(va, vb)) + FLAT_WEIGHT;
      sum += ssim * weight;
      weights += weight;
    }
  }
  return weights ? sum / weights : 1;
}

/** 1 minus the mean RGB distance between 8×8 block averages, 0..1. */
export function colour(a: Raster, b: Raster): number {
  const B = 8;
  let total = 0;
  let blocks = 0;
  for (let y = 0; y + B <= a.height; y += B) {
    for (let x = 0; x + B <= a.width; x += B) {
      const ma = [0, 0, 0];
      const mb = [0, 0, 0];
      for (let dy = 0; dy < B; dy++) {
        for (let dx = 0; dx < B; dx++) {
          const i = ((y + dy) * a.width + x + dx) * 3;
          for (let c = 0; c < 3; c++) {
            ma[c] = (ma[c] ?? 0) + (a.data[i + c] ?? 0);
            mb[c] = (mb[c] ?? 0) + (b.data[i + c] ?? 0);
          }
        }
      }
      let d = 0;
      for (let c = 0; c < 3; c++) d += (((ma[c] ?? 0) - (mb[c] ?? 0)) / (B * B)) ** 2;
      total += Math.sqrt(d) / (255 * Math.sqrt(3));
      blocks++;
    }
  }
  return blocks ? 1 - total / blocks : 1;
}

export interface VisualScore {
  score: number;
  structure: number;
  colour: number;
}

/** Largest shift tried when aligning, as a share of each dimension of the original (min 1 px). */
export const MAX_SHIFT_SHARE = 0.05;

/** The shift limits for an original `width × height` px (at NORMAL_WIDTH): per axis. */
export const shiftLimits = (width: number, height: number) => ({
  x: Math.max(1, Math.round(width * MAX_SHIFT_SHARE)),
  y: Math.max(1, Math.round(height * MAX_SHIFT_SHARE)),
});

/** `r` moved by (dx, dy), the uncovered edge filled with its own edge tone. */
export function shift(r: Raster, dx: number, dy: number): Raster {
  if (!dx && !dy) return r;
  const out = new Uint8Array(r.data.length);
  const [cr, cg, cb] = edgeTone(r);
  for (let y = 0; y < r.height; y++) {
    for (let x = 0; x < r.width; x++) {
      const sx = x - dx;
      const sy = y - dy;
      const o = (y * r.width + x) * 3;
      if (sx < 0 || sy < 0 || sx >= r.width || sy >= r.height) {
        out[o] = cr;
        out[o + 1] = cg;
        out[o + 2] = cb;
      } else {
        const i = (sy * r.width + sx) * 3;
        out[o] = r.data[i] ?? 0;
        out[o + 1] = r.data[i + 1] ?? 0;
        out[o + 2] = r.data[i + 2] ?? 0;
      }
    }
  }
  return { data: out, width: r.width, height: r.height };
}

/**
 * Align `b` on `a`: the shift within `limits` (±5% of each of the original's dimensions) that
 * maximises structure. A rebuild placed a few pixels lower than the original is the same picture;
 * a different layout finds no shift that lines its rows up, so it stays low. Per axis, so a short
 * part (a toolbar) can't be rescued by sliding it a large share of its own height. Coarse pass,
 * then refined around the best.
 */
export function align(
  a: Raster,
  b: Raster,
  limits = shiftLimits(a.width, a.height),
): { dx: number; dy: number; structure: number } {
  let best = { dx: 0, dy: 0, structure: structure(a, b) };
  const tryAt = (dx: number, dy: number) => {
    if (Math.abs(dx) > limits.x || Math.abs(dy) > limits.y) return;
    const v = structure(a, shift(b, dx, dy));
    if (v > best.structure) best = { dx, dy, structure: v };
  };
  const step = (n: number) => (n >= 4 ? 2 : 1);
  for (let dy = -limits.y; dy <= limits.y; dy += step(limits.y)) {
    for (let dx = -limits.x; dx <= limits.x; dx += step(limits.x)) tryAt(dx, dy);
  }
  const { dx: cx, dy: cy } = best;
  for (let dy = cy - 1; dy <= cy + 1; dy++) {
    for (let dx = cx - 1; dx <= cx + 1; dx++) tryAt(dx, dy);
  }
  return best;
}

/** The top-left `width`×`height` of a raster. */
function cropTo(r: Raster, width: number, height: number): Raster {
  if (r.width === width && r.height === height) return r;
  const data = new Uint8Array(width * height * 3);
  for (let y = 0; y < height; y++)
    data.set(r.data.subarray(y * r.width * 3, (y * r.width + width) * 3), y * width * 3);
  return { data, width, height };
}

/** Sizes this close are the same box rounded differently: crop, don't rescale one of them. */
export const SAME_SIZE_PX = 2;

export async function compare(a: Raster, b: Raster): Promise<VisualScore> {
  // A box stored to four decimals and a live render can round a pixel apart (520 vs 521 wide).
  // Rescaling text by one pixel costs ~7% structure, so crop both to the size they share.
  if (
    (a.width !== b.width || a.height !== b.height) &&
    Math.abs(a.width - b.width) <= SAME_SIZE_PX &&
    Math.abs(a.height - b.height) <= SAME_SIZE_PX
  ) {
    const w = Math.min(a.width, b.width);
    const h = Math.min(a.height, b.height);
    [a, b] = [cropTo(a, w, h), cropTo(b, w, h)];
  }
  const [na, nb] = await normalise(a, b);
  // Limits from the original's own height at this width, not the padded one.
  const ownHeight = Math.max(1, Math.round((a.height * na.width) / a.width));
  const { dx, dy, structure: s } = align(na, nb, shiftLimits(na.width, ownHeight));
  const c = colour(na, shift(nb, dx, dy));
  const raw = Math.max(0, s) ** STRUCTURE_POWER * Math.max(0, c) ** COLOUR_POWER;
  return {
    score: Math.round(Math.min(100, Math.max(0, raw * 100))),
    structure: Math.round(s * 1000) / 1000,
    colour: Math.round(c * 1000) / 1000,
  };
}
