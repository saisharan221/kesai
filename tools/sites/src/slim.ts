/**
 * Keeps a site's part screenshots small. A part's state screenshot is the whole screen, but only
 * its part's box (plus the build's crop margin) is ever read: build-sites, verify, match and the
 * element boxes all cut that rectangle. Everything outside it is painted one flat colour (the
 * crop's edge tone), which webp stores in almost nothing, and the file is re-encoded. The image
 * keeps its size, so every box stays where it was, and the crop is the same picture.
 *
 *   bun run slim --only twenty,umami          rewrite the part screenshots in place
 *   bun run slim --only twenty --check        list what would shrink, write nothing
 *
 * Keyboard-flow recordings (`recordings/*.webm`) over the budget's 300 KB are re-encoded as VP9
 * at a higher CRF (same size and frame rate; needs ffmpeg), the smallest CRF that fits.
 *
 * Idempotent: a screenshot whose outside is already flat is left alone. Screen screenshots
 * (`<screen>.<variant>.webp`, the page's hero and gallery card) are not touched.
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";
import { cropMargin, cropRect, edgeTone } from "./build.ts";
import { loadSites, stateImageFile } from "./content.ts";
import { CONTENT_DIR, onlyList } from "./paths.ts";

/** Kept around the build's crop, in image px, so a margin change doesn't cut into the part. */
const SLACK = 24;
const QUALITY = 88;

interface Slimmed {
  file: string;
  before: number;
  after: number;
  data: Buffer;
}

/** True when every pixel outside `rect` is one colour. */
async function outsideIsFlat(
  img: Buffer,
  rect: { left: number; top: number; width: number; height: number },
): Promise<boolean> {
  const { data, info } = await sharp(img).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height, channels } = info;
  let first: number | null = null;
  for (let y = 0; y < height; y += 3) {
    for (let x = 0; x < width; x += 3) {
      const inside =
        x >= rect.left && x < rect.left + rect.width && y >= rect.top && y < rect.top + rect.height;
      if (inside) continue;
      const i = (y * width + x) * channels;
      const v = ((data[i] ?? 0) << 16) | ((data[i + 1] ?? 0) << 8) | (data[i + 2] ?? 0);
      if (first === null) first = v;
      else if (Math.abs(v - first) > 0x030303) return false;
    }
  }
  return true;
}

export async function slimFile(
  file: string,
  box: { x: number; y: number; w: number; h: number },
  margin: number,
): Promise<Slimmed | null> {
  const img = fs.readFileSync(file);
  const meta = await sharp(img).metadata();
  const width = meta.width ?? 0;
  const height = meta.height ?? 0;
  const rect = cropRect(box, width, height, margin + SLACK);
  if (await outsideIsFlat(img, rect)) return null;
  const tone = await edgeTone(sharp(img).extract(cropRect(box, width, height, margin)));
  const part = await sharp(img).extract(rect).png().toBuffer();
  const out = await sharp({ create: { width, height, channels: 3, background: tone } })
    .composite([{ input: part, left: rect.left, top: rect.top }])
    .webp({ quality: QUALITY, effort: 6 })
    .toBuffer();
  if (out.length >= img.length) return null;
  return { file, before: img.length, after: out.length, data: out };
}

/** The budget's cap for one recording; re-encode above this. */
const WEBM_MAX = 300 * 1024;

/** Re-encode a recording at the lowest CRF that fits under WEBM_MAX, or null if it already fits. */
export function slimRecording(file: string): Slimmed | null {
  const before = fs.statSync(file).size;
  if (before <= WEBM_MAX) return null;
  const tmp = path.join(os.tmpdir(), `kesai-slim-${process.pid}.webm`);
  for (const crf of [36, 40, 44, 48, 52]) {
    const r = spawnSync(
      "ffmpeg",
      [
        "-v",
        "error",
        "-y",
        "-i",
        file,
        "-c:v",
        "libvpx-vp9",
        "-crf",
        String(crf),
        "-b:v",
        "0",
      ].concat(["-row-mt", "1", "-deadline", "good", "-cpu-used", "2", "-an", tmp]),
      { stdio: "inherit" },
    );
    if (r.status !== 0) throw new Error(`ffmpeg failed on ${file}`);
    const data = fs.readFileSync(tmp);
    if (data.length <= WEBM_MAX) {
      fs.rmSync(tmp, { force: true });
      return { file, before, after: data.length, data };
    }
  }
  fs.rmSync(tmp, { force: true });
  throw new Error(`${file} stays over ${WEBM_MAX / 1024} KB even at CRF 52: shorten the flow`);
}

async function main() {
  const argv = process.argv.slice(2);
  const check = argv.includes("--check");
  const only = onlyList(argv);
  let before = 0;
  let after = 0;
  for (const site of loadSites(undefined, only)) {
    for (const screen of site.screens) {
      for (const part of screen.parts) {
        for (const s of part.states ?? []) {
          for (const variant of s.variants) {
            const box = variant === "phone" ? (s.boxPhone ?? part.boxPhone) : (s.box ?? part.box);
            const file = stateImageFile(site.slug, screen.slug, part.slug, s.state, variant);
            if (!box || !fs.existsSync(file)) continue;
            const r = await slimFile(file, box, cropMargin({ pad: part.pad ?? 4 }));
            if (!r) continue;
            before += r.before;
            after += r.after;
            if (!check) fs.writeFileSync(file, r.data);
            console.log(
              `[slim] ${site.slug} ${file.split("/").pop()}: ${Math.round(r.before / 1024)} → ${Math.round(r.after / 1024)} KB`,
            );
          }
        }
      }
    }
    const recDir = path.join(CONTENT_DIR, site.slug, "recordings");
    for (const f of fs.existsSync(recDir) ? fs.readdirSync(recDir) : []) {
      if (!f.endsWith(".webm")) continue;
      const r = slimRecording(path.join(recDir, f));
      if (!r) continue;
      before += r.before;
      after += r.after;
      if (!check) fs.writeFileSync(r.file, r.data);
      console.log(
        `[slim] ${site.slug} ${f}: ${Math.round(r.before / 1024)} → ${Math.round(r.after / 1024)} KB`,
      );
    }
  }
  console.log(
    `[slim] ${check ? "would save" : "saved"} ${Math.round((before - after) / 1024)} KB (${Math.round(before / 1024)} → ${Math.round(after / 1024)} KB)`,
  );
}

if (import.meta.main) await main();
