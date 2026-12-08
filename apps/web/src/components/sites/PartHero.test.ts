import { describe, expect, test } from "bun:test";
import { liveLayout } from "./PartHero.tsx";

const part = { box: { x: 0.5, y: 0.5, w: 0.25, h: 0.25 }, boxPhone: null };
const screen = { width: 1440, height: 900, phoneHeight: null };

describe("liveLayout", () => {
  test("frames the rect the demo reports, not the captured box", () => {
    const l = liveLayout(part, screen, 1000, { x: 100, y: 200, w: 300, h: 150 });
    expect(l).toMatchObject({ x: 88, y: 188, width: 324, height: 174, scale: 1, clipped: false });
  });

  test("shows a part that is a little too tall whole, and fades a much taller one", () => {
    const near = liveLayout(part, screen, 1000, { x: 0, y: 0, w: 400, h: 760 });
    expect(near).toMatchObject({ height: 720, clipped: false });
    const tall = liveLayout(part, screen, 1000, { x: 0, y: 0, w: 400, h: 900 });
    expect(tall).toMatchObject({ height: 720, scale: 1, clipped: true });
  });

  test("falls back to the captured box", () => {
    expect(liveLayout(part, screen, 1000)).toMatchObject({ x: 720, y: 450, width: 360 });
  });

  test("on a phone, moves to the part and scales a wide one to fit", () => {
    const rect = { x: 12, y: 600, w: 400, h: 100 };
    const l = liveLayout(part, screen, 356, rect, 424);
    expect(l.viewport).toEqual({ w: 424, h: 900 });
    expect(l.y).toBe(588);
    expect(l.width).toBe(356);
  });
});
