// Paper for the parts of the home page that aren't drawn by its landscape, with the same grain,
// layers and light as that one (src/components/home/world/shaders.ts). Used by paper-edges.ts.

/* ---------- The grain ---------- */
const fract = (x: number) => x - Math.floor(x);
export const mix = (a: number, b: number, t: number) => a + (b - a) * t;
function hash(x: number, y: number) {
  let [a, b, c] = [fract(x * 0.1031), fract(y * 0.1031), fract(x * 0.1031)];
  const d = a * (b + 33.33) + b * (c + 33.33) + c * (a + 33.33);
  [a, b, c] = [a + d, b + d, c + d];
  return fract((a + b) * c);
}
const ease = (t: number) => t * t * t * (t * (t * 6 - 15) + 10);
function noise(x: number, y: number) {
  const [i, j] = [Math.floor(x), Math.floor(y)];
  const [u, v] = [ease(x - i), ease(y - j)];
  return mix(mix(hash(i, j), hash(i + 1, j), u), mix(hash(i, j + 1), hash(i + 1, j + 1), u), v);
}
export function fbm(x: number, y: number, n: number) {
  let [px, py, a, s] = [x, y, 0.5, 0];
  for (let i = 0; i < n; i++) {
    s += a * (noise(px, py) - 0.5);
    [px, py] = [(0.8 * px + 0.6 * py) * 2.03 + 7.1, (-0.6 * px + 0.8 * py) * 2.03 + 7.1];
    a *= 0.5;
  }
  return s;
}
export const smooth = (from: number, to: number, x: number) => {
  const t = Math.min(Math.max((x - from) / (to - from), 0), 1);
  return t * t * (3 - 2 * t);
};

export type Point = readonly [number, number];
export type Field = (x: number, y: number) => number;
export interface Size {
  w: number;
  h: number;
}

/* ---------- Lines ---------- */
/** One step of the survey, and how far a point may be from the line drawn without it (px). */
const CELL = 2;
const LOOSE = 0.45;

/** The longest line along which a field is nothing, its inside on the right (marching squares). */
export function contour(field: Field, size: Size): Point[] {
  const [cols, rows] = [size.w / CELL, size.h / CELL];
  const grid = Array.from({ length: rows + 1 }, (_, j) =>
    Array.from({ length: cols + 1 }, (_, i) => field(i * CELL, j * CELL)),
  );
  const next = new Map<string, Point>();
  const key = ([x, y]: Point) => `${x.toFixed(3)} ${y.toFixed(3)}`;
  const cross = (i: number, j: number, k: number, l: number): Point => {
    const [a, b] = [grid[j]?.[i] ?? 0, grid[l]?.[k] ?? 0];
    const t = a / (a - b);
    return [(i + (k - i) * t) * CELL, (j + (l - j) * t) * CELL];
  };
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const inside = [
        [i, j],
        [i + 1, j],
        [i + 1, j + 1],
        [i, j + 1],
      ].map(([x = 0, y = 0]) => (grid[y]?.[x] ?? 0) < 0);
      const edge = [
        () => cross(i, j, i + 1, j),
        () => cross(i + 1, j, i + 1, j + 1),
        () => cross(i, j + 1, i + 1, j + 1),
        () => cross(i, j, i, j + 1),
      ];
      // Every edge the line comes in through, with the one it leaves by.
      const crossed = [0, 1, 2, 3].filter((e) => inside[e] !== inside[(e + 1) % 4]);
      const into = crossed.filter((e) => inside[e]);
      const outOf = crossed.filter((e) => !inside[e]);
      for (const [n, e] of into.entries()) {
        const to = outOf[into.length > 1 ? n : 0];
        const [a, b] = [edge[e]?.(), to === undefined ? undefined : edge[to]?.()];
        if (a && b) next.set(key(a), b);
      }
    }
  }
  // An open line starts where no other step leads.
  const led = new Set([...next.values()].map(key));
  const starts = [...next.keys()].sort((a, b) => Number(led.has(a)) - Number(led.has(b)));
  let longest: Point[] = [];
  for (const start of starts) {
    if (!next.has(start)) continue;
    const [x = 0, y = 0] = start.split(" ").map(Number);
    const line: Point[] = led.has(start) ? [] : [[x, y]];
    let from = start;
    while (next.has(from)) {
      const p = next.get(from) as Point;
      next.delete(from);
      line.push(p);
      from = key(p);
    }
    if (line.length > longest.length) longest = line;
  }
  return longest;
}

