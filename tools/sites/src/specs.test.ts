import { describe, expect, it } from "bun:test";
import { specsDigest } from "@cc/core/sites";
import {
  accentFamilies,
  accentHue,
  parseColor,
  type StyleSamples,
  summarizeSamples,
} from "./specs.ts";

const samples = (over: Partial<StyleSamples> = {}): StyleSamples => ({
  text: [
    [14, 900, "Inter"],
    [12, 300, "Inter"],
    [20, 60, "Inter"],
    [13, 5, "Menlo"],
  ],
  spacing: [4, 8, 8, 8, 12, 16, 16, 4, 8, 24, 8, 4],
  radius: [
    [6, 32],
    [6, 40],
    [6, 200],
    [999, 24],
    [4, 20],
  ],
  colors: [
    ["rgb(31, 35, 40)", 900, "text"],
    ["rgb(101, 109, 118)", 300, "text"],
    ["rgb(9, 105, 218)", 120, "text"],
    ["rgb(9, 105, 218)", 80, "fill"],
    ["rgb(31, 136, 61)", 2, "text"],
    ["rgb(246, 248, 250)", 900, "fill"],
    ["rgb(208, 215, 222)", 40, "border"],
  ],
  controls: [32, 32, 28, 32, 36],
  page: "rgb(255, 255, 255)",
  ...over,
});

describe("specs", () => {
  it("parses css colours and ignores mostly transparent ones", () => {
    expect(parseColor("rgb(9, 105, 218)")).toEqual({ r: 9, g: 105, b: 218 });
    expect(parseColor("rgba(9, 105, 218, 0.2)")).toBeNull();
    expect(parseColor("rgb(9 105 218 / 80%)")).toEqual({ r: 9, g: 105, b: 218 });
    expect(parseColor("#0969da")).toEqual({ r: 9, g: 105, b: 218 });
  });

  it("treats greys, near-black and near-white as neutral", () => {
    expect(accentHue({ r: 128, g: 128, b: 128 })).toBeNull();
    expect(accentHue({ r: 250, g: 252, b: 255 })).toBeNull();
    expect(accentHue({ r: 9, g: 105, b: 218 })).toBeGreaterThan(200);
  });

  it("counts one family per hue and drops a stray colour", () => {
    const families = accentFamilies([
      [{ r: 9, g: 105, b: 218 }, 100],
      [{ r: 20, g: 90, b: 200 }, 50],
      [{ r: 31, g: 136, b: 61 }, 1],
    ]);
    expect(families).toHaveLength(1);
    expect(families[0]?.hex).toBe("#0969da");
  });

  it("summarises type, spacing, radius, accents, palette and controls", () => {
    const specs = summarizeSamples(samples());
    expect(specs.typeSizes?.[0]).toBe(14);
    expect(specs.typeSizes).toContain(12);
    expect(specs.typeSizes).not.toContain(13);
    expect(specs.fonts).toEqual(["Inter"]);
    expect(specs.spacing).toEqual([4, 8, 12, 16, 24]);
    expect(specs.grid).toBe(4);
    expect(specs.radius?.[0]).toBe(6);
    expect(specs.radius).not.toContain(999);
    expect(specs.accentCount).toBe(1);
    expect(specs.palette).toEqual({
      background: "#ffffff",
      surface: "#f6f8fa",
      text: "#1f2328",
      mutedText: "#656d76",
      border: "#d0d7de",
      accent: "#0969da",
    });
    expect(specs.controlHeight).toBe(32);
    for (const key of ["typeSizes", "spacing", "radius", "accentCount", "palette"]) {
      expect(specs.method[key as keyof typeof specs.method]).toBe("dom");
    }
  });

  it("writes a short digest", () => {
    const digest = specsDigest(summarizeSamples(samples()));
    expect(digest).toContain("Type 14/12");
    expect(digest).toContain("on a 4px grid");
    expect(digest).toContain("1 accent (#0969da)");
    expect(digest).toContain("32px controls");
    expect(specsDigest(null)).toBeNull();
  });
});

describe("modern colour syntax", () => {
  it("converts oklch, oklab and color(srgb)", () => {
    // Tailwind 4 indigo-600 is about #4f39f6; white and black stay neutral.
    const indigo = parseColor("oklch(0.511 0.262 276.966)");
    expect(indigo).not.toBeNull();
    expect(Math.abs((indigo?.r ?? 0) - 79)).toBeLessThan(8);
    expect(Math.abs((indigo?.b ?? 0) - 246)).toBeLessThan(8);
    expect(parseColor("oklch(1 0 0)")).toEqual({ r: 255, g: 255, b: 255 });
    expect(parseColor("oklab(0.967 0.0003 -0.001 / 0.7)")).not.toBeNull();
    expect(parseColor("oklch(0.5 0.2 30 / 0.1)")).toBeNull();
    expect(parseColor("color(srgb 1 0 0)")).toEqual({ r: 255, g: 0, b: 0 });
  });
});

describe("CIE lab", () => {
  it("converts lab() and lch() as Chrome serialises them", () => {
    expect(parseColor("lab(100 0 0)")).toEqual({ r: 255, g: 255, b: 255 });
    const near = parseColor("lab(7.78201 -0.0000149012 0)");
    expect(near?.r).toBeLessThan(30);
    // Umami's green, about #3ea865
    const green = parseColor("lab(70.5521 -66.5147 45.8073)");
    expect((green?.g ?? 0) > (green?.r ?? 0) && (green?.g ?? 0) > (green?.b ?? 0)).toBe(true);
  });
});

describe("display-p3 colours", () => {
  it("converts Chrome's display-p3 computed colours to sRGB", () => {
    expect(parseColor("color(display-p3 1 1 1)")).toEqual({ r: 255, g: 255, b: 255 });
    // Neutral greys are the same in both spaces.
    expect(parseColor("color(display-p3 0.09 0.09 0.09)")).toEqual({ r: 23, g: 23, b: 23 });
    // P3 pure red is outside sRGB: clipped to sRGB red.
    expect(parseColor("color(display-p3 1 0 0)")).toEqual({ r: 255, g: 0, b: 0 });
    // Round trip: sRGB #3b82f6 → display-p3 (inverse matrix, CSS Color 4) → back through parseColor.
    const lin = (v: number) => (v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4);
    const enc = (v: number) => (v <= 0.0031308 ? 12.92 * v : 1.055 * v ** (1 / 2.4) - 0.055);
    const [R, G, B] = [59, 130, 246].map((v) => lin(v / 255)) as [number, number, number];
    const p3 = [
      0.8224621 * R + 0.177538 * G,
      0.0331941 * R + 0.9668058 * G,
      0.0170827 * R + 0.0723974 * G + 0.9105199 * B,
    ].map(enc);
    const blue = parseColor(`color(display-p3 ${p3.join(" ")})`);
    expect(blue).not.toBeNull();
    for (const [got, want] of [
      [blue?.r, 59],
      [blue?.g, 130],
      [blue?.b, 246],
    ] as const) {
      expect(Math.abs((got ?? 0) - want)).toBeLessThanOrEqual(1);
    }
    expect(parseColor("color(display-p3 0 0 0 / 0.1)")).toBeNull();
  });

  it("measures a display-p3 dark page as dark, not as the white fallback", () => {
    const specs = summarizeSamples(samples({ page: "color(display-p3 0.09 0.09 0.09)" }));
    expect(specs.palette?.background).toBe("#171717");
  });
});
