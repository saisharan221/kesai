// How paper comes out of the slot, is torn off, falls, and is let go of. Lengths are in pixels of
// the page, times in seconds.
import { type Picture, press, type Sheet } from "./sheets.ts";

interface Spring {
  at: number;
  speed: number;
}
const follow = (s: Spring, to: number, pull: number, slows: number, dt: number) => {
  s.speed += (pull * (to - s.at) - slows * s.speed) * dt;
  s.at += s.speed * dt;
};
const rests = (s: Spring, to: number, near = 0.05) =>
  Math.abs(s.at - to) < near && Math.abs(s.speed) < near * 20;
const ramp = (from: number, to: number, x: number) => {
  const t = Math.min(Math.max((x - from) / (to - from), 0), 1);
  return t * t * (3 - 2 * t);
};
const FALLS = 3400;

/** Runs `step` for every frame until it says that everything lies still, and again when woken. */
function clock(step: (dt: number) => boolean) {
  let [frame, last] = [0, 0];
  const tick = (now: number) => {
    const dt = Math.min((now - last) / 1000, 1 / 30);
    last = now;
    frame = step(dt) ? requestAnimationFrame(tick) : 0;
  };
  return {
    wake() {
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    },
    stop() {
      cancelAnimationFrame(frame);
    },
  };
}
const STEPS = 6;

/** Loads pictures for a canvas, and lets go of all of it afterwards. */
async function open(canvas: HTMLCanvasElement, files: readonly string[]) {
  const images = await Promise.all(
    files.map(async (src) => {
      const image = new Image();
      image.src = src;
      await image.decode();
      return image;
    }),
  );
  if (!canvas.isConnected) return;
  const paper = press(canvas);
  const pictures = paper && images.map((image) => paper.picture(image));
  if (!paper || !pictures?.every((p) => p !== undefined)) return;
  return { paper, pictures: pictures as Picture[] };
}
const byDay = () => document.documentElement.dataset.theme === "light";

/** Where things are on the canvas. */
export interface Place {
  x: number;
  w: number;
  /** Where paper comes out, or is bound, and where it goes in. */
  top: number;
  bottom: number;
}

/* ---------- Papers out of a slot ---------- */
/** One row of print, and how long it takes. */
const ROW = { high: 24, takes: 0.056 };
/** The end of the paper rolls up: so much of it, on so tight a roll (at its full size). */
const END = { long: 134, r: 42 };
/** This much stays in the slot, until it is torn off. */
const HELD = 38;
const FULL_W = 328;

interface Strip {
  n: number;
  out: Spring;
  /** For how long it has been printed. */
  time: number;
  curl: Spring;
  pull: Spring;
  y: number;
  speed: number;
  turn: Spring;
  torn: boolean;
}

export interface Printer {
  /** Tears off what hangs there and prints another. */
  print: (n: number, at?: "once") => void;
  /** Pulls at the paper, by so much; a hard pull tears it off. */
  pull: (by: number) => boolean;
  letGo: () => void;
  draw: () => void;
  stop: () => void;
}

