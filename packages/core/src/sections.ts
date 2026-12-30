// Curated landing-page sections from real, open-source websites.
// Each record is one section of a shipped homepage, read from its source at a pinned commit:
// what it is, how it is built, why it works, measured specs and links to the exact lines.
// Curation bar: would a strong product team ship this, and does the technique serve the product?
// Novelty themes (retro, hand-drawn, 8-bit, manga, neo-brutalist) and the italic-serif + dark
// gradient template look are excluded on purpose.

import { SECTIONS_DATA } from "./sections-data.ts";
import { SECTION_SOURCES } from "./sections-source.ts";

export const SECTION_KINDS = [
  "hero",
  "bento",
  "features",
  "showcase",
  "code",
  "demo",
  "scroll-story",
  "testimonials",
  "stats",
  "faq",
  "cta",
  "footer",
] as const;
export type SectionKind = (typeof SECTION_KINDS)[number];

export const SECTION_KIND_LABELS: Record<SectionKind, string> = {
  hero: "Hero",
  bento: "Bento grid",
  features: "Features",
  showcase: "Showcase & carousel",
  code: "Code showcase",
  demo: "Interactive demo",
  "scroll-story": "Scroll story",
  testimonials: "Testimonials",
  stats: "Stats",
  faq: "FAQ",
  cta: "Call to action",
  footer: "Footer",
};

/** Plain words an agent or visitor might use, mapped to a kind. */
export const SECTION_KIND_ALIASES: Readonly<Record<string, SectionKind>> = {
  header: "hero",
  "above-the-fold": "hero",
  "bento-grid": "bento",
  grid: "bento",
  feature: "features",
  "feature-grid": "features",
  "feature-tabs": "features",
  tabs: "features",
  accordion: "features",
  carousel: "showcase",
  gallery: "showcase",
  slider: "showcase",
  marquee: "showcase",
  "code-showcase": "code",
  "code-block": "code",
  playground: "demo",
  interactive: "demo",
  scroll: "scroll-story",
  "scroll-animation": "scroll-story",
  parallax: "scroll-story",
  testimonial: "testimonials",
  reviews: "testimonials",
  "social-proof": "testimonials",
  "customer-stories": "testimonials",
  metrics: "stats",
  numbers: "stats",
  questions: "faq",
  "frequently-asked-questions": "faq",
  "call-to-action": "cta",
  banner: "cta",
};

export type SectionExtractability = "clean" | "moderate" | "hard";

export interface SectionFile {
  path: string;
  /** `12-48`, `12`, or null for the whole file. */
  lines: string | null;
  /** GitHub link pinned to the commit the notes were written against. */
  url: string;
}

export interface SectionRecord {
  slug: string;
  kind: SectionKind;
  name: string;
  site: { name: string; repo: string; url: string; sha: string; licence: string };
  technique: string;
  whyItWorks: string;
  /** Measured specs, e.g. layout, type, colour, motion, responsive. */
  specs: Record<string, string>;
  files: SectionFile[];
  deps: string[];
  extractability: SectionExtractability;
  extractabilityWhy: string;
  /** Brand material to leave behind when reusing the mechanism. */
  strip: string[];
  /** Crop of the live section, a path on the site origin (`/sections/<slug>.webp`). */
  image: string;
  imageWidth: number;
  imageHeight: number;
  /** 16:10 card thumbnail of the section's top, full width (`/sections/<slug>.card.webp`). */
  card: string;
  /** Id of a cleaned, brand-stripped extraction in SECTION_SOURCES, when there is one. */
  extracted: string | null;
}

export interface SectionSource {
  id: string;
  entry: string;
  deps: string[];
  tailwind: boolean;
  files: { path: string; code: string }[];
}

export const SECTIONS: readonly SectionRecord[] = SECTIONS_DATA;

export function resolveSectionKind(raw: string | undefined | null): SectionKind | null {
  if (!raw) return null;
  const key = raw
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, "-");
  if ((SECTION_KINDS as readonly string[]).includes(key)) return key as SectionKind;
  if (key in SECTION_KIND_ALIASES) return SECTION_KIND_ALIASES[key] ?? null;
  const singular = key.replace(/s$/, "");
  if ((SECTION_KINDS as readonly string[]).includes(singular)) return singular as SectionKind;
  if (singular in SECTION_KIND_ALIASES) return SECTION_KIND_ALIASES[singular] ?? null;
  const plural = `${key}s`;
  if ((SECTION_KINDS as readonly string[]).includes(plural)) return plural as SectionKind;
  return null;
}

export function getSection(slug: string): SectionRecord | undefined {
  return SECTIONS.find((s) => s.slug === slug);
}

export function getSectionSource(id: string): SectionSource | undefined {
  return SECTION_SOURCES.find((s) => s.id === id);
}

