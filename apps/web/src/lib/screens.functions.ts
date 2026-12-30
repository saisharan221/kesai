// Client-safe server functions for the /screens routes. Product screen records are large, so
// they stay inside server handlers (stripped from client bundles); the gallery ships card fields only.
import {
  findProductScreens,
  getProductScreen,
  PRODUCT_SCREEN_PATTERN_LABELS,
  PRODUCT_SCREENS,
  type ProductScreenPattern,
  type ProductScreenRecord,
  productScreenPatternCounts,
} from "@cc/core/product-screens";
import type { ScreenDensity, ScreenMode } from "@cc/core/sites";
import { uxRulesForPattern } from "@cc/core/ux-rules";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";

/** What a gallery card shows. */
export interface ScreenCard {
  slug: string;
  pattern: ProductScreenPattern;
  patternLabel: string;
  name: string;
  productName: string;
  category: string;
  mode: ScreenMode;
  density: ScreenDensity;
  theme: "light" | "dark";
  uxCount: number;
  image: string;
}

function toCard(s: ProductScreenRecord): ScreenCard {
  return {
    slug: s.slug,
    pattern: s.pattern,
    patternLabel: PRODUCT_SCREEN_PATTERN_LABELS[s.pattern],
    name: s.name,
    productName: s.product.name,
    category: s.product.category,
    mode: s.mode,
    density: s.density,
    theme: s.theme,
    uxCount: s.uxMechanics.length,
    image: s.card,
  };
}

export const fetchScreens = createServerFn({ method: "GET" }).handler(() => ({
  screens: PRODUCT_SCREENS.map(toCard),
  patterns: productScreenPatternCounts().filter((p) => p.count > 0),
}));

export const fetchScreen = createServerFn({ method: "GET" })
  .validator(
    z.object({
      slug: z
        .string()
        .trim()
        .min(1)
        .max(96)
        .regex(/^[a-z0-9-]+$/),
    }),
  )
  .handler(({ data }) => {
    const screen = getProductScreen(data.slug);
    if (!screen) return null;
    return {
      screen,
      patternLabel: PRODUCT_SCREEN_PATTERN_LABELS[screen.pattern],
      uxRules: uxRulesForPattern(screen.pattern, false),
      more: findProductScreens({ pattern: screen.pattern, limit: 20 })
        .filter((s) => s.slug !== screen.slug)
        .slice(0, 3)
        .map(toCard),
    };
  });
