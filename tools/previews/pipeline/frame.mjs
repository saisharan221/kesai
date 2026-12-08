// Where the component actually sits in a thumbnail: the box of pixels that differ from the page
// background (read from the corner, like the stage tone). The site centres that box in every tile,
// so demos that put their component at the top, off to one side, or under a label all line up.
// Returned in capture CSS px (the gate's 1024px viewport), whatever size the thumbnail was saved at.
import fs from "node:fs";
import sharp from "sharp";

const CAPTURE_WIDTH = 1024;
/** Per-channel difference from the background that counts as content (soft shadows don't). */
const THRESHOLD = 14;
/** A row or column needs this many content pixels, so stray anti-aliasing doesn't stretch the box. */
const MIN_PIXELS = 2;

/** @returns {Promise<{ x: number, y: number, w: number, h: number } | null>} */
export async function contentBox(file) {
  if (!fs.existsSync(file)) return null;
  const { data, info } = await sharp(file)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  const { width, height, channels } = info;
  const at = (x, y) => (y * width + x) * channels;
  const bg = at(Math.min(2, width - 1), Math.min(2, height - 1));
  const [br, bg_, bb] = [data[bg], data[bg + 1], data[bg + 2]];
  const rows = new Uint32Array(height);
  const cols = new Uint32Array(width);
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const i = at(x, y);
      if (
        Math.abs(data[i] - br) > THRESHOLD ||
        Math.abs(data[i + 1] - bg_) > THRESHOLD ||
        Math.abs(data[i + 2] - bb) > THRESHOLD
      ) {
        rows[y]++;
        cols[x]++;
      }
    }
  }
  const first = (a) => a.findIndex((n) => n >= MIN_PIXELS);
  const last = (a) => a.length - 1 - [...a].reverse().findIndex((n) => n >= MIN_PIXELS);
  const top = first(rows);
  const left = first(cols);
  if (top < 0 || left < 0) return null; // blank capture
  const k = CAPTURE_WIDTH / width;
  const round = (n) => Math.round(n * k);
  return {
    x: round(left),
    y: round(top),
    w: round(last(cols) - left + 1),
    h: round(last(rows) - top + 1),
  };
}
