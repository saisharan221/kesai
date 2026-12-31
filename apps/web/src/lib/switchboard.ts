// The footer's switchboard: the wordmark spelled by a wall of toggle switches (a 5×7 bitmap face).
// Letter switches boot on in a wave when it scrolls into view; the pointer flips the switches it
// passes, which spring back a moment later; a press sends a ring of flips across the board.
// Each is a slot cut in the page with a knob in it, like the switches on the home page. It is painted
// once for every step of the way from off to on; the board is made of those pictures, and frames run
// only while a switch is moving. `mountSwitchboard` returns a cleanup that cancels the pending frame
// and removes every listener and observer.
import { isLight, reducedMotion } from "./css-color.ts";

const GLYPHS: Record<string, string> = {
  A: ".###.#...##...#######...##...##...#",
  B: "####.#...##...#####.#...##...#####.",
  C: ".###.#...##....#....#....#...#.###.",
  D: "####.#...##...##...##...##...#####.",
  E: "######....#....####.#....#....#####",
  F: "######....#....####.#....#....#....",
  G: ".###.#...##....#.####...##...#.####",
  H: "#...##...##...#######...##...##...#",
  I: ".###...#....#....#....#....#...###.",
  J: "..###...#....#....#....#.#..#..##..",
  K: "#...##..#.#.#..##...#.#..#..#.#...#",
  L: "#....#....#....#....#....#....#####",
  M: "#...###.###.#.##.#.##...##...##...#",
  N: "#...##...###..##.#.##..###...##...#",
  O: ".###.#...##...##...##...##...#.###.",
  P: "####.#...##...#####.#....#....#....",
  Q: ".###.#...##...##...##.#.##..#..##.#",
  R: "####.#...##...#####.#.#..#..#.#...#",
  S: ".#####....#.....###.....#....#####.",
  T: "#####..#....#....#....#....#....#..",
  U: "#...##...##...##...##...##...#.###.",
  V: "#...##...##...##...##...#.#.#...#..",
  W: "#...##...##...##.#.##.#.##.#.#.#.#.",
  X: "#...##...#.#.#...#...#.#.#...##...#",
  Y: "#...##...#.#.#...#....#....#....#..",
  Z: "#####....#...#...#...#...#....#####",
};

/** Rows of switches above and below the words. */
const PAD = 2;

/** How many switches the words take, one word per line. The wall is at least a little wider. */
export function boardSize(words: readonly string[]): { cols: number; rows: number } {
  const lines = words.length ? words : [""];
  return {
    cols: Math.max(1, ...lines.map((w) => w.length * 6 - 1)),
    rows: lines.length * 7 + (lines.length - 1) * 2 + PAD * 2,
  };
}

/** Split a camel-cased name into one word per line ("CompareComponents" → two lines). */
export function wordmarkLines(name: string): string[] {
  // Not split with a look-behind: Safari before 16.4 can't read one, and stops at the whole file.
  return name
    .replace(/([a-z])([A-Z])/g, "$1 $2")
    .split(/\s+/)
    .map((w) => w.replace(/[^A-Za-z]/g, ""))
    .filter(Boolean);
}

type Rgb = readonly [number, number, number];
/** Off and on: the floor of the slot, what the page is made of from its edge down, the light and
    the dark side of the knob, and how dark it is in the corner that gets no light. */
