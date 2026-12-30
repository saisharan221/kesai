// Where everything is on Skerry's chart, and how its boats are drawn. Plain numbers in the chart's
// own units (CHART), so the server draws the same picture as the browser.
import { type RouteId, SEATS_ACROSS, VESSELS, type VesselId } from "./data.ts";

/** The size public/media/home/sea-*.webp was drawn at. */
export const CHART = { w: 1200, h: 720 };

type Point = readonly [x: number, y: number];

export const HARBOUR: Point = [374, 334];

export const PORTS: Record<RouteId, { name: string; at: Point }> = {
  holm: { name: "Holm", at: [576, 263] },
  tarn: { name: "Tarn", at: [664, 358] },
  innis: { name: "Innis", at: [796, 104] },
  sandry: { name: "Sandry", at: [912, 452] },
};

/** Each crossing is one curve from the harbour; these are the two points that bend it. */
const BENDS: Record<RouteId, readonly [Point, Point]> = {
  holm: [
    [448, 346],
    [528, 330],
  ],
  tarn: [
    [470, 352],
    [566, 376],
  ],
  innis: [
    [530, 330],
    [700, 250],
  ],
  sandry: [
    [500, 412],
    [704, 470],
  ],
};

const curve = (r: RouteId) => [HARBOUR, ...BENDS[r], PORTS[r].at] as const;

export function routePath(r: RouteId): string {
  const [a, b, c, d] = curve(r);
  return `M${a.join(" ")}C${b.join(" ")} ${c.join(" ")} ${d.join(" ")}`;
}

/** A place on a crossing (0 in the harbour, 1 at the island) and which way it runs there. */
export function along(r: RouteId, t: number): { x: number; y: number; angle: number } {
  const [a, b, c, d] = curve(r);
  const u = 1 - t;
  const at = (i: 0 | 1) =>
    u * u * u * a[i] + 3 * u * u * t * b[i] + 3 * u * t * t * c[i] + t * t * t * d[i];
  const slope = (i: 0 | 1) =>
    3 * u * u * (b[i] - a[i]) + 6 * u * t * (c[i] - b[i]) + 3 * t * t * (d[i] - c[i]);
  return { x: at(0), y: at(1), angle: (Math.atan2(slope(1), slope(0)) * 180) / Math.PI };
}

// ---------- The deck ----------

/** One seat is a capsule this wide and long, and this far from the next one. */
export const SEAT = { w: 5, h: 13, pitch: 11.25 };
const STERN = 40;
const BOW = 104;
export const DECK_H = 140;
/** Rows of seats across the boat, evenly spaced; the aisle takes the place of one. */
export const ROW_PITCH = 18;
export const FIRST_ROW = 18.5;
const LANES = [0, 1, 3, 4, 5] as const;

export const deckWidth = (v: VesselId) => STERN + VESSELS[v].rows * SEAT.pitch + BOW;

/** The boat from above, stern on the left. `inset` draws the same line further in. */
export function hullPath(v: VesselId, inset = 0): string {
  const w = deckWidth(v);
  const [l, r, t, b, m] = [4 + inset, w - 3 - inset * 1.7, 5 + inset, DECK_H - 5 - inset, 70];
  const s = w - 158;
  return [
    `M${l + 16} ${t + 4}`,
    `C${w * 0.25} ${t} ${w * 0.5} ${t - 1} ${s} ${t}`,
    `C${w - 88} ${t + 1} ${w - 34} ${t + 27} ${r} ${m}`,
    `C${w - 34} ${b - 27} ${w - 88} ${b - 1} ${s} ${b}`,
    `C${w * 0.5} ${b + 1} ${w * 0.25} ${b} ${l + 16} ${b - 4}`,
    `Q${l} ${b - 6} ${l} ${b - 22}V${t + 22}Q${l} ${t + 6} ${l + 16} ${t + 4}Z`,
  ].join("");
}

/** The middle of a seat's top end. Seats are counted from the stern, five to a row. */
export function seatAt(seat: number): Point {
  const row = Math.floor(seat / SEATS_ACROSS);
  const lane = LANES[seat % SEATS_ACROSS] ?? 0;
  return [STERN + row * SEAT.pitch + SEAT.w / 2, FIRST_ROW + lane * ROW_PITCH + SEAT.w / 2];
}

/** Many seats as one line drawing: a short stroke each, to be drawn with round ends. */
export function seatsPath(list: readonly number[]): string {
  return list
    .map((s) => {
      const [x, y] = seatAt(s);
      return `M${+x.toFixed(2)} ${y}v${SEAT.h - SEAT.w}`;
    })
    .join("");
}

/**
 * Seats in the order people take them: in at the stern and forward from there, though nobody sits
 * down in a perfectly straight line. The same every time, so the server draws the same boat.
 */
export function seatOrder(v: VesselId): number[] {
  const rows = VESSELS[v].rows;
  let s = rows * 7919;
  return Array.from({ length: rows * SEATS_ACROSS }, (_, seat) => {
    s = (s * 1103515245 + 12345) & 0x7fffffff;
    return { seat, turn: Math.floor(seat / SEATS_ACROSS) / rows + (s / 0x7fffffff) * 0.62 };
  })
    .sort((a, b) => a.turn - b.turn)
    .map((x) => x.seat);
}
