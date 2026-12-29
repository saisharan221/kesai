/**
 * The photos behind the landing page's screens: one set of dunes (apps/web/public/media/dunes.webp)
 * graded to six times of day, so the light changes with the product and the place stays the same.
 * The page ends there too, at night, behind the setup list.
 *
 *   bun run scripts/backdrops.ts
 *
 * A gradient map: each pixel's brightness picks a colour between a scene's darkest shadow and the
 * light on its ridges, with a little of the photo's own colour kept so it stays a photo.
 */
import fs from "node:fs";
import path from "node:path";
import sharp from "sharp";

const WEB = path.resolve(import.meta.dir, "../../../apps/web/public/media");
const OUT = path.join(WEB, "stage");
const WIDTH = 1824;
const HEIGHT = 1080;
/** The part of the photo used: its lit ridges run through the strip above the product. */
const CROP = { left: 150, top: 186, width: 1631, height: 966 };
const GAMMA = 0.7;
const KEEP = 0.12;

type Stop = [at: number, colour: string];
export const LIGHT: Record<string, Stop[]> = {
  "blue-hour": [
    [0, "#0a1430"],
    [0.18, "#12306e"],
    [0.42, "#2f63b8"],
    [0.7, "#9fbbe6"],
    [1, "#f3f1f5"],
  ],
  dawn: [
    [0, "#2a1f4d"],
    [0.18, "#5b3f86"],
    [0.42, "#b56b93"],
    [0.7, "#f3b39a"],
    [1, "#ffeedd"],
  ],
  dusk: [
    [0, "#2b1236"],
    [0.18, "#6d1f55"],
    [0.42, "#c8455f"],
    [0.7, "#f5a07c"],
    [1, "#ffe9d2"],
  ],
  sunset: [
    [0, "#4a1d14"],
    [0.18, "#8a3a1b"],
    [0.42, "#d27a2f"],
    [0.7, "#f4c273"],
    [1, "#fff3d6"],
  ],
  overcast: [
    [0, "#0c2a2c"],
    [0.18, "#17504f"],
    [0.42, "#3f8a80"],
    [0.7, "#b4d3bf"],
    [1, "#f5f6ea"],
  ],
  night: [
    [0, "#04060f"],
    [0.18, "#0a1128"],
    [0.42, "#1e2c57"],
    [0.7, "#6f83b8"],
    [1, "#e3e9fb"],
  ],
  noon: [
    [0, "#0d4a78"],
    [0.18, "#1d78b0"],
    [0.42, "#5fb0d6"],
    [0.7, "#e4d3b4"],
    [1, "#fff8ea"],
  ],
};

const rgb = (hex: string) => [1, 3, 5].map((i) => Number.parseInt(hex.slice(i, i + 2), 16));

function table(stops: Stop[]): Uint8Array {
  const out = new Uint8Array(256 * 3);
  for (let i = 0; i < 256; i++) {
    const l = (i / 255) ** GAMMA;
    let k = 0;
    while (k < stops.length - 2 && l > (stops[k + 1] as Stop)[0]) k++;
    const [p0, c0] = stops[k] as Stop;
    const [p1, c1] = stops[k + 1] as Stop;
    const t = Math.min(1, Math.max(0, (l - p0) / (p1 - p0)));
    const a = rgb(c0);
    const b = rgb(c1);
    for (let j = 0; j < 3; j++) {
      out[i * 3 + j] = Math.round((a[j] as number) + ((b[j] as number) - (a[j] as number)) * t);
    }
  }
  return out;
}

if (import.meta.main) {
  fs.mkdirSync(OUT, { recursive: true });
  const { data, info } = await sharp(path.join(WEB, "dunes.webp"))
    .extract(CROP)
    .resize(WIDTH, HEIGHT)
    .removeAlpha()
    .raw()
    .toBuffer({ resolveWithObject: true });
  for (const [name, stops] of Object.entries(LIGHT)) {
    const map = table(stops);
    const out = Buffer.alloc(data.length);
    for (let i = 0; i < data.length; i += 3) {
      const px = [data[i], data[i + 1], data[i + 2]] as [number, number, number];
      const l = Math.round(0.3 * px[0] + 0.59 * px[1] + 0.11 * px[2]);
      for (let j = 0; j < 3; j++) {
        out[i + j] = Math.round((map[l * 3 + j] as number) * (1 - KEEP) + (px[j] as number) * KEEP);
      }
    }
    const file = path.join(OUT, `${name}.webp`);
    await sharp(out, { raw: { width: info.width, height: info.height, channels: 3 } })
      .webp({ quality: 74, effort: 6 })
      .toFile(file);
    console.log(`${name}.webp ${Math.round(fs.statSync(file).size / 1024)} KB`);
  }
}