interface Look {
  floor: Rgb;
  walls: readonly [Rgb, Rgb, Rgb, Rgb];
  knob: readonly [Rgb, Rgb];
  shade: number;
}
const LOOKS: Record<"dark" | "light", readonly [Look, Look]> = {
  dark: [
    {
      floor: [9, 11, 22],
      walls: [
        [46, 60, 118],
        [31, 42, 92],
        [21, 29, 66],
        [14, 19, 42],
      ],
      knob: [
        [50, 55, 72],
        [27, 29, 38],
      ],
      shade: 0.8,
    },
    {
      floor: [48, 92, 246],
      walls: [
        [150, 178, 255],
        [84, 118, 236],
        [46, 72, 184],
        [28, 46, 134],
      ],
      knob: [
        [255, 255, 255],
        [217, 221, 232],
      ],
      shade: 0.5,
    },
  ],
  light: [
    {
      floor: [205, 214, 236],
      walls: [
        [236, 241, 252],
        [226, 233, 249],
        [215, 224, 245],
        [204, 215, 241],
      ],
      knob: [
        [255, 255, 255],
        [238, 241, 248],
      ],
      shade: 0.22,
    },
    {
      floor: [44, 84, 224],
      walls: [
        [206, 220, 252],
        [160, 186, 246],
        [112, 143, 232],
        [74, 106, 212],
      ],
      knob: [
        [255, 255, 255],
        [232, 236, 246],
      ],
      shade: 0.42,
    },
  ],
};
/** How far each wall reaches in from the edge, and how much further on the side it is seen from. */
const WALLS = [
  [1, 0, 0],
  [1.8, 0.8, 1.2],
  [2.8, 1.5, 2.6],
  [3.6, 2.2, 4.2],
] as const;
/** The way from off to on, in this many pictures. */
const STEPS = 14;

/** One switch, `p` of the way from off to on, `w` by `h`. */
function paint(
  ctx: CanvasRenderingContext2D,
  w: number,
  h: number,
  p: number,
  looks: readonly [Look, Look],
) {
  const [off, on] = looks;
  const mix = (a: Rgb, b: Rgb, alpha = 1) =>
    `rgb(${a.map((v, k) => Math.round(v + ((b[k] as number) - v) * p)).join(" ")} / ${alpha})`;
  const u = h / 22;
  const pill = (inset: number, x = 0, y = 0) => {
    const path = new Path2D();
    const [pw, ph] = [w - inset * 2, h - inset * 2];
    path.roundRect(inset + x, inset + y, Math.max(pw, 0), Math.max(ph, 0), Math.max(ph / 2, 0));
    return path;
  };
  ctx.save();
  ctx.clip(pill(0));
  ctx.fillStyle = mix(off.floor, on.floor);
  ctx.fillRect(0, 0, w, h);
  // The page around it keeps the light off the floor.
  const around = new Path2D();
  around.rect(-w, -h * 2, w * 3, h * 5);
  around.addPath(pill(2 * u));
  ctx.shadowColor = `rgb(4 8 28 / ${off.shade + (on.shade - off.shade) * p})`;
  const scale = ctx.getTransform().a;
  ctx.shadowBlur = 7 * u * scale;
  ctx.shadowOffsetX = 3 * u * scale;
  ctx.shadowOffsetY = 6 * u * scale;
  ctx.fill(around, "evenodd");
  ctx.shadowColor = "transparent";
  for (const n of [3, 2, 1, 0] as const) {
    const [inset, x, y] = WALLS[n];
    const wall = pill(-2);
    wall.addPath(pill(Math.max(inset * u, n ? 0 : 0.7), x * u, y * u));
    ctx.fillStyle = mix(off.walls[n], on.walls[n]);
    ctx.fill(wall, "evenodd");
  }
  const r = h / 2 - 3.4 * u;
  const [x, y] = [h / 2 + p * (w - h) - 0.4 * u, h / 2 - 0.9 * u];
  const dot = (dx = 0, dy = 0) => {
    ctx.beginPath();
    ctx.arc(x + dx, y + dy, r, 0, Math.PI * 2);
  };
  ctx.shadowColor = `rgb(2 5 20 / ${(off.shade + (on.shade - off.shade) * p) * 0.8 + 0.1})`;
  ctx.shadowBlur = 4 * u * scale;
  ctx.shadowOffsetX = 2 * u * scale;
  ctx.shadowOffsetY = 3.6 * u * scale;
  ctx.fillStyle = mix(off.knob[0], on.knob[0]);
  dot();
  ctx.fill();
  ctx.shadowColor = "transparent";
  // Its lit edge stays, the rest gets darker towards the lower right.
  dot();
  ctx.clip();
  const across = ctx.createLinearGradient(x - r * 0.6, y - r, x + r * 0.6, y + r);
  across.addColorStop(0, mix(off.knob[0], on.knob[0]));
  across.addColorStop(1, mix(off.knob[1], on.knob[1]));
  ctx.fillStyle = across;
  dot(0.9 * u, 1.2 * u);
  ctx.fill();
  ctx.restore();
}

