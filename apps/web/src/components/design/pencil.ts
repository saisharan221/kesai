// The blue pencil: the hand-drawn loop that marks a tell in the /design game.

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