export async function printer(
  canvas: HTMLCanvasElement,
  files: readonly string[],
  place: () => Place,
): Promise<Printer | undefined> {
  const opened = await open(canvas, files);
  if (!opened) return;
  const { paper, pictures } = opened;
  const strips: Strip[] = [];
  let pulled = 0;
  const long = (s: Strip, at: Place) => {
    const p = pictures[s.n] as Picture;
    return (p.h / p.w) * at.w;
  };

  const sheet = (s: Strip, at: Place): Sheet => {
    const size = at.w / FULL_W;
    const h = long(s, at);
    const out = s.out.at + s.pull.at;
    const roll = END.long * size * Math.max(s.curl.at, 0) * ramp(0, 300 * size, out);
    return {
      picture: pictures[s.n] as Picture,
      w: at.w,
      h,
      x: at.x,
      y: at.top + out - h + s.y,
      turn: s.turn.at,
      along: [0, 1],
      from: h - roll,
      r: END.r * size,
      off: 7 + Math.min(s.y / 30, 9),
      cut: [at.top + s.y - (s.torn ? 5 : 0), at.bottom],
      torn: s.torn,
    };
  };
  const draw = () => {
    const at = place();
    paper.draw(
      strips.map((s) => sheet(s, at)),
      byDay(),
    );
  };

  const time = clock((dt) => {
    const at = place();
    const size = at.w / FULL_W;
    let still = true;
    for (const s of strips) {
      const full = long(s, at) - (s.torn ? 0 : HELD * size);
      s.time += dt;
      const rows = Math.max(Math.floor(s.time / ROW.takes), 0);
      const to = s.torn ? s.out.at : Math.min(rows * ROW.high * size, full);
      for (let i = 0; i < STEPS; i++) {
        const d = dt / STEPS;
        if (!s.torn) follow(s.out, to, 2400, 82, d);
        follow(s.pull, s.torn ? s.pull.at : pulled, 900, 46, d);
        const lag = Math.min(s.out.speed / 2600, 0.22) + s.pull.at / 260;
        follow(s.curl, s.torn ? 0.25 : 1 - lag, s.torn ? 60 : 150, s.torn ? 11 : 8, d);
        follow(s.turn, 0, 130, 12, d);
        if (s.torn) {
          s.speed += FALLS * d;
          s.y += s.speed * d;
        }
      }
      if (s.torn || !rests(s.out, full) || !rests(s.curl, 1, 0.002) || !rests(s.pull, pulled))
        still = false;
    }
    while (strips[0]?.torn && strips[0].y > at.bottom - at.top + 40) strips.shift();
    draw();
    return !still;
  });

  const tear = (s: Strip) => {
    if (s.torn) return;
    // Hardly out yet: it goes back in.
    if (s.out.at < 60) strips.splice(strips.indexOf(s), 1);
    s.torn = true;
    s.speed = 140;
    s.turn.speed = s.n % 2 ? 0.5 : -0.5;
    s.out.at += s.pull.at;
    s.pull.at = 0;
  };
  return {
    print(n, how) {
      for (const s of [...strips]) tear(s);
      const strip: Strip = {
        n,
        out: { at: 0, speed: 0 },
        time: strips.length ? -0.22 : 0,
        curl: { at: 1, speed: 0 },
        pull: { at: 0, speed: 0 },
        y: 0,
        speed: 0,
        turn: { at: 0, speed: 0 },
        torn: false,
      };
      pulled = 0;
      if (how === "once") {
        strips.length = 0;
        strip.time = 60;
        strip.out.at = long(strip, place()) - HELD * (place().w / FULL_W);
      }
      strips.push(strip);
      if (how === "once") draw();
      else time.wake();
    },
    pull(by) {
      // Paper gives a little, then no more.
      pulled = 32 * (1 - Math.exp(-Math.max(by, 0) / 50));
      time.wake();
      return by > 72;
    },
    letGo() {
      pulled = 0;
      time.wake();
    },
    draw,
    stop() {
      time.stop();
      paper.free();
    },
  };
}

/* ---------- A calendar with pages to tear off ---------- */
interface Leaf {
  n: number;
  /** Where its lower right corner is held, counted from where it would lie. */
  x: Spring;
  y: Spring;
  waits: number;
  torn: boolean;
  going: number;
  fall: number;
  speed: number;
  turn: Spring;
}
/** How far the corner stands up by itself, and with a pointer over it, in parts of the page. */
const CORNER = { rests: [-0.13, -0.11], near: [-0.24, -0.2], off: [-0.74, -0.6] } as const;

export interface Pad {
  /** Tears off the page on top, with that one below it. */
  show: (n: number, at?: "once") => void;
  near: (yes: boolean) => void;
  /** Takes the corner so far from where it was; true once the page is as good as off. */
  lift: (x: number, y: number) => boolean;
  letGo: () => void;
  draw: () => void;
  stop: () => void;
}

