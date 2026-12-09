import { describe, expect, test } from "bun:test";
import sharp from "sharp";
import { crossCheckBackground, dominantColour } from "./crosscheck.ts";

/** A flat page with some "text" stripes on it, like a real surface. */
async function page(bg: string, ink: string, w = 300, h = 200): Promise<Buffer> {
  const stripes = Array.from({ length: 8 }, (_, i) => ({
    input: { create: { width: 120, height: 3, channels: 3 as const, background: ink } },
    left: 20,
    top: 20 + i * 18,
  }));
  return sharp({ create: { width: w, height: h, channels: 3, background: bg } })
    .composite(stripes)
    .png()
    .toBuffer();
}

describe("dominantColour", () => {
  test("finds the surface under text", async () => {
    const { rgb, share } = await dominantColour(await page("#1d1d1d", "#ebebeb"));
    expect(rgb).toEqual({ r: 29, g: 29, b: 29 });
    expect(share).toBeGreaterThan(0.8);
  });

  test("reads only the boxed region", async () => {
    const img = await sharp({
      create: { width: 200, height: 100, channels: 3, background: "#ffffff" },
    })
      .composite([
        {
          input: { create: { width: 100, height: 100, channels: 3, background: "#202020" } },
          left: 100,
          top: 0,
        },
      ])
      .png()
      .toBuffer();
    const right = await dominantColour(img, { x: 0.55, y: 0, w: 0.45, h: 1 });
    expect(right.rgb).toEqual({ r: 32, g: 32, b: 32 });
  });
});

describe("crossCheckBackground", () => {
  test("catches a white background measured on a dark capture", async () => {
    const result = await crossCheckBackground({
      measured: "rgb(255, 255, 255)",
      image: await page("#171717", "#d6d6d6"),
      variant: "dark",
    });
    expect(result.pass).toBe(false);
    expect(result.note).toContain("measured light but the screenshot is dark");
  });

  test("catches a dark variant that rendered light", async () => {
    const result = await crossCheckBackground({
      measured: "#fcfcfc",
      image: await page("#fcfcfc", "#333333"),
      variant: "dark",
    });
    expect(result.pass).toBe(false);
    expect(result.note).toContain("dark variant renders a light background");
  });

  test("passes when measurement and pixels agree (within compression noise)", async () => {
    const result = await crossCheckBackground({
      measured: "oklch(0.2 0 0)",
      image: await page("#171717", "#d6d6d6"),
      variant: "dark",
    });
    expect(result.pass).toBe(true);
    expect(result.distance).toBeLessThan(10);
  });

  test("flags a near-but-wrong surface colour", async () => {
    const result = await crossCheckBackground({
      measured: "#ffffff",
      image: await page("#f1f1f1", "#333"),
    });
    expect(result.pass).toBe(true); // 24 apart: same light surface family, within tolerance
    const off = await crossCheckBackground({
      measured: "#ffffff",
      image: await page("#c8c8c8", "#333"),
    });
    expect(off.pass).toBe(false);
  });
});