// ---------------------------------------------------------------------------------------------
// Anti-convergence: picks that eval builds keep landing on. Update these lists as new repeats
// show up; start_build's landing plan names them and findSections ranks the sections lower.

/** Fonts landing builds overuse. Avoid unless the brief truly needs one of them. */
export const OVERUSED_FONTS: readonly string[] = [
  "Familjen Grotesk",
  "Inter",
  "Geist",
  "Fraunces",
  "Instrument Serif",
  "Space Grotesk",
  "DM Sans",
  "Besley",
  "Libre Franklin",
];

/** Sections borrowed too often. Pick a different mechanism unless the brief clearly needs one. */
export const OVERUSED_SECTION_SLUGS: readonly string[] = [
  "republic-ui-timeline-scrubber",
  "payload-split-hero",
];

export function isOverusedSection(slug: string): boolean {
  return OVERUSED_SECTION_SLUGS.includes(slug);
}

/** Score taken off an overused section when a query ranks results: below a title match (3). */
const OVERUSED_PENALTY = 2;

export interface SectionQuery {
  kind?: SectionKind;
  /** Free text matched against name, technique, why-it-works, specs and site. */
  query?: string;
  extractability?: SectionExtractability;
  limit?: number;
}

const EXTRACT_RANK: Record<SectionExtractability, number> = { clean: 0, moderate: 1, hard: 2 };

function words(text: string): string[] {
  return text
    .toLowerCase()
    .split(/[^a-z0-9]+/)
    .filter((w) => w.length > 2);
}

/** Stable 32-bit hash (FNV-1a), used to rotate ties so different briefs see different orders. */
function hash(text: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i);
    h = Math.imul(h, 0x01000193);
  }
  return h >>> 0;
}

/**
 * Sections for a kind and/or free-text query. Ranking: text relevance first; ties are rotated by
 * the query (so a different brief gets a different order, not the same few picks every time);
 * then one per site before repeats. With a kind, the query only ranks; on its own it filters.
 * With a query, overused sections (OVERUSED_SECTION_SLUGS) rank lower, so a brief has to match
 * one clearly to get it near the top.
 * A ready extraction is deliberately not a ranking signal: it would pull every brief to the
 * same handful of sections.
 */
export type SectionTheme = "light" | "dark";

/**
 * Curated sections whose rendered ground is dark (measured from the outer-edge median luminance
 * of each section's captured `.card.webp` screenshot). Everything else in `SECTIONS` is light.
 */
export const DARK_SECTION_SLUGS: ReadonlySet<string> = new Set([
  "astryx-theme-reel-hero",
  "atropos-layered-parallax-hero",
  "blocknote-open-source-pillars",
  "chakra-design-system-tabs",
  "chakra-developer-stats",
  "chakra-team-testimonials",
  "cligentic-agent-terminal",
  "cloudlet-phone-compare",
  "departure-mono-glyph-keyboard-map",
  "devenv-outputs",
  "devenv-shell-speed",
  "dokku-quickstart",
  "dokploy-agent-deploy",
  "dokploy-cargo-ship-cta",
  "dokploy-dashed-faq",
  "dokploy-deploy-hero",
  "dokploy-live-oss-stats",
  "dokploy-server-cost-calculator",
  "electric-scalability-benchmark",
  "electric-sync-agent-hero",
  "electric-works-with-stack",
  "envoy-gradient-type",
  "firefox-kit-purple-hero",
  "firefox-mascot-pill-closer",
  "floating-ui-balloon-scene-hero",
  "ghostty-terminal-hero",
  "gleam-terminal-pair",
  "godot-community-hero",
  "goose-feature-grid",
  "goreleaser-console",
  "goreleaser-release-flow",
  "honestui-switch-hero",
  "karakeep-dark-selfhost-band",
  "karakeep-mcp-terminal-card",
  "kestra-footer",
  "kestra-how-it-works-story",
  "kestra-production-testimonials",
  "kestra-three-ways-cta",
  "keyframery-live-board-hero",
  "keyframery-motion-picker",
  "klar-closeup-carousel",
  "launchui-appear-glow-hero",
  "melt-dotgrid-widget-hero",
  "mise-chapters",
  "motion-canvas-timeline-hero",
  "nixos-pair",
  "nuxt-code-tree-hero",
  "nuxt-showcase-carousel",
  "nuxt-split-stats-community-bento",
  "nuxt-sponsor-ledger-footer",
  "opencode-provider-wall",
  "opentofu-exclusion",
  "opentofu-hero",
  "otel-pattern-hero",
  "panda-tabbed-code-showcase",
  "parcel-rotating-headline",
  "partykit-footer",
  "payload-feature-accordion",
  "payload-hover-use-cases",
  "payload-lit-wordmark-footer",
  "payload-split-hero",
  "polar-parallax-panel-hero",
  "polar-part-switcher-live-figures",
  "polar-pricing-as-code",
  "polar-ruled-quote-grid",
  "polar-sitemap-footer",
  "polar-text-rings-closing-cta",
  "polar-usage-revenue-step-story",
  "preact-masthead",
  "qwik-feature-picker",
  "qwik-glow-type",
  "qwik-snap-gallery",
  "ratatui-code-reveal",
  "react-email-code-split",
  "react-email-live-editor",
  "react-email-ribbon-hero",
  "react-email-tool-window-tabs",
  "react-spectrum-adaptivity-bento",
  "react-spectrum-style-bento",
  "reka-glow-feature-bento",
  "reka-primitive-scatter-hero",
  "rolldown-ecosystem-bento",
  "rspack-lightning-benchmark",
  "rspack-rstack-ecosystem",
  "rspress-auto-nav-wiring",
  "rust-domain-tiles",
  "rust-type-slab",
  "sandpack-giant-wordmark-hero",
  "slidev-typed-markdown-deck-hero",
  "spell-ui-shader-bento-hero",
  "starlight-docs-hero",
  "tauri-orbit",
  "threlte-declarative-code-split",
  "thunderbird-chevron-hero",
  "trpc-split-code-demo",
  "trpc-sponsor-cloud",
  "twenty-halftone-faq",
  "twenty-notched-card-footer",
  "valibot-faq-accordion",
  "valibot-schema-hero",
  "vite-circuit-chip-hero",
  "vite-dx-feature-grid",
  "vite-radial-beam-footer-cta",
  "vitepress-glow-logo-hero",
  "vocs-diagonal-grid-agent-hero",
  "yarn-benchmark",
  "yarn-moonlit-orbit",
  "yarn-principles",
  "zero-faux-composer-speed-demo",
  "zero-pixel-rail-inbox-hero",
  "zero-sunset-gradient-cta",
  "zulip-async-phone-walkthrough",
  "zulip-gradient-quote-cards",
]);

