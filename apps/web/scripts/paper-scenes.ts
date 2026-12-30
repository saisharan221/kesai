/**
 * Cuts the pictures on the cards of the home page's board out of paper. Writes
 *
 *   public/media/home/card-*.webp
 *
 *   bun run apps/web/scripts/paper-scenes.ts [name]
 */
import { createRequire } from "node:module";
import { fileURLToPath } from "node:url";
import { blend, type Cut, type Field, fbm, pile, rgb, smooth, type Tone } from "./paper.ts";

const root = fileURLToPath(new URL("../../../", import.meta.url));
const sharp = createRequire(`${root}tools/sites/package.json`)("sharp");
const only = process.argv[2];

/** Twice the size on the card, for sharp screens. */
const SIZE = { w: 320, h: 112 };
const SCALE = 2;

const hex = (code: string): Tone =>
  rgb(
    Number.parseInt(code.slice(1, 3), 16),
    Number.parseInt(code.slice(3, 5), 16),
    Number.parseInt(code.slice(5, 7), 16),
  );
const all: Field = () => 99;
const disc =
  (cx: number, cy: number, r: number): Field =>
  (x, y) =>
    r - Math.hypot(x - cx, y - cy);
/** Everything below a line that runs from left to right. */
const below =
  (line: (x: number) => number): Field =>
  (x, y) => {
    const slope = (line(x + 1) - line(x - 1)) / 2;
    return (y - line(x)) / Math.hypot(1, slope);
  };
/** What is inside every edge of a shape with straight sides, given clockwise. */
const polygon =
  (...points: readonly (readonly [number, number])[]): Field =>
  (x, y) => {
    let d = 1e9;
    for (const [n, [ax, ay]] of points.entries()) {
      const [bx, by] = points[(n + 1) % points.length] as readonly [number, number];
      const long = Math.hypot(bx - ax, by - ay);
      d = Math.min(d, ((bx - ax) * (y - ay) - (by - ay) * (x - ax)) / long);
    }
    return d;
  };
const either =
  (...fields: readonly Field[]): Field =>
  (x, y) =>
    Math.max(...fields.map((f) => f(x, y)));
const both =
  (...fields: readonly Field[]): Field =>
  (x, y) =>
    Math.min(...fields.map((f) => f(x, y)));
/** How far a point is from a line through some others. */
const from = (x: number, y: number, line: readonly (readonly [number, number])[]) => {
  let near = 1e9;
  let along = 0;
  let at = 0;
  for (let n = 1; n < line.length; n++) {
    const [a, b] = [line[n - 1], line[n]] as [readonly [number, number], readonly [number, number]];
    const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
    const long = Math.hypot(dx, dy);
    const t = Math.min(Math.max(((x - a[0]) * dx + (y - a[1]) * dy) / long ** 2, 0), 1);
    const d = Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy);
    if (d < near) [near, along] = [d, at + t * long];
    at += long;
  }
  return { near, along, long: at };
};
const curve = (f: (t: number) => readonly [number, number], n = 60) =>
  Array.from({ length: n + 1 }, (_, i) => f(i / n));

