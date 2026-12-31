// What paper has in common wherever it is on the page: how it follows a hand or its own weight, and
// how its pictures get onto a canvas. Lengths are in pixels of the page, times in seconds.
import { bitmap } from "../bitmap.ts";
import { type Picture, type Press, press } from "./sheets.ts";

export interface Spring {
  at: number;
  speed: number;
}
export const still = (at = 0): Spring => ({ at, speed: 0 });
export const follow = (s: Spring, to: number, pull: number, slows: number, dt: number) => {
  s.speed += (pull * (to - s.at) - slows * s.speed) * dt;
  s.at += s.speed * dt;
};
export const rests = (s: Spring, to: number, near = 0.05) =>
  Math.abs(s.at - to) < near && Math.abs(s.speed) < near * 20;
/** How fast it falls. */
export const FALLS = 3400;
/** So many steps are taken for a frame. */
export const STEPS = 6;

/** Runs `step` for every frame until it says that everything lies still, and again when woken. */
export function clock(step: (dt: number) => boolean) {
  let [frame, last] = [0, 0];
  const tick = (now: number) => {
    const dt = Math.min(Math.max(now - last, 0) / 1000, 1 / 30);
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

export const byDay = () => document.documentElement.dataset.theme === "light";

/** A picture, ready to be drawn. */
export async function load(paper: Press, src: string): Promise<Picture | undefined> {
  const image = await bitmap(src);
  const picture = paper.picture(image);
  image.close();
  return picture;
}
/** Loads pictures for a canvas. Nothing where it can't be drawn on. */
export async function open(canvas: HTMLCanvasElement, files: readonly string[]) {
  const paper = press(canvas);
  if (!paper) return;
  const pictures = await Promise.all(files.map((src) => load(paper, src)));
  if (canvas.isConnected && pictures.every((p) => p !== undefined)) return { paper, pictures };
  paper.free();
}

/** Where things are on the canvas. */
export interface Place {
  x: number;
  w: number;
  /** Where paper comes out, or is bound, and where it goes in. */
  top: number;
  bottom: number;
}
