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
 * Capture runs both on what it writes (teardown.ts `screenshotState`, deep.ts `recordFlow`), so
 * a new capture lands within budget without running this by hand.
 *
 * Idempotent: a screenshot whose outside is already flat is left alone. Screen screenshots
 * (`<screen>.<variant>.webp`, the page's hero and gallery card) are not touched.
 */
import { spawnSync } from "node:child_process";
import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import sharp from "sharp";
import { cropMargin, cropRect, edgeTone, growMargin } from "./build.ts";
import { type CropMargin, loadSites, stateImageFile } from "./content.ts";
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

/** True when the image outside `rect` is already one colour. Lossy webp rings a little where the
 * fill meets the part, so a sample may sit a few levels off the tone and 1 in 100 may stray. */
async function outsideIsFlat(
  img: Buffer,
  rect: { left: number; top: number; width: number; height: number },
): Promise<boolean> {
  const { data, info } = await sharp(img).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const { width, height, channels } = info;
  let tone: number[] | null = null;
  let samples = 0;
  let off = 0;
  for (let y = 0; y < height; y += 3) {
    for (let x = 0; x < width; x += 3) {
      const inside =
        x >= rect.left && x < rect.left + rect.width && y >= rect.top && y < rect.top + rect.height;
      if (inside) continue;
      const i = (y * width + x) * channels;
      const v = [data[i] ?? 0, data[i + 1] ?? 0, data[i + 2] ?? 0];
      tone ??= v;
      samples++;
      if (v.some((c, k) => Math.abs(c - (tone?.[k] ?? 0)) > 6)) off++;
    }
  }
  return off <= samples / 100;
}

export async function slimFile(
  file: string,
  box: { x: number; y: number; w: number; h: number },
  margin: CropMargin,
): Promise<Slimmed | null> {
  // Read it directly (no exists-then-read race): a state that was never shot has nothing to slim.
  const img = readIfExists(file);
  if (!img) return null;
  const meta = await sharp(img).metadata();
  const width = meta.width ?? 0;
  const height = meta.height ?? 0;
  const rect = cropRect(box, width, height, growMargin(margin, SLACK));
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

/** The file's bytes, or null when it doesn't exist. */
function readIfExists(file: string): Buffer | null {
  try {
    return fs.readFileSync(file);
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return null;
    throw e;
  }
}

/** A directory's entries, or none when it doesn't exist. */
function listIfExists(dir: string): string[] {
  try {
    return fs.readdirSync(dir);
  } catch (e) {
    if ((e as NodeJS.ErrnoException).code === "ENOENT") return [];
    throw e;
  }
}

/** The budget's cap for one recording; re-encode above this. */
const WEBM_MAX = 300 * 1024;

export const FFMPEG_PATHS = [
  "/opt/homebrew/bin/ffmpeg",
  "/usr/local/bin/ffmpeg",
  "/usr/bin/ffmpeg",
];

/** ffmpeg to run: `$FFMPEG`, a usual install path, or `ffmpeg` on PATH. Throws, saying how to
 * get it, when none runs: a raw Playwright webm is several times the budget. */
export function findFfmpeg(): string {
  const tried = [process.env.FFMPEG, ...FFMPEG_PATHS, "ffmpeg"].filter((c): c is string => !!c);
  for (const bin of tried) {
    if (spawnSync(bin, ["-hide_banner", "-version"], { stdio: "ignore" }).status === 0) return bin;
  }
  throw new Error(
    "ffmpeg not found: recordings are re-encoded with it to fit the 300 KB budget. Install it " +
      `(brew install ffmpeg, apt-get install ffmpeg) or set FFMPEG to its path. Tried: ${tried.join(", ")}`,
  );
}

/** Re-encode a recording at the lowest CRF that fits under WEBM_MAX, or null if it already fits. */
export function slimRecording(file: string, ffmpeg?: string): Slimmed | null {
  // Its size from the bytes read, not a separate stat: one read, no check-then-use.
  const before = fs.readFileSync(file).length;
  if (before <= WEBM_MAX) return null;
  const bin = ffmpeg ?? findFfmpeg();
  // A private directory, not a predictable name in the shared temp dir.
  const tmpDir = fs.mkdtempSync(path.join(os.tmpdir(), "kesai-slim-"));
  const tmp = path.join(tmpDir, "out.webm");
  try {
    for (const crf of [36, 40, 44, 48, 52]) {
      const r = spawnSync(
        bin,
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
      if (data.length <= WEBM_MAX) return { file, before, after: data.length, data };
    }
    throw new Error(`${file} stays over ${WEBM_MAX / 1024} KB even at CRF 52: shorten the flow`);
  } finally {
    fs.rmSync(tmpDir, { recursive: true, force: true });
  }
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
            if (!box) continue;
            const r = await slimFile(file, box, cropMargin(part));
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
    for (const f of listIfExists(recDir)) {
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
