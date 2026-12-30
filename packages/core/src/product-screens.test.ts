import { describe, expect, test } from "bun:test";
import {
  findProductScreens,
  getProductScreen,
  isProductScreenPattern,
  PRODUCT_SCREEN_PATTERNS,
  PRODUCT_SCREENS,
  productScreenPatternCounts,
  productScreenPatternFor,
  rankProductScreens,
} from "./product-screens.ts";
import { isComponentType } from "./taxonomy.ts";

describe("product-screens", () => {
  test("pattern helpers map ScreenPatterns cleanly", () => {
    expect(isProductScreenPattern("dashboard")).toBe(true);
    expect(isProductScreenPattern("chat")).toBe(true);
    expect(isProductScreenPattern("landing")).toBe(false);
    expect(productScreenPatternFor("form")).toBe("onboarding");
    expect(productScreenPatternFor("analytics")).toBe("dashboard");
    expect(productScreenPatternFor("chat")).toBe("chat");
    expect(productScreenPatternFor("landing")).toBeNull();
    expect(productScreenPatternCounts()).toHaveLength(PRODUCT_SCREEN_PATTERNS.length);
  });

  test("curated records have unique slugs, pinned GitHub URLs, valid metadata, and honest ranking", () => {
    const seen = new Set<string>();
    for (const s of PRODUCT_SCREENS) {
      expect(seen.has(s.slug)).toBe(false);
      seen.add(s.slug);
      expect(getProductScreen(s.slug)?.slug).toBe(s.slug);
      expect(PRODUCT_SCREEN_PATTERNS).toContain(s.pattern);
      expect(["light", "dark"]).toContain(s.theme);
      expect(["platform", "website"]).toContain(s.mode);
      expect(["dense", "balanced", "airy"]).toContain(s.density);
      expect(s.uxMechanics.length).toBeGreaterThanOrEqual(2);
      expect(s.files.length).toBeGreaterThan(0);
      for (const comp of s.components) {
        expect(isComponentType(comp)).toBe(true);
      }
      expect(s.image).toBe(`/screens/${s.slug}.webp`);
      expect(s.card).toBe(`/screens/${s.slug}.card.webp`);
      for (const f of s.files) {
        expect(
          f.url.startsWith(`https://github.com/${s.product.repo}/blob/${s.product.sha}/`),
        ).toBe(true);
      }
    }

    const sample = PRODUCT_SCREENS[0];
    if (sample) {
      const ranked = rankProductScreens({ pattern: sample.pattern, theme: sample.theme });
      expect(ranked.length).toBeGreaterThan(0);
      expect(ranked[0]?.exact).toBe(true);
      expect(findProductScreens({ pattern: sample.pattern, limit: 3 }).length).toBeGreaterThan(0);
    }
  });
});