/** Fewer points, none of them further than LOOSE from the line (Douglas and Peucker). */
export function simpler(points: readonly Point[]): Point[] {
  const [a, b] = [points[0], points.at(-1)];
  if (!a || !b || points.length < 3) return [...points];
  const [dx, dy] = [b[0] - a[0], b[1] - a[1]];
  const long = Math.hypot(dx, dy);
  let [far, at] = [0, 0];
  for (const [i, p] of points.entries()) {
    const d = long
      ? Math.abs((p[0] - a[0]) * dy - (p[1] - a[1]) * dx) / long
      : Math.hypot(p[0] - a[0], p[1] - a[1]);
    if (d > far) [far, at] = [d, i];
  }
  if (far <= LOOSE) return [a, b];
  return [...simpler(points.slice(0, at + 1)).slice(0, -1), ...simpler(points.slice(at))];
}

/** Each point counted from the one before it, `unit` to a pixel. */
export function steps(points: readonly Point[], unit: number) {
  const [first, ...rest] = points.map(
    ([x, y]) => [Math.round(x * unit), Math.round(y * unit)] as const,
  );
  if (!first) return "";
  let from = first;
  let d = `M${first.join(" ")}l`;
  for (const p of rest) {
    const [x, y] = [p[0] - from[0], p[1] - from[1]];
    if (x === 0 && y === 0) continue;
    d += `${d.endsWith("l") || x < 0 ? "" : " "}${x}${y < 0 ? "" : " "}${y}`;
    from = p;
  }
  return d;
}

/* ---------- Light ---------- */
/** Red, green and blue as light: 0 is none and 1 all of it. */
export type Tone = readonly [number, number, number];
export const rgb = (r: number, g: number, b: number): Tone => [
  (r / 255) ** 2.2,
  (g / 255) ** 2.2,
  (b / 255) ** 2.2,
];
export const blend = (a: Tone, b: Tone, t: number): Tone => [
  mix(a[0], b[0], t),
  mix(a[1], b[1], t),
  mix(a[2], b[2], t),
];
/** From a colour the way a stylesheet has it: lightness, chroma, hue. */
export function oklch(l: number, c: number, h: number): Tone {
  const [a, b] = [c * Math.cos((h * Math.PI) / 180), c * Math.sin((h * Math.PI) / 180)];
  const L = (l + 0.3963377774 * a + 0.2158037573 * b) ** 3;
  const M = (l - 0.1055613458 * a - 0.0638541728 * b) ** 3;
  const S = (l - 0.0894841775 * a - 1.291485548 * b) ** 3;
  const part = (x: number) => Math.min(Math.max(x, 0), 1);
  return [
    part(4.0767416621 * L - 3.3077115913 * M + 0.2309699292 * S),
    part(-1.2684380046 * L + 2.6097574011 * M - 0.3413193965 * S),
    part(-0.0041960863 * L - 0.7034186147 * M + 1.707614701 * S),
  ];
}

/** The way the light travels, as in the landscape. */
const LIGHT = [0.56, 0.83] as const;

export interface Relief extends Size {
  /** Up is towards the reader. The paper on top is where this is above 0. */
  height: Field;
  /** Down to where each sheet below it reaches, and its colour. */
  sheets: readonly { down: number; tone: Tone }[];
  /** The paper on top: its colour so far in from its rim (px), that of the rim where it faces the
      light, and how much of it is painted at a point; the rest is left out of the picture. */
  top: { tone: (inside: number) => Tone; rim: Tone; there: Field };
  /** How dark a sheet is under the ones above it, and how much brighter its rim is: at least, and
      where it faces the light. */
  shade: number;
  lit: readonly [number, number];
  /** How much of the light gets to a point, where it isn't all of it. */
  reached?: Field;
  /** The shadow of all of it on what lies below: how far off, how soft (px), how dark, its colour. */
  shadow: { off: number; soft: number; dark: number; tone: Tone };
}

