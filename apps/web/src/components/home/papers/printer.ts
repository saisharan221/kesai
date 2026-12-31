// How the papers of a part come out of the slot, are torn off, fall, and are let go of.
import {
  byDay,
  clock,
  FALLS,
  follow,
  open,
  type Place,
  rests,
  type Spring,
  STEPS,
  still,
} from "../paper/motion.ts";
import type { Picture, Sheet } from "../paper/sheets.ts";

const ramp = (from: number, to: number, x: number) => {
  const t = Math.min(Math.max((x - from) / (to - from), 0), 1);
  return t * t * (3 - 2 * t);
};

/** One row of print, and how long it takes. */
const ROW = { high: 24, takes: 0.056 };
/** The end of the paper rolls up, short of the last line of print: so much of it, on so tight a roll
 *  (at its full size). */
const END = { long: 125, r: 42 };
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
    let done = true;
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
        done = false;
    }
    while (strips[0]?.torn && strips[0].y > at.bottom - at.top + 40) strips.shift();
    draw();
    return !done;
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
        out: still(),
        time: strips.length ? -0.22 : 0,
        curl: still(1),
        pull: still(),
        y: 0,
        speed: 0,
        turn: still(),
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
