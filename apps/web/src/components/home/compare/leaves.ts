// Pads of paper, bound along their upper edge. A page is taken by its lower right corner, comes off,
// and falls. Pages are fetched when they are wanted, and those that aren't any more are let go of.
import {
  byDay,
  clock,
  FALLS,
  follow,
  load,
  type Place,
  rests,
  type Spring,
  STEPS,
  still,
} from "../paper/motion.ts";
import { type Picture, press, type Sheet } from "../paper/sheets.ts";

interface Leaf {
  page: string;
  /** Where its lower right corner is held, counted from where it would lie, in parts of the page. */
  x: Spring;
  y: Spring;
  /** For how long it stays as it is. */
  waits: number;
  torn: boolean;
  going: number;
  fall: number;
  speed: number;
  turn: Spring;
}
interface Pad {
  top?: Leaf;
  /** What is under the page on top. */
  below: string;
  leaving: Leaf[];
  /** The page that was asked for last. Others may still be on their way. */
  wanted?: string;
  near: boolean;
  held?: { x: number; y: number };
}
/** How far the corner stands up by itself, and with a pointer over it, in parts of the page. */
const CORNER = { rests: [-0.13, -0.11], near: [-0.24, -0.2], off: [-0.74, -0.6] } as const;
/** So many pages come off a pad at once, however fast it is asked, and so many are kept. */
const MOST = { leaving: 3, kept: 14 };

export interface Pads {
  /** Tears off the page on top of a pad, with this one below it, and then the next. */
  show: (
    pad: number,
    page: string,
    next: string,
    how?: { once?: boolean; after?: number },
  ) => Promise<void>;
  near: (pad: number, yes: boolean) => void;
  /** Takes the corner so far from where it was; true once the page is as good as off. */
  lift: (pad: number, x: number, y: number) => boolean;
  letGo: (pad: number) => void;
  draw: () => void;
  stop: () => void;
}

