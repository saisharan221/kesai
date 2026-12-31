import { expect, test } from "bun:test";
import {
  AFLOAT,
  CHANGE,
  count,
  HOURS,
  NOW,
  SAILINGS,
  seats,
  TOTAL,
  VESSELS,
  type VesselId,
} from "./data.ts";
import { along, deckWidth, HARBOUR, PORTS, seatAt, seatOrder } from "./geometry.ts";

const FLEET = Object.keys(VESSELS) as VesselId[];

test("nobody is booked on a seat that isn't there, or aboard without a booking", () => {
  for (const s of SAILINGS) {
    expect(s.booked).toBeLessThanOrEqual(seats(s.vessel));
    expect(s.aboard).toBeLessThanOrEqual(s.booked);
    if (s.state !== "boarding") expect(s.aboard).toBe(0);
  }
});

test("the list is in order, starts after the clock, and fits the hours' totals", () => {
  const times = SAILINGS.map((s) => s.time as string);
  expect([...times].sort()).toEqual(times);
  expect(times.every((t) => t > NOW.label)).toBe(true);
  for (const s of SAILINGS) expect(s.arrives > s.time).toBe(true);
  for (const h of HOURS) {
    const listed = SAILINGS.filter((s) => Number(s.time.slice(0, 2)) === h.hour);
    expect(listed.reduce((n, s) => n + s.booked, 0)).toBeLessThanOrEqual(h.today);
  }
});

test("a boat is back before it leaves again", () => {
  const minutes = (t: string) => Number(t.slice(0, 2)) * 60 + Number(t.slice(3));
  for (const v of FLEET) {
    const trips = SAILINGS.filter((s) => s.vessel === v);
    trips.slice(1).forEach((next, i) => {
      const before = trips[i];
      if (!before) return;
      const crossing = minutes(before.arrives) - minutes(before.time);
      expect(minutes(next.time)).toBeGreaterThanOrEqual(minutes(before.arrives) + crossing);
    });
  }
  expect(AFLOAT.map((a) => a.vessel).sort()).toEqual([...FLEET].sort());
});

test("the big number and its change follow from the hours", () => {
  expect(TOTAL).toEqual({ today: 4812, lastWeek: 4296 });
  expect(CHANGE).toBe(12);
  expect(count(TOTAL.today)).toBe("4,812");
  expect(count(19)).toBe("19");
});

test("every seat is dealt once, and lies inside the hull", () => {
  for (const v of FLEET) {
    const order = seatOrder(v);
    expect(new Set(order).size).toBe(seats(v));
    const [x] = seatAt(seats(v) - 1);
    expect(x).toBeLessThan(deckWidth(v) - 90);
  }
});

test("a crossing starts in the harbour and ends at its island", () => {
  for (const r of ["holm", "tarn", "innis", "sandry"] as const) {
    expect(along(r, 0)).toMatchObject({ x: HARBOUR[0], y: HARBOUR[1] });
    expect(along(r, 1)).toMatchObject({ x: PORTS[r].at[0], y: PORTS[r].at[1] });
  }
});