export async function pad(
  canvas: HTMLCanvasElement,
  files: readonly string[],
  place: () => Place & { h: number },
): Promise<Pad | undefined> {
  const opened = await open(canvas, files);
  if (!opened) return;
  const { paper, pictures } = opened;
  let top: Leaf | undefined;
  const leaving: Leaf[] = [];
  let over = false;
  let held: { x: number; y: number } | undefined;

  const leaf = (n: number): Leaf => ({
    n,
    x: { at: 0, speed: 0 },
    y: { at: 0, speed: 0 },
    waits: 0,
    torn: false,
    going: 0,
    fall: 0,
    speed: 0,
    turn: { at: 0, speed: 0 },
  });
  const sheet = (l: Leaf, at: ReturnType<typeof place>): Sheet => {
    // The corner is where it is held: the paper is folded half way to there, around a roll.
    const [x, y] = [-l.x.at * at.w, -l.y.at * at.h];
    const far = Math.hypot(x, y);
    const along = far > 0.5 ? ([x / far, y / far] as const) : ([0.6, 0.8] as const);
    const r = Math.min(far * 0.24, 0.125 * at.w);
    return {
      picture: pictures[l.n] as Picture,
      w: at.w,
      h: at.h,
      x: at.x,
      y: at.top + l.fall,
      turn: l.turn.at,
      along,
      from: at.w * along[0] + at.h * along[1] - (far + Math.PI * r) / 2,
      r,
      off: l.torn ? 6 + Math.min(l.fall / 24, 12) : 0,
      cut: [at.top + l.fall - 5, at.bottom],
      torn: l.torn,
    };
  };
  const draw = () => {
    if (!top) return;
    const at = place();
    const below = leaf((top.n + 1) % pictures.length);
    paper.draw(
      [below, top, ...leaving].map((l) => sheet(l, at)),
      byDay(),
    );
  };

  const time = clock((dt) => {
    if (!top) return false;
    const at = place();
    top.waits -= dt;
    const rest = over ? CORNER.near : CORNER.rests;
    const to = held ? [held.x, held.y] : top.waits > 0 ? [0, 0] : rest;
    for (let i = 0; i < STEPS; i++) {
      const d = dt / STEPS;
      const [pull, slows] = held ? [900, 50] : [130, 15];
      follow(top.x, to[0] as number, pull, slows, d);
      follow(top.y, to[1] as number, pull, slows, d);
      for (const l of leaving) {
        if (!l.torn) {
          follow(l.x, CORNER.off[0], 190, 17, d);
          follow(l.y, CORNER.off[1], 190, 17, d);
          l.going += d;
          if (l.going > 0.2 && Math.hypot(l.x.at, l.y.at) > 0.6) {
            l.torn = true;
            l.speed = -240;
            l.turn.speed = 1.1;
          }
        } else {
          follow(l.x, -0.06, 46, 12, d);
          follow(l.y, -0.07, 46, 12, d);
          follow(l.turn, 0, 160, 14, d);
          l.speed += FALLS * d;
          l.fall += l.speed * d;
        }
      }
    }
    while (leaving[0] && leaving[0].fall > at.bottom - at.top + 40) leaving.shift();
    draw();
    const still =
      top.waits <= 0 &&
      rests(top.x, to[0] as number, 0.0004) &&
      rests(top.y, to[1] as number, 0.0004);
    const moves = !still || leaving.length > 0;
    // Only then does it lie over the names (papers.css).
    canvas.toggleAttribute("data-moves", moves);
    return moves;
  });

  return {
    show(n, how) {
      if (how === "once" || !top) {
        top = leaf(n);
        [top.x.at, top.y.at] = CORNER.rests;
        leaving.length = 0;
        return draw();
      }
      leaving.push(top);
      held = undefined;
      top = leaf(n);
      top.waits = 0.62;
      time.wake();
    },
    near(yes) {
      over = yes;
      time.wake();
    },
    lift(x, y) {
      const at = place();
      const to = { x: CORNER.near[0] + x / at.w, y: CORNER.near[1] + y / at.h };
      // The upper edge stays bound: the fold can't get past it.
      const far = Math.hypot(to.x, to.y);
      const most = Math.min(0.92 / Math.max(far, 0.01), 1);
      held = { x: Math.min(to.x * most, -0.02), y: Math.min(to.y * most, -0.02) };
      time.wake();
      return far > 0.62;
    },
    letGo() {
      held = undefined;
      time.wake();
    },
    draw,
    stop() {
      time.stop();
      paper.free();
    },
  };
}