/** `place` says where each pad is on the canvas, or nothing for one that isn't shown. */
export function pads(
  canvas: HTMLCanvasElement,
  place: () => readonly ((Place & { h: number }) | undefined)[],
): Pads | undefined {
  const paper = press(canvas);
  const blank = paper?.picture(new ImageData(new Uint8ClampedArray(16).fill(255), 2, 2));
  if (!paper || !blank) return;
  const all: Pad[] = place().map(() => ({ below: "", leaving: [], near: false }));
  const pictures = new Map<string, Picture>();
  let gone = false;

  const fetch = async (page: string) => {
    if (pictures.has(page)) return;
    const picture = await load(paper, page).catch(() => undefined);
    if (gone || !picture) return;
    const before = pictures.get(page);
    if (before) paper.drop(before);
    pictures.set(page, picture);
    const used = new Set(
      all.flatMap((p) => [p.wanted, p.top?.page, p.below, ...p.leaving.map((l) => l.page)]),
    );
    for (const [old, picture] of pictures) {
      if (pictures.size <= MOST.kept) break;
      if (used.has(old) || old === page) continue;
      paper.drop(picture);
      pictures.delete(old);
    }
  };

  const leaf = (page: string): Leaf => ({
    page,
    x: still(),
    y: still(),
    waits: 0,
    torn: false,
    going: 0,
    fall: 0,
    speed: 0,
    turn: still(),
  });
  const sheet = (l: Leaf, at: Place & { h: number }): Sheet => {
    // The corner is where it is held: the paper is folded half way to there, around a roll.
    const [x, y] = [-l.x.at * at.w, -l.y.at * at.h];
    const far = Math.hypot(x, y);
    const along = far > 0.5 ? ([x / far, y / far] as const) : ([0.6, 0.8] as const);
    const r = Math.min(far * 0.24, 0.125 * at.w);
    return {
      picture: pictures.get(l.page) ?? blank,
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
    if (gone) return;
    const places = place();
    const on = (n: number, leaves: readonly Leaf[]) => {
      const at = places[n];
      return at ? leaves.map((l) => sheet(l, at)) : [];
    };
    paper.draw(
      [
        // Where a page can't be had, the image under the canvas is seen.
        ...all.flatMap((p, n) =>
          p.top && pictures.has(p.top.page) ? on(n, [leaf(p.below), p.top]) : [],
        ),
        // The one that came off first is above the others.
        ...all.flatMap((p, n) => on(n, [...p.leaving].reverse())),
      ],
      byDay(),
    );
  };

  const go = (l: Leaf, d: number) => {
    l.waits -= d;
    if (l.waits > 0) return;
    if (!l.torn) {
      follow(l.x, CORNER.off[0], 190, 17, d);
      follow(l.y, CORNER.off[1], 190, 17, d);
      l.going += d;
      if (l.going <= 0.2 || Math.hypot(l.x.at, l.y.at) <= 0.6) return;
      l.torn = true;
      l.speed = -240;
      l.turn.speed = 1.1;
    } else {
      follow(l.x, -0.06, 46, 12, d);
      follow(l.y, -0.07, 46, 12, d);
      follow(l.turn, 0, 160, 14, d);
      l.speed += FALLS * d;
      l.fall += l.speed * d;
    }
  };
  const time = clock((dt) => {
    const places = place();
    let moves = false;
    for (const [n, p] of all.entries()) {
      const { top, held } = p;
      if (!top) continue;
      top.waits -= dt;
      const rest = p.near ? CORNER.near : CORNER.rests;
      const [x, y] = held ? [held.x, held.y] : top.waits > 0 ? [0, 0] : rest;
      const [pull, slows] = held ? [900, 50] : [130, 15];
      for (let i = 0; i < STEPS; i++) {
        const d = dt / STEPS;
        follow(top.x, x, pull, slows, d);
        follow(top.y, y, pull, slows, d);
        for (const l of p.leaving) go(l, d);
      }
      const at = places[n];
      while (p.leaving[0] && (!at || p.leaving[0].fall > at.bottom - at.top + 40))
        p.leaving.shift();
      if (top.waits > 0 || p.leaving.length || !rests(top.x, x, 0.0004) || !rests(top.y, y, 0.0004))
        moves = true;
    }
    draw();
    return moves;
  });

  return {
    async show(n, page, next, { once, after = 0 } = {}) {
      const p = all[n];
      if (!p) return;
      p.wanted = page;
      await fetch(page);
      if (gone || p.wanted !== page) return;
      p.below = next;
      fetch(next).then(draw);
      const old = p.top;
      p.top = leaf(page);
      p.held = undefined;
      if (once || !old) {
        [p.top.x.at, p.top.y.at] = CORNER.rests;
        p.leaving.length = 0;
        return draw();
      }
      if (p.leaving.length < MOST.leaving) {
        old.waits = after;
        p.leaving.push(old);
      }
      p.top.waits = after + 0.62;
      time.wake();
    },
    near(n, yes) {
      const p = all[n];
      if (!p) return;
      p.near = yes;
      time.wake();
    },
    lift(n, x, y) {
      const [p, at] = [all[n], place()[n]];
      if (!p || !at) return false;
      const to = { x: CORNER.near[0] + x / at.w, y: CORNER.near[1] + y / at.h };
      // The upper edge stays bound: the fold can't get past it.
      const far = Math.hypot(to.x, to.y);
      const most = Math.min(0.92 / Math.max(far, 0.01), 1);
      p.held = { x: Math.min(to.x * most, -0.02), y: Math.min(to.y * most, -0.02) };
      time.wake();
      return far > 0.62;
    },
    letGo(n) {
      const p = all[n];
      if (!p) return;
      p.held = undefined;
      time.wake();
    },
    draw,
    stop() {
      gone = true;
      time.stop();
      paper.free();
    },
  };
}
