// The blue pencil: the hand-drawn loops and strikes that mark tells on /design. Paths are plain
// functions of a box, so the same mark works over a screenshot (its pixels) or live layout (CSS px).
import type { CSSProperties } from "react";

export interface Box {
  x: number;
  y: number;
  w: number;
  h: number;
}

const n = (v: number) => Math.round(v * 10) / 10;

/** One loop round a box, started near the top and overshot at the end, as a hand does. */
export function loopPath({ x, y, w, h }: Box, padX = 12, padY = 7): string {
  const l = x - padX;
  const t = y - padY;
  const W = w + padX * 2;
  const H = h + padY * 2;
  const p = (px: number, py: number) => `${n(l + W * px)} ${n(t + H * py)}`;
  return [
    `M${p(0.16, 0.08)}`,
    `C${p(0.5, -0.1)} ${p(0.99, -0.04)} ${p(1, 0.48)}`,
    `C${p(1.01, 1.04)} ${p(0.4, 1.1)} ${p(0.1, 0.94)}`,
    `C${p(-0.05, 0.82)} ${p(-0.03, 0.2)} ${p(0.34, 0)}`,
  ].join(" ");
}

/** A strike through a line of text. */
export const strikePath = ({ x, y, w, h }: Box): string =>
  `M${n(x - 4)} ${n(y + h * 0.58)} C${n(x + w * 0.3)} ${n(y + h * 0.36)} ${n(x + w * 0.65)} ${n(y + h * 0.72)} ${n(x + w + 5)} ${n(y + h * 0.46)}`;

/** Position in the drawing order (design.css staggers on it). */
export const drawOrder = (i: number) => ({ "--i": i }) as CSSProperties;
