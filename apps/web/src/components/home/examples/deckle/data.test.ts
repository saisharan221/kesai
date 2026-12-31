import { expect, test } from "bun:test";
import {
  BEST,
  CHANGE,
  contents,
  done,
  euros,
  measure,
  ORDERS,
  PIXELS,
  PLACED,
  PRINTED,
  SHEET,
  SOLD,
  stateOf,
  TRIED,
} from "./data.ts";

const boxes = PLACED.map((p) => ({ ...p, ...measure(p.size) }));

test("the pictures are as large as the page says", async () => {
  for (const [id, { w, h }] of Object.entries(PIXELS)) {
    const file = new URL(`../../../../../public/media/home/prints/${id}.webp`, import.meta.url);
    // A lossy WebP has its width and height at byte 26, in 14 bits each.
    const head = new DataView(await Bun.file(file).arrayBuffer());
    const size = [head.getUint16(26, true) & 0x3fff, head.getUint16(28, true) & 0x3fff];
    expect(size, id).toEqual([w, h]);
  }
});

test("every print lies on the sheet, with white paper around it", () => {
  for (const [i, a] of boxes.entries()) {
    expect(a.x).toBeGreaterThanOrEqual(SHEET.gap);
    expect(a.y).toBeGreaterThanOrEqual(SHEET.gap);
    expect(a.x + a.w).toBeLessThanOrEqual(SHEET.w - SHEET.gap);
    expect(a.y + a.h).toBeLessThanOrEqual(SHEET.h - SHEET.gap);
    for (const b of boxes.slice(i + 1)) {
      const apart = Math.max(b.x - a.x - a.w, a.x - b.x - b.w, b.y - a.y - a.h, a.y - b.y - b.h);
      expect(apart).toBeGreaterThanOrEqual(SHEET.gap);
    }
  }
});

test("every order is on the sheet, and the sheet has no other prints", () => {
  const ids = ORDERS.map((o) => o.id as string);
  expect([...new Set(PLACED.map((p) => p.order as string))].sort()).toEqual(ids);
  for (const id of ids) expect(contents(id).price).toBeGreaterThan(0);
  expect(contents("2053").title).toBe("Moonrise and Koi");
  expect(contents("2055").title).toBe("Dunes, 3 prints");
});

test("the states follow from how far the printer is", () => {
  const at = (cm: number) => ORDERS.map((o) => stateOf(o, cm, ["2051"]));
  expect(at(PRINTED)).toEqual([
    ...["packed", "ready", "ready", "ready", "printing", "stuck", "waiting", "waiting"],
  ] as never);
  expect(done(PRINTED)).toBe(5);
  expect(done(SHEET.w)).toBe(PLACED.length);
});

test("today's sales, their change and the week's best add up", () => {
  const sheet = ORDERS.reduce((sum, o) => sum + contents(o.id).price, 0);
  expect(sheet).toBeLessThan(SOLD.today);
  expect(CHANGE).toBe(18);
  expect(euros(SOLD.today)).toBe("€1,284");
  const sold = BEST.map((b) => b.sold as number);
  expect([...sold].sort((a, b) => b - a)).toEqual(sold);
});

test("what the agent tries out can be packed", () => {
  for (const id of TRIED) {
    const order = ORDERS.find((o) => o.id === id);
    expect(order && stateOf(order, PRINTED, [])).toBe("ready");
  }
});
