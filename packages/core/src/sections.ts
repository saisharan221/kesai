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

/**
 * Sections for a kind and/or free-text query. Ranking: text relevance first, then sections with a
 * ready extraction, then easier extractability, then one per site before repeats so results differ.
 */
export function findSections(q: SectionQuery): SectionRecord[] {
  const limit = Math.max(1, Math.min(q.limit ?? 6, 20));
  const terms = q.query ? words(q.query) : [];
  const scored = SECTIONS.filter((s) => !q.kind || s.kind === q.kind)
    .filter(
      (s) => !q.extractability || EXTRACT_RANK[s.extractability] <= EXTRACT_RANK[q.extractability],
    )
    .map((s) => {
      if (!terms.length) return { s, score: 0 };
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
      return { s, score };
    })
    .filter(({ score }) => !terms.length || score > 0)
    .sort(
      (a, b) =>
        b.score - a.score ||
        Number(!!b.s.extracted) - Number(!!a.s.extracted) ||
        EXTRACT_RANK[a.s.extractability] - EXTRACT_RANK[b.s.extractability],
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
  return [...first, ...rest].slice(0, limit);
}

/** Kinds a landing page usually needs, in page order, with how many curated sections exist. */
export function sectionKindCounts(): { kind: SectionKind; label: string; count: number }[] {
  return SECTION_KINDS.map((kind) => ({
    kind,
    label: SECTION_KIND_LABELS[kind],
    count: SECTIONS.filter((s) => s.kind === kind).length,
  }));
}