const scenes: Record<string, () => Cut[]> = {
  /** A map before dawn, with a way across it. */
  map: () => {
    const land = (x: number, y: number) =>
      fbm(x * 0.0125 + 8.2, y * 0.0125 + 2.4, 4) * 2.1 +
      0.95 * Math.exp(-(((x - 236) / 74) ** 2 + ((y - 34) / 52) ** 2)) +
      0.6 * Math.exp(-(((x - 66) / 62) ** 2 + ((y - 92) / 46) ** 2));
    const tones = ["#123a47", "#17505a", "#1f696c", "#33877f", "#5ba693", "#92c5a6", "#cfe3bd"];
    const way = curve((t) => [34 + t * 236, 84 - t * 46 + Math.sin(t * 7.2) * 15 * (1 - t * 0.35)]);
    const [endX, endY] = way.at(-1) as readonly [number, number];
    return [
      { inside: all, tone: hex("#0c2733"), up: 0 },
      ...tones.map((code, n) => ({
        inside: (x: number, y: number) => (land(x, y) - (-0.12 + n * 0.2)) * 46,
        tone: hex(code),
        up: 3.4,
      })),
      {
        inside: (x, y) => {
          const { near, along } = from(x, y, way);
          return along % 11 < 6.6 ? 1.7 - near : -1;
        },
        tone: hex("#ffd27a"),
        up: 1,
      },
      { inside: disc(34, 84, 5.2), tone: hex("#ffd27a"), up: 2 },
      { inside: disc(34, 84, 2.1), tone: hex("#0c2733"), up: 0 },
      {
        inside: either(
          disc(endX, endY - 17, 9.5),
          polygon([endX - 8.6, endY - 13], [endX + 8.6, endY - 13], [endX, endY + 1]),
        ),
        tone: hex("#ff7a4d"),
        up: 4,
      },
      { inside: disc(endX, endY - 17, 3.8), tone: hex("#fff3dd"), up: 0 },
    ];
  },

  /** The sun coming up behind five ridges. */
  sunrise: () => {
    const ridge = (n: number, base: number, high: number, wide: number) =>
      below(
        (x) =>
          base -
          high * (0.5 + 1.25 * fbm(x * wide + n * 17.3, n * 5.1, 4)) -
          high * 0.4 * Math.sin(x * wide * 1.7 + n * 2.1),
      );
    const [sunX, sunY] = [206, 60];
    return [
      { inside: all, tone: hex("#ffc58a"), up: 0 },
      { inside: disc(sunX, sunY, 74), tone: hex("#ffcf97"), up: 3 },
      { inside: disc(sunX, sunY, 54), tone: hex("#ffdba8"), up: 3 },
      { inside: disc(sunX, sunY, 37), tone: hex("#ffe8bf"), up: 3 },
      { inside: disc(sunX, sunY, 22), tone: hex("#fffaf0"), up: 4 },
      { inside: ridge(1, 72, 26, 0.014), tone: hex("#f79a78"), up: 4 },
      { inside: ridge(2, 84, 24, 0.017), tone: hex("#e0706f"), up: 5 },
      { inside: ridge(3, 95, 24, 0.02), tone: hex("#a94a74"), up: 5 },
      { inside: ridge(4, 106, 22, 0.024), tone: hex("#66336f"), up: 6 },
      { inside: ridge(5, 117, 20, 0.03), tone: hex("#31204f"), up: 6 },
    ];
  },

  /** Somebody is in: a hut in the snow, at night. */
  hut: () => {
    const peak = (cx: number, top: number, wide: number, seed: number) =>
      below((x) => top + (Math.abs(x - cx) * 62) / wide + fbm(x * 0.06 + seed, seed, 4) * 20);
    const hill = (base: number, high: number, at: number) =>
      below(
        (x) => base - high * Math.exp(-(((x - at) / 120) ** 2)) + fbm(x * 0.012 + at, 3, 2) * 9,
      );
    const fir = (x: number, y: number, tall: number): Field =>
      either(
        ...[0, 1, 2].map((n) =>
          polygon(
            [x, y - tall + n * tall * 0.24],
            [x + tall * (0.17 + n * 0.055), y - tall * (0.56 - n * 0.24)],
            [x - tall * (0.17 + n * 0.055), y - tall * (0.56 - n * 0.24)],
          ),
        ),
      );
    const stars = [
      [24, 18],
      [58, 34],
      [92, 12],
      [131, 26],
      [168, 11],
      [251, 40],
      [298, 16],
      [283, 58],
      [12, 52],
    ] as const;
    const [hx, hy] = [196, 90];
    return [
      { inside: all, tone: hex("#1b2560"), up: 0 },
      {
        inside: either(...stars.map(([x, y], n) => disc(x, y, n % 3 ? 0.9 : 1.4))),
        tone: hex("#dfe6ff"),
        up: 0,
      },
      { inside: disc(252, 30, 25), tone: hex("#26337a"), up: 3 },
      { inside: disc(252, 30, 14), tone: hex("#fff0c4"), up: 3 },
      { inside: peak(96, 22, 74, 4.2), tone: hex("#3a4c9b"), up: 5 },
      {
        inside: both(peak(96, 22, 74, 4.2), (x, y) => 46 + fbm(x * 0.11, 9.3, 3) * 26 - y),
        tone: hex("#dce6ff"),
        up: 2,
      },
      { inside: peak(236, 46, 92, 11.7), tone: hex("#5367b8"), up: 5 },
      { inside: hill(88, 14, 60), tone: hex("#9db2ea"), up: 5 },
      {
        inside: either(fir(36, 88, 40), fir(62, 90, 30), fir(286, 92, 38), fir(262, 90, 27)),
        tone: hex("#1d4a5c"),
        up: 4,
      },
      {
        inside: polygon(
          [hx, hy - 42],
          [hx + 24, hy - 22],
          [hx + 24, hy + 14],
          [hx - 24, hy + 14],
          [hx - 24, hy - 22],
        ),
        tone: hex("#a8432f"),
        up: 4,
      },
      {
        inside: polygon([hx - 14, hy - 14], [hx - 1, hy - 14], [hx - 1, hy - 1], [hx - 14, hy - 1]),
        tone: hex("#ffd766"),
        up: 0,
      },
      {
        inside: polygon(
          [hx + 6, hy - 14],
          [hx + 16, hy - 14],
          [hx + 16, hy + 14],
          [hx + 6, hy + 14],
        ),
        tone: hex("#6d2a22"),
        up: 0,
      },
      {
        inside: polygon(
          [hx + 9, hy - 44],
          [hx + 16, hy - 44],
          [hx + 16, hy - 26],
          [hx + 9, hy - 26],
        ),
        tone: hex("#7f3327"),
        up: 3,
      },
      {
        inside: either(
          polygon([hx - 1, hy - 46], [hx + 6, hy - 40], [hx - 28, hy - 13], [hx - 34, hy - 19]),
          polygon([hx + 1, hy - 46], [hx + 34, hy - 19], [hx + 28, hy - 13], [hx - 6, hy - 40]),
        ),
        tone: hex("#f4f7ff"),
        up: 5,
      },
      { inside: hill(107, 12, 200), tone: hex("#e6edff"), up: 5 },
    ];
  },

  /** A river that has left its bed. */
  river: () => {
    const bed = curve((t) => [
      -20 + t * 360,
      60 + Math.sin(t * 6.6 + 0.4) * 27 + Math.sin(t * 13 + 2) * 6,
    ]);
    const wet = (x: number, y: number) =>
      from(x, y, bed).near + fbm(x * 0.03 + 4, y * 0.03 + 8, 4) * 30;
    const banks = [
      [44, "#8dbb62"],
      [33, "#6da655"],
      [24, "#4a8f53"],
      [17, "#8ed0d9"],
      [11.5, "#4fabcd"],
      [6.5, "#2c83bb"],
      [2, "#1c5f9e"],
    ] as const;
    return [
      {
        inside: all,
        tone: (x, y) =>
          blend(hex("#b4cf7a"), hex("#a5c56f"), smooth(-0.2, 0.2, fbm(x * 0.02, y * 0.02, 2))),
        up: 0,
      },
      // Each one is the hole in the sheet above it, so it is lit from the other side.
      ...banks.map(([reach, code]) => ({
        inside: (x: number, y: number) => reach - wet(x, y),
        tone: hex(code),
        up: 2.6,
      })),
      ...[0, 1, 2, 3, 4].map((n) => ({
        inside: disc(119 + n * 3.4 + (n % 2) * 2.4, 43 + n * 11.6, 5 - (n % 2) * 0.7),
        tone: hex("#f3ead2"),
        up: 3,
      })),
    ];
  },
};

for (const [name, cuts] of Object.entries(scenes)) {
  if (only && only !== name) continue;
  const { data, info } = pile(SIZE, cuts(), SCALE);
  const { size } = await sharp(data, { raw: info })
    .webp({ quality: 88, smartSubsample: true, effort: 6 })
    .toFile(`${root}apps/web/public/media/home/card-${name}.webp`);
  console.log(`card-${name}.webp`, `${(size / 1024).toFixed(1)} KB`);
}
