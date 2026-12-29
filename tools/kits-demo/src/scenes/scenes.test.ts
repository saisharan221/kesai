import { expect, test } from "bun:test";
import { readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { loadKits } from "@cc/kits-tool/manifest";
import { THEMES } from "./brand-themes.ts";
import { BRANDS } from "./brands.ts";
import { PART_NAMES } from "./names.ts";

/** WCAG contrast of two `oklch(L C H)` colours. */
function contrast(a: string, b: string): number {
  const luminance = (value: string) => {
    const [l = 0, c = 0, h = 0] = (value.match(/[\d.]+/g) ?? []).map(Number);
    const x = c * Math.cos((h * Math.PI) / 180);
    const y = c * Math.sin((h * Math.PI) / 180);
    const long = (l + 0.3963377774 * x + 0.2158037573 * y) ** 3;
    const mid = (l - 0.1055613458 * x - 0.0638541728 * y) ** 3;
    const short = (l - 0.0894841775 * x - 1.291485548 * y) ** 3;
    const clamp = (n: number) => Math.min(1, Math.max(0, n));
    const r = clamp(4.0767416621 * long - 3.3077115913 * mid + 0.2309699292 * short);
    const g = clamp(-1.2684380046 * long + 2.6097574011 * mid - 0.3413193965 * short);
    const blue = clamp(-0.0041960863 * long - 0.7034186147 * mid + 1.707614701 * short);
    return 0.2126 * r + 0.7152 * g + 0.0722 * blue;
  };
  const [hi, lo] = [luminance(a), luminance(b)].sort((p, q) => q - p) as [number, number];
  return (hi + 0.05) / (lo + 0.05);
}

test("the contrast sum is right at both ends", () => {
  expect(contrast("oklch(1 0 0)", "oklch(0 0 0)")).toBeCloseTo(21, 1);
  expect(contrast("oklch(0.5 0.1 200)", "oklch(0.5 0.1 200)")).toBe(1);
});

test("every named part is a kit in the repo", () => {
  const kits = new Set(loadKits().map((k) => `${k.manifest.site}/${k.manifest.part}`));
  expect(Object.keys(PART_NAMES).filter((id) => !kits.has(id))).toEqual([]);
});

test("the screens use no part that isn't named", () => {
  const files = new Set(
    loadKits()
      .filter((k) => `${k.manifest.site}/${k.manifest.part}` in PART_NAMES)
      .flatMap((k) => k.manifest.files.map((f) => path.basename(f.path).replace(/\.tsx?$/, ""))),
  );
  const used = readdirSync(import.meta.dir)
    .filter((f) => f.endsWith(".tsx"))
    .flatMap((f) => [
      ...readFileSync(path.join(import.meta.dir, f), "utf8").matchAll(/"@\/components\/([\w-]+)"/g),
    ])
    .map((m) => m[1] as string);
  expect(used.length).toBeGreaterThan(10);
  expect(used.filter((name) => !files.has(name))).toEqual([]);
});

test("each made-up business keeps its text readable, on the page and in both themes", () => {
  for (const brand of BRANDS) {
    expect(contrast(brand.panel, brand.onPanel), brand.name).toBeGreaterThanOrEqual(4.5);
    for (const theme of ["light", "dark"] as const) {
      const t = THEMES[brand.id][theme];
      const pairs = [
        [t.foreground, t.background],
        [t["muted-foreground"], t.background],
        [t["muted-foreground"], t.muted],
        [t["secondary-foreground"], t.secondary],
        [t["primary-foreground"], t.primary],
      ] as const;
      for (const [text, behind] of pairs) {
        const ratio = contrast(text, behind);
        expect(ratio, `${brand.name} ${theme}: ${text} on ${behind}`).toBeGreaterThanOrEqual(4.5);
      }
    }
  }
});