/** Measured ground theme for a curated section slug. */
export function sectionThemeOf(slug: string): SectionTheme {
  return DARK_SECTION_SLUGS.has(slug) ? "dark" : "light";
}

/**
 * Rank all matching curated sections without truncating, spreading across distinct sites first.
 * Use this before theme partitioning or exact counting so no valid candidates are dropped early.
 */
export function rankSections(q: Omit<SectionQuery, "limit">): SectionRecord[] {
  const terms = q.query ? words(q.query) : [];
  const seed = terms.join(" ");
  const scored = SECTIONS.filter((s) => !q.kind || s.kind === q.kind)
    .filter(
      (s) => !q.extractability || EXTRACT_RANK[s.extractability] <= EXTRACT_RANK[q.extractability],
    )
    .map((s) => {
      if (!terms.length) return { s, score: 0, rank: 0 };
      const title = new Set(words(`${s.name} ${s.kind} ${s.site.name}`));
      const body = new Set(
        words(
          `${s.technique} ${s.whyItWorks} ${Object.values(s.specs).join(" ")} ${s.deps.join(" ")}`,
        ),
      );
      let score = 0;
      for (const t of terms) {
        if (title.has(t)) score += 3;
        else if (body.has(t)) score += 1;
      }
      return { s, score, rank: score - (isOverusedSection(s.slug) ? OVERUSED_PENALTY : 0) };
    })
    .filter(({ score }) => !terms.length || !!q.kind || score > 0)
    .sort(
      (a, b) =>
        b.rank - a.rank ||
        (seed
          ? hash(`${seed}:${a.s.slug}`) - hash(`${seed}:${b.s.slug}`)
          : SECTIONS.indexOf(a.s) - SECTIONS.indexOf(b.s)),
    )
    .map(({ s }) => s);

  // Spread across sites: first pass takes one per site, second pass fills the rest.
  const seen = new Set<string>();
  const first: SectionRecord[] = [];
  const rest: SectionRecord[] = [];
  for (const s of scored) {
    if (seen.has(s.site.repo)) rest.push(s);
    else {
      seen.add(s.site.repo);
      first.push(s);
    }
  }
  return [...first, ...rest];
}

export function findSections(q: SectionQuery): SectionRecord[] {
  const limit = Math.max(1, Math.min(q.limit ?? 6, 30));
  return rankSections(q).slice(0, limit);
}

/** Kinds a landing page usually needs, in page order, with how many curated sections exist. */
export function sectionKindCounts(): { kind: SectionKind; label: string; count: number }[] {
  return SECTION_KINDS.map((kind) => ({
    kind,
    label: SECTION_KIND_LABELS[kind],
    count: SECTIONS.filter((s) => s.kind === kind).length,
  }));
}
