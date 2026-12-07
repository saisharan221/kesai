// Calibration of the visual score against Twenty's captured command menu. The bounds are the
// contract: if a change to visual.ts moves any of these, the score means something else now.
import { describe, expect, test } from "bun:test";
import path from "node:path";
import sharp from "sharp";
import { loadPart, VERIFY_DIR } from "./data.ts";
import { compare, rasterOf } from "./visual.ts";

const part = loadPart("twenty", "command-menu");
const state = (s: string, v: string) => {
  const found = part.states.find((x) => x.state === s && x.variant === v);
  if (!found) throw new Error(`no ${s}.${v}`);
  return found;
};
const crop = (s: string, v: string) => rasterOf(state(s, v).file, state(s, v).box);

describe("visual score calibration", () => {
  test("identical images score 100", async () => {
    const a = await crop("default", "light");
    expect((await compare(a, a)).score).toBe(100);
  });

  test("the same render re-encoded or at another scale stays at 95+", async () => {
    const s = state("default", "light");
    const a = await crop("default", "light");
    const jpeg = await rasterOf(await sharp(s.file).jpeg({ quality: 50 }).toBuffer(), s.box);
    const small = await rasterOf(await sharp(s.file).resize(1440).toBuffer(), s.box);
    expect((await compare(a, jpeg)).score).toBeGreaterThanOrEqual(95);
    expect((await compare(a, small)).score).toBeGreaterThanOrEqual(95);
  });

  test("a crop a pixel narrower or shorter scores as the same image (100)", async () => {
    const a = await crop("default", "light");
    const { data, info } = await sharp(Buffer.from(a.data), {
      raw: { width: a.width, height: a.height, channels: 3 },
    })
      .extract({ left: 0, top: 0, width: a.width - 1, height: a.height - 1 })
      .raw()
      .toBuffer({ resolveWithObject: true });
    const b = { data: new Uint8Array(data), width: info.width, height: info.height };
    expect((await compare(a, b)).score).toBe(100);
  });

  test("one extra row at the bottom costs nothing: both scale by the same factor", async () => {
    // Cal.com's embed dialog: a 1748x771 crop at 1.5x, where scaling 771 and 772 rows separately
    // drifted the rows apart (a 97 became a 90).
    const embed = loadPart("calcom", "embed-dialog");
    const s = embed.states.find((x) => x.state === "default" && x.variant === "light");
    if (!s) throw new Error("no default.light");
    const crop = (rows: number) =>
      sharp(s.file).extract({ left: 206, top: 290, width: 1748, height: rows }).toBuffer();
    const a = await rasterOf(await crop(771));
    expect((await compare(a, await rasterOf(await crop(772)))).score).toBeGreaterThanOrEqual(98);
  });

  test("a 2px offset is tolerated (85+): a rebuild is never pixel-aligned", async () => {
    const s = state("default", "light");
    const meta = await sharp(s.file).metadata();
    const W = meta.width ?? 0;
    const H = meta.height ?? 0;
    const left = Math.round(s.box.x * W) + 2;
    const shifted = await rasterOf(
      await sharp(s.file)
        .extract({ left, top: 2, width: W - left, height: H - 2 })
        .toBuffer(),
    );
    expect((await compare(await crop("default", "light"), shifted)).score).toBeGreaterThanOrEqual(
      85,
    );
  });

  test("the same picture moved by up to ~4% of its width is aligned and scores 90+", async () => {
    const s = state("default", "light");
    const meta = await sharp(s.file).metadata();
    const left = Math.round(s.box.x * (meta.width ?? 0));
    const cut = (dx: number, dy: number) =>
      sharp(s.file)
        .extract({ left: left - dx, top: 30 - dy, width: 600, height: 1200 })
        .toBuffer()
        .then((b) => rasterOf(b));
    const base = await cut(0, 0);
    expect((await compare(base, await cut(24, 24))).score).toBeGreaterThanOrEqual(90);
  });

  test("a short part moved by 25% of its own height scores low: alignment is per axis", async () => {
    const s = state("default", "light");
    const meta = await sharp(s.file).metadata();
    const left = Math.round(s.box.x * (meta.width ?? 0));
    // A 600×150 strip (search bar and first rows): toolbar-like, 4:1.
    const strip = (top: number) =>
      sharp(s.file)
        .extract({ left, top, width: 600, height: 150 })
        .toBuffer()
        .then((b) => rasterOf(b));
    const base = await strip(60);
    expect((await compare(base, await strip(64))).score).toBeGreaterThanOrEqual(90);
    expect((await compare(base, await strip(60 + 37))).score).toBeLessThanOrEqual(35);
  });

  test("states of the same part that look alike score high; a different layout drops", async () => {
    const d = await crop("default", "light");
    expect((await compare(d, await crop("selected", "light"))).score).toBeGreaterThanOrEqual(90);
    // Filtering to a handful of rows is a different picture.
    expect((await compare(d, await crop("filled", "light"))).score).toBeLessThan(40);
  });

  test("the wrong theme scores near zero", async () => {
    const score = (await compare(await crop("default", "light"), await crop("default", "dark")))
      .score;
    expect(score).toBeLessThanOrEqual(10);
  });

  test("an obviously different component (a plain list) scores low", async () => {
    const list = await rasterOf(path.join(VERIFY_DIR, "fixtures", "plain-list.png"));
    expect((await compare(await crop("default", "light"), list)).score).toBeLessThanOrEqual(25);
  });
});
