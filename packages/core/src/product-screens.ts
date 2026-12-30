// Curated product UI screens from real, shipped open-source web apps.
// Complements `sections.ts` (marketing/landing bands) and Postgres `site_screens` (self-hosted teardowns)
// so `find_references` has rich, diverse, source-pinned references across all 11 product patterns:
// dashboard, settings, table, detail, onboarding, auth, search, chat, empty-state, pricing, docs.

import { PRODUCT_SCREENS_DATA } from "./product-screens-data.ts";
import type { ScreenDensity, ScreenMode, ScreenPattern } from "./sites.ts";

export const PRODUCT_SCREEN_PATTERNS = [
  "dashboard",
  "chat",
  "search",
  "table",
  "detail",
  "settings",
  "auth",
  "pricing",
  "onboarding",
  "empty-state",
  "docs",
] as const;

export type ProductScreenPattern = (typeof PRODUCT_SCREEN_PATTERNS)[number];

export const PRODUCT_SCREEN_PATTERN_LABELS: Record<ProductScreenPattern, string> = {
  dashboard: "Dashboard",
  chat: "AI & Chat",
  search: "Search & Command",
  table: "Table & List",
  detail: "Detail & Inspector",
  settings: "Settings & Forms",
  auth: "Auth",
  pricing: "Pricing",
  onboarding: "Onboarding",
  "empty-state": "Empty State",
  docs: "Docs",
};

export interface ProductScreenFile {
  path: string;
  lines: string | null;
  url: string;
}

export interface ProductScreenRecord {
  slug: string;
  pattern: ProductScreenPattern;
  name: string;
  product: {
    name: string;
    repo: string;
    url: string;
    sha: string;
    licence: string;
    category: string;
  };
  mode: ScreenMode;
  density: ScreenDensity;
  /** Pixel-measured ground theme from `.card.webp` outer-edge luminance (< 0.48 = dark). */
  theme: "light" | "dark";
  whyItWorks: string;
  /** Concrete UX interaction mechanics observed in the shipped app & source. */
  uxMechanics: string[];
  specs: Record<string, string>;
  /** Kesai component taxonomy types present on this screen (matched to installable OSS components). */
  components: string[];
  files: ProductScreenFile[];
  strip: string[];
  image: string;
  imageWidth: number;
  imageHeight: number;
  card: string;
}

export const PRODUCT_SCREENS: readonly ProductScreenRecord[] = PRODUCT_SCREENS_DATA;

export function getProductScreen(slug: string): ProductScreenRecord | undefined {
  return PRODUCT_SCREENS.find((s) => s.slug === slug);
}

export function isProductScreenPattern(pattern: string): pattern is ProductScreenPattern {
  return (PRODUCT_SCREEN_PATTERNS as readonly string[]).includes(pattern);
}

/**
 * Map any `find_references` ScreenPattern (including `sites.ts` aliases like `form` and `analytics`)
 * to the corresponding curated ProductScreenPattern, or null for non-product patterns.
 */
export function productScreenPatternFor(pattern: ScreenPattern): ProductScreenPattern | null {
  if (isProductScreenPattern(pattern)) return pattern;
  if (pattern === "form") return "onboarding";
  if (pattern === "analytics") return "dashboard";
  return null;
}

export function productScreenPatternLabel(pattern: ProductScreenPattern): string {
  return PRODUCT_SCREEN_PATTERN_LABELS[pattern];
}

function words(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 2);
}

function hash(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

export interface ProductScreenQuery {
  pattern?: ProductScreenPattern;
  mode?: ScreenMode;
  density?: ScreenDensity;
  theme?: "light" | "dark" | "any";
  query?: string;
  limit?: number;
}

export interface RankedProductScreen {
  screen: ProductScreenRecord;
  /** True when every requested filter (`mode`, `density`, `theme`) matched exactly. */
  exact: boolean;
}

/**
 * Rank curated product UI screens without prematurely truncating: exact filter matches first,
 * then relaxed matches, spreading across distinct products before repeats.
 */
export function rankProductScreens(q: Omit<ProductScreenQuery, "limit">): RankedProductScreen[] {
  const terms = q.query ? words(q.query) : [];
  const seed = terms.join(" ");
  const wantedTheme = q.theme && q.theme !== "any" ? q.theme : null;

  const pool = PRODUCT_SCREENS.filter((s) => !q.pattern || s.pattern === q.pattern).map((s) => {
    const exact =
      (!q.mode || s.mode === q.mode) &&
      (!q.density || s.density === q.density) &&
      (!wantedTheme || s.theme === wantedTheme);
    let score = 0;
    if (terms.length) {
      const title = new Set(
        words(`${s.name} ${s.pattern} ${s.product.name} ${s.product.category}`),
      );
      const body = new Set(
        words(
          `${s.whyItWorks} ${s.uxMechanics.join(" ")} ${Object.values(s.specs).join(" ")} ${s.components.join(" ")}`,
        ),
      );
      for (const t of terms) {
        if (title.has(t)) score += 3;
        else if (body.has(t)) score += 1;
      }
    }
    return { screen: s, exact, score };
  });

  const filtered = terms.length && !q.pattern ? pool.filter((p) => p.score > 0) : pool;

  const sortBucket = (items: typeof filtered) =>
    [...items].sort(
      (a, b) =>
        b.score - a.score ||
        (seed
          ? hash(`${seed}:${a.screen.slug}`) - hash(`${seed}:${b.screen.slug}`)
          : PRODUCT_SCREENS.indexOf(a.screen) - PRODUCT_SCREENS.indexOf(b.screen)),
    );

  const spreadByProduct = (items: typeof filtered) => {
    const seen = new Set<string>();
    const first: RankedProductScreen[] = [];
    const rest: RankedProductScreen[] = [];
    for (const item of items) {
      const key = item.screen.product.repo.toLowerCase();
      if (seen.has(key)) rest.push({ screen: item.screen, exact: item.exact });
      else {
        seen.add(key);
        first.push({ screen: item.screen, exact: item.exact });
      }
    }
    return [...first, ...rest];
  };

  const exactItems = spreadByProduct(sortBucket(filtered.filter((p) => p.exact)));
  const relaxedItems = spreadByProduct(sortBucket(filtered.filter((p) => !p.exact)));
  return [...exactItems, ...relaxedItems];
}

export function findProductScreens(q: ProductScreenQuery): ProductScreenRecord[] {
  const limit = Math.max(1, Math.min(q.limit ?? 6, 30));
  return rankProductScreens(q)
    .slice(0, limit)
    .map((r) => r.screen);
}

export function productScreenPatternCounts(): {
  pattern: ProductScreenPattern;
  label: string;
  count: number;
}[] {
  return PRODUCT_SCREEN_PATTERNS.map((pattern) => ({
    pattern,
    label: PRODUCT_SCREEN_PATTERN_LABELS[pattern],
    count: PRODUCT_SCREENS.filter((s) => s.pattern === pattern).length,
  }));
}