/** The same, out of focus: three times the mean of the dots around each (close to a real blur). */
function blurred(from: Float32Array, cols: number, rows: number, reach: number) {
  let a = from;
  const r = Math.max(Math.round(reach), 1);
  for (let pass = 0; pass < 3; pass++) {
    for (const [long, wide, step, next] of [
      [cols, rows, 1, cols],
      [rows, cols, cols, 1],
    ] as const) {
      const b = new Float32Array(a.length);
      for (let line = 0; line < wide; line++) {
        const dot = (i: number) =>
          a[line * next + Math.min(Math.max(i, 0), long - 1) * step] as number;
        let sum = 0;
        for (let i = -r; i <= r; i++) sum += dot(i);
        for (let i = 0; i < long; i++) {
          b[line * next + i * step] = sum / (2 * r + 1);
          sum += dot(i + r + 1) - dot(i - r);
        }
      }
      a = b;
    }
  }
  return a;
}

/** The picture of it, `scale` dots to a pixel: red, green, blue and how much covers what is below. */
export function paint(relief: Relief, scale: number) {
  const { sheets, top, shade, lit, shadow, reached = () => 1 } = relief;
  const margin = Math.ceil((shadow.off + shadow.soft * 2) * scale);
  const [w, h] = [relief.w * scale, relief.h * scale];
  const [cols, rows] = [w + 2 * margin, h + 2 * margin];
  const levels = [0, ...sheets.map((s) => -s.down)];
  const up = new Float32Array(cols * rows);
  const solid = new Float32Array(cols * rows);
  for (let j = 0; j < rows; j++) {
    for (let i = 0; i < cols; i++) {
      const o = j * cols + i;
      up[o] = relief.height((i - margin + 0.5) / scale, (j - margin + 0.5) / scale);
      solid[o] = Number((up[o] as number) > (levels.at(-1) as number));
    }
  }
  const dark = blurred(solid, cols, rows, (shadow.soft * scale) / 2);
  const dot = (i: number, j: number) =>
    Math.min(Math.max(Math.round(j), 0), rows - 1) * cols +
    Math.min(Math.max(Math.round(i), 0), cols - 1);
  /** Its height and slope at a dot. */
  const at = (i: number, j: number) => {
    const dx = (((up[dot(i + 1, j)] as number) - (up[dot(i - 1, j)] as number)) / 2) * scale;
    const dy = (((up[dot(i, j + 1)] as number) - (up[dot(i, j - 1)] as number)) / 2) * scale;
    return { up: up[dot(i, j)] as number, dx, dy, slope: Math.max(Math.hypot(dx, dy), 0.0009) };
  };
  const data = new Uint8ClampedArray(w * h * 4);
  for (let y = 0; y < h; y++) {
    for (let x = 0; x < w; x++) {
      const [i, j] = [x + margin, y + margin];
      const g = at(i, j);
      const facing = Math.max((g.dx * LIGHT[0] + g.dy * LIGHT[1]) / g.slope, 0);
      const light: [number, number, number] = [0, 0, 0];
      let [cover, left] = [0, 1];
      const add = (tone: Tone, much: number, factor = 1) => {
        for (const k of [0, 1, 2] as const) light[k] += left * much * tone[k] * factor;
        cover += left * much;
      };
      for (const [n, level] of levels.entries()) {
        const d = (g.up - level) / g.slope; // px in from this sheet's rim
        const there = Math.min(Math.max(d * scale + 0.5, 0), 1);
        if (there <= 0) continue;
        if (n === 0) {
          const rim = smooth(2.4, 0.3, d) * (0.35 + 0.65 * facing);
          const much = there * top.there((x + 0.5) / scale, (y + 0.5) / scale);
          add(blend(top.tone(d), top.rim, rim), much);
        } else {
          let bright = reached((x + 0.5) / scale, (y + 0.5) / scale); // under the sheets above it
          for (let m = n - 1; m >= Math.max(0, n - 4); m--) {
            const drop = n - m;
            const r = at(i - LIGHT[0] * drop * 5.2 * scale, j - LIGHT[1] * drop * 5.2 * scale);
            const over = (r.up - (levels[m] as number)) / r.slope;
            const soft = 1.6 + drop * 3.4;
            bright *= 1 - smooth(-soft, soft, over) * (0.4 / (1 + drop * 0.55)) * shade;
          }
          const rim = smooth(1.7, 0.2, d) * mix(lit[0], lit[1], facing);
          add((sheets[n - 1] as { tone: Tone }).tone, there, bright * (1 + rim));
        }
        left *= 1 - there;
        if (left < 0.004) break;
      }
      if (left > 0.004) {
        const o = dot(i - LIGHT[0] * shadow.off * scale, j - LIGHT[1] * shadow.off * scale);
        add(shadow.tone, shadow.dark * (dark[o] as number));
      }
      const o = (y * w + x) * 4;
      for (const k of [0, 1, 2] as const)
        data[o + k] = cover > 0 ? 255 * Math.min(light[k] / cover, 1) ** (1 / 2.2) : 0;
      data[o + 3] = 255 * cover;
    }
  }
  return { data: Buffer.from(data.buffer), info: { width: w, height: h, channels: 4 as const } };
}

