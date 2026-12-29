import { describe, expect, test } from "bun:test";
import { THUMB_CAPTURE_WIDTH, VIEW_WIDTH } from "@cc/core";
import { closeUp, PHONE_STAGE } from "./stage.ts";

type Box = { left: number; top: number; width: number; height: number };

/** Works out the CSS for a stage `across` × `tall` px, in px. */
function drawn(box: Box, across: number, options?: Parameters<typeof closeUp>[1]) {
  const css = closeUp(box, options);
  const value = (name: `--close-${string}`, tall = 0): number => {
    const js = (css[name] ?? "")
      .replaceAll("var(--close-px)", `(${css["--close-px"]})`)
      .replace(/([\d.]+)rem/g, (_, n) => String(Number(n) * 16))
      .replace(/50%/g, String(name === "--close-left" ? across / 2 : tall / 2))
      .replace(/100cqw/g, String(across))
      .replace(/(\d)px/g, "$1")
      .replace(/calc\(/g, "(")
      .replace(/clamp\(/g, "clamp(")
      .replace(/\b(min|max)\(/g, "Math.$1(");
    const clamp = (lo: number, n: number, hi: number) => Math.max(lo, Math.min(n, hi));
    return new Function("clamp", `return ${js}`)(clamp);
  };
  const scale = value("--close-width") / THUMB_CAPTURE_WIDTH;
  const height = value("--close-height");
  const left = value("--close-left") + box.left * scale;
  const top = value("--close-top", height) + box.top * scale;
  return {
    scale,
    height,
    left,
    top,
    right: left + box.width * scale,
    bottom: top + box.height * scale,
  };
}

const centred = (width: number, height: number, top = 37): Box => ({
  left: (THUMB_CAPTURE_WIDTH - width) / 2,
  top,
  width,
  height,
});

describe("closeUp", () => {
  test("draws a small component as large as a phone's page has it, in the middle", () => {
    const button = drawn(centred(130, 40), 350);
    expect(button.scale).toBeCloseTo(350 / VIEW_WIDTH.phone);
    expect(button.left + button.right).toBeCloseTo(350);
    expect(button.height).toBe(120);
    // Clear of "Try it", which is 28px tall and 12px off the bottom.
    expect(button.bottom).toBeLessThan(button.height - 40);
  });

  test("finds a component that isn't in the middle of its capture", () => {
    const corner = drawn({ left: 24, top: 200, width: 200, height: 60 }, 350);
    expect(corner.left + corner.right).toBeCloseTo(350);
    expect(corner.top).toBeGreaterThanOrEqual(24);
  });

  test("shrinks one that is wider than the stage until all of it shows", () => {
    const table = drawn(centred(1024, 640, 0), 350);
    expect(table.left).toBeCloseTo(12);
    expect(table.right).toBeCloseTo(338);
    expect(table.top).toBeCloseTo(24);
    expect(table.bottom).toBeLessThanOrEqual(table.height - 48 + 0.01);
  });

  test("lets one that would be a line of specks run off, from its start or its middle", () => {
    const slider = drawn(centred(1024, 32), 350, { from: "start" });
    expect(slider.scale).toBeCloseTo(350 / VIEW_WIDTH.phone);
    expect(slider.left).toBeCloseTo(12);
    expect(slider.right).toBeGreaterThan(350);
    const dropzone = drawn(centred(1024, 128), 350, { from: "middle" });
    expect(dropzone.left + dropzone.right).toBeCloseTo(350);
    expect(dropzone.left).toBeLessThan(0);
  });

  test("shows the top of one that is taller than a stage gets", () => {
    const tall = drawn(centred(300, 900), 350);
    expect(tall.height).toBe(480);
    expect(tall.top).toBeCloseTo(24);
  });

  test("never draws anything past its real size", () => {
    expect(drawn(centred(130, 40), PHONE_STAGE).scale).toBe(1);
  });

  test("keeps the component page's margins, and its middle", () => {
    const calendar = drawn(centred(210, 300), 350, { inset: 16, lift: 0 });
    expect(calendar.scale).toBeCloseTo((350 - 32) / VIEW_WIDTH.phone);
    expect(calendar.top + calendar.bottom).toBeCloseTo(calendar.height);
  });
});