export type SwitchboardCleanup = () => void;

/** The canvas is as wide as the page and gives the size of a switch by its height; the wall has as
    many switches as it takes to go from one edge to the other, the words in the middle. */
export function mountSwitchboard(
  canvas: HTMLCanvasElement,
  words: readonly string[],
  onFlips?: (total: number) => void,
): SwitchboardCleanup {
  const maybeCtx = canvas.getContext("2d");
  if (!maybeCtx) return () => {};
  const ctx: CanvasRenderingContext2D = maybeCtx;
  const { cols: wide, rows } = boardSize(words);
  const still = reducedMotion();
  let cols = 0;
  let n = 0;
  let base = new Uint8Array(0);
  let pos = new Float32Array(0);
  let bootAt = new Float64Array(0);
  let flipFrom = new Float64Array(0);
  let flipTo = new Float64Array(0);
  let booted = false;
  let disposed = false;
  let flips = 0;
  let raf = 0;
  let last = 0;
  let dpr = 1;
  let pitch = 0;
  /** Where the first switch starts: before the edge, when the wall is wider than the page. */
  let from = 0;
  /** Every step from off to on, side by side; how large one is. */
  const steps = document.createElement("canvas");
  let size = { w: 0, h: 0 };

  const lay = (count: number) => {
    cols = count;
    n = cols * rows;
    base = new Uint8Array(n);
    words.forEach((word, line) => {
      const x0 = Math.round((cols - (word.length * 6 - 1)) / 2);
      const y0 = PAD + line * 9;
      [...word.toUpperCase()].forEach((ch, k) => {
        const g = GLYPHS[ch];
        if (!g) return;
        for (let i = 0; i < 35; i++) {
          if (g[i] === "#") base[(y0 + Math.floor(i / 5)) * cols + x0 + k * 6 + (i % 5)] = 1;
        }
      });
    });
    pos = Float32Array.from(base, (v) => (booted ? v : 0));
    bootAt = new Float64Array(n).fill(booted ? 0 : Number.POSITIVE_INFINITY);
    flipFrom = new Float64Array(n);
    flipTo = new Float64Array(n);
  };

  const target = (i: number, now: number): number => {
    const lit = base[i] === 1 && now >= (bootAt[i] ?? Number.POSITIVE_INFINITY);
    const flipped = now >= (flipFrom[i] ?? 0) && now < (flipTo[i] ?? 0);
    return lit !== flipped ? 1 : 0;
  };

  const paintSteps = () => {
    if (!pitch) return;
    const w = pitch * (pitch < 16 ? 0.86 : 0.82);
    const h = w * (pitch < 16 ? 0.68 : 0.6);
    size = { w: Math.ceil(w * dpr), h: Math.ceil(h * dpr) };
    steps.width = size.w * STEPS;
    steps.height = size.h;
    const pen = steps.getContext("2d");
    if (!pen) return;
    const looks = LOOKS[isLight() ? "light" : "dark"];
    for (let i = 0; i < STEPS; i++) {
      pen.setTransform(dpr, 0, 0, dpr, i * size.w, 0);
      paint(pen, w, h, i / (STEPS - 1), looks);
    }
  };

  const draw = () => {
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    if (!pitch) return;
    const { w, h } = size;
    const cell = pitch * dpr;
    for (let i = 0; i < n; i++) {
      const x = Math.round(from * dpr + (i % cols) * cell + (cell - w) / 2);
      const y = Math.round(Math.floor(i / cols) * cell + (cell - h) / 2);
      ctx.drawImage(steps, Math.round((pos[i] ?? 0) * (STEPS - 1)) * w, 0, w, h, x, y, w, h);
    }
  };

  const resize = () => {
    const [w, h] = [canvas.clientWidth, canvas.clientHeight];
    if (!w || !h) return;
    dpr = Math.min(window.devicePixelRatio || 1, 2);
    pitch = h / rows;
    // As many as fit, and one more when that puts the words in the middle.
    const fits = Math.ceil(w / pitch - 0.05);
    const count = Math.max(fits + ((fits - wide) % 2 === 0 ? 0 : 1), wide);
    if (count !== cols) lay(count);
    from = (w - cols * pitch) / 2;
    canvas.width = Math.round(w * dpr);
    canvas.height = Math.round(h * dpr);
    paintSteps();
    draw();
  };

  const frame = (now: number) => {
    if (disposed) return;
    const k = Math.min(1, ((now - last) / 1000) * 16);
    last = now;
    let busy = false;
    for (let i = 0; i < n; i++) {
      const t = target(i, now);
      const d = t - (pos[i] ?? 0);
      if (Math.abs(d) > 0.004) {
        pos[i] = (pos[i] ?? 0) + d * k;
        busy = true;
      } else pos[i] = t;
      if (now < (flipTo[i] ?? 0) || (base[i] && now < (bootAt[i] ?? 0))) busy = true;
    }
    draw();
    raf = busy ? requestAnimationFrame(frame) : 0;
  };

  const wake = () => {
    if (disposed) return;
    if (flips) onFlips?.(flips);
    if (still) {
      const now = performance.now();
      for (let i = 0; i < n; i++) pos[i] = target(i, now);
      draw();
      return;
    }
    if (!raf) {
      last = performance.now();
      raf = requestAnimationFrame(frame);
    }
  };

  const cellAt = (e: PointerEvent): readonly [number, number] => {
    const rect = canvas.getBoundingClientRect();
    return [(e.clientX - rect.left - from) / pitch, (e.clientY - rect.top) / pitch];
  };

  // A sweep flips the switches near the pointer; each springs back after a beat.
  const onMove = (e: PointerEvent) => {
    if (!booted || !pitch) return;
    const [cx, cy] = cellAt(e);
    const now = performance.now();
    const R = 1.7;
    for (let y = Math.max(0, Math.floor(cy - R)); y <= Math.min(rows - 1, Math.ceil(cy + R)); y++) {
      for (
        let x = Math.max(0, Math.floor(cx - R));
        x <= Math.min(cols - 1, Math.ceil(cx + R));
        x++
      ) {
        const d = Math.hypot(x + 0.5 - cx, y + 0.5 - cy);
        if (d > R) continue;
        const i = y * cols + x;
        if (now >= (flipTo[i] ?? 0)) {
          flipFrom[i] = now + d * 25;
          flips++;
        }
        flipTo[i] = Math.max(flipTo[i] ?? 0, now + 650 + d * 90);
      }
    }
    wake();
  };

  // A press sends a ring of flips outward across the whole board.
  const onDown = (e: PointerEvent) => {
    if (!booted || !pitch) return;
    const [cx, cy] = cellAt(e);
    const now = performance.now();
    for (let i = 0; i < n; i++) {
      const d = Math.hypot((i % cols) + 0.5 - cx, Math.floor(i / cols) + 0.5 - cy);
      const from = now + d * 22;
      flipFrom[i] = from;
      flipTo[i] = from + 260;
    }
    flips += n;
    wake();
  };

  const recolor = () => {
    if (disposed) return;
    paintSteps();
    draw();
  };

  resize();
  canvas.addEventListener("pointermove", onMove);
  canvas.addEventListener("pointerdown", onDown);
  window.addEventListener("cc:theme", recolor);

  const resizeObserver = new ResizeObserver(resize);
  resizeObserver.observe(canvas);

  // The theme can also change without the event (another tab, devtools): watch data-theme.
  const themeObserver = new MutationObserver(recolor);
  themeObserver.observe(document.documentElement, { attributeFilter: ["data-theme"] });

  const io = new IntersectionObserver(
    (entries) => {
      if (booted || !entries.some((e) => e.isIntersecting)) return;
      io.disconnect();
      const now = performance.now();
      for (let i = 0; i < n; i++) {
        if (base[i]) bootAt[i] = still ? 0 : now + (i % cols) * 16 + Math.floor(i / cols) * 10;
      }
      booted = true;
      wake();
    },
    { threshold: 0.35 },
  );
  io.observe(canvas);

  return () => {
    disposed = true;
    if (raf) cancelAnimationFrame(raf);
    raf = 0;
    canvas.removeEventListener("pointermove", onMove);
    canvas.removeEventListener("pointerdown", onDown);
    window.removeEventListener("cc:theme", recolor);
    resizeObserver.disconnect();
    themeObserver.disconnect();
    io.disconnect();
  };
}