/* ---------- Sheets of their own shapes ---------- */
export interface Cut {
  /** How far a point is in from the edge of the sheet (px), or less than nothing outside it. */
  inside: Field;
  tone: Tone | ((x: number, y: number) => Tone);
  /** How far above the one below it lies (px). */
  up: number;
}

/** Sheets laid on one another from the first to the last, the first of them everywhere. */
export function pile(size: Size, cuts: readonly Cut[], scale: number) {
  const [w, h] = [size.w * scale, size.h * scale];
  const data = new Uint8ClampedArray(w * h * 3);
  for (let j = 0; j < h; j++) {
    for (let i = 0; i < w; i++) {
      const [x, y] = [(i + 0.5) / scale, (j + 0.5) / scale];
      let light: [number, number, number] = [0, 0, 0];
      for (const { inside, tone, up } of cuts) {
        const d = inside(x, y);
        if (up > 0) {
          const near = inside(x - LIGHT[0] * up * 0.45, y - LIGHT[1] * up * 0.45);
          const far = inside(x - LIGHT[0] * up * 1.5, y - LIGHT[1] * up * 1.5);
          const dark =
            1 -
            (1 - 0.34 * smooth(-up * 0.5, up * 0.5, near)) *
              (1 - 0.42 * smooth(-up * 1.6, up * 1.6, far));
          light = light.map(
            (c, k) => c * (1 - dark * ([0.94, 0.92, 0.82][k] as number)),
          ) as typeof light;
        }
        const there = Math.min(Math.max(d * scale + 0.5, 0), 1);
        if (there <= 0) continue;
        const dx = inside(x + 0.5, y) - inside(x - 0.5, y);
        const dy = inside(x, y + 0.5) - inside(x, y - 0.5);
        const facing = (dx * LIGHT[0] + dy * LIGHT[1]) / Math.max(Math.hypot(dx, dy), 0.001);
        const rim = up > 0 ? smooth(1.5, 0.3, d) * facing * 0.42 : 0;
        const grain = fbm(x * 0.9 + 3, y * 0.9, 2) * 0.07;
        const own = typeof tone === "function" ? tone(x, y) : tone;
        light = light.map((c, k) =>
          mix(
            c,
            (own[k] as number) * (1 + grain + Math.max(rim, -0.25)) + Math.max(rim, 0) * 0.05,
            there,
          ),
        ) as typeof light;
      }
      for (const k of [0, 1, 2] as const)
        data[(j * w + i) * 3 + k] = 255 * Math.min(light[k], 1) ** (1 / 2.2);
    }
  }
  return { data: Buffer.from(data.buffer), info: { width: w, height: h, channels: 3 as const } };
}
