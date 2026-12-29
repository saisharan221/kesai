/**
 * How far to scroll so that what lies from `from` to `to` shows between `start` and `end`, moving as
 * little as it takes: the browser's own "nearest".
 */
export function nearest(from: number, to: number, start: number, end: number): number {
  const before = from - start;
  const after = to - end;
  const inView = before >= 0 && after <= 0;
  const fillsIt = before <= 0 && after >= 0;
  if (inView || fillsIt) return 0;
  return Math.abs(before) < Math.abs(after) ? before : after;
}
