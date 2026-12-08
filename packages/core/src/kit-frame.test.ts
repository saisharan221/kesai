import { describe, expect, test } from "bun:test";
import { kitFrame } from "./kit-frame.ts";

const desktop = { vw: 1440, vh: 900 };

describe("kitFrame", () => {
  test("pads the part, more around a dialog", () => {
    const rect = { x: 100, y: 200, w: 300, h: 150 };
    expect(kitFrame(rect, desktop, "desktop")).toMatchObject({
      x: 88,
      y: 188,
      w: 324,
      h: 174,
      width: 324,
      clipped: false,
    });
    expect(kitFrame({ ...rect, modal: true }, desktop, "desktop").x).toBe(68);
  });

  test("shrinks a slightly tall part whole, clips a much taller one", () => {
    const near = kitFrame({ x: 0, y: 0, w: 400, h: 760 }, desktop, "desktop");
    expect(near).toMatchObject({ h: 760, clipped: false });
    expect(near.width).toBeLessThan(412);
    const tall = kitFrame({ x: 0, y: 0, w: 400, h: 900 }, desktop, "desktop");
    expect(tall).toMatchObject({ h: 720, width: 412, clipped: true });
  });

  test("scales a wide part into the phone column", () => {
    const l = kitFrame({ x: 12, y: 600, w: 400, h: 100 }, { vw: 424, vh: 900 }, "phone");
    expect(l).toMatchObject({ x: 0, w: 424, width: 350 });
  });
});
