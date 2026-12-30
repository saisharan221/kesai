// find_references: whole screens of real products as design references, by screen pattern.
// Each reference is an approved screen from /sites with reviewed "why it works" notes, measured
// specs (type, spacing, radius, colours; each value says how it was obtained) and the installable
// components matched to its parts. Results are picked to differ from each other on purpose: other
// products, other themes, densities, accents and type, not five takes on one house style.
//
// Registered from server.ts with one line, so other tools can be added there without conflicts.

import { isComponentType } from "@cc/core";
import {
  PRODUCT_SCREENS,
  type ProductScreenRecord,
  productScreenPatternFor,
  rankProductScreens,
} from "@cc/core/product-screens";
import {
  rankSections,
  resolveSectionKind,
  SECTION_KIND_LABELS,
  SECTION_KINDS,
  SECTIONS,
  type SectionKind,
  type SectionRecord,
  sectionThemeOf,
} from "@cc/core/sections";
import {
  PATTERN_LABELS,
  patternLabel,
  resolvePattern,
  SCREEN_DENSITIES,
  SCREEN_MODES,
  SCREEN_PATTERNS,
  type ScreenDensity,
  type ScreenMode,
  type ScreenPattern,
  type ScreenSpecs,
  specsDigest,
} from "@cc/core/sites";
import { uxRulesForPattern } from "@cc/core/ux-rules";
import { type McpServer, ResourceTemplate } from "@modelcontextprotocol/sdk/server/mcp.js";
import type { CallToolResult } from "@modelcontextprotocol/sdk/types.js";
import { z } from "zod";
import { type CatalogProvider, kesaiUrls, previewAssetUrl } from "./data.ts";
import type { SiteConfig } from "./env.ts";
import {
  fetchInlineImages,
  type InlineImageTarget,
  inlineImageContent,
  type LabeledInlineImage,
} from "./inline-image.ts";
import type { ReferenceRecord, SitesProvider } from "./sites.ts";

export const REFERENCE_TOOL_NAMES = ["find_references"] as const;
export const REFERENCE_RESOURCE_URIS = ["kesai://references/{pattern}"] as const;

/** Appended to the server's connect-time instructions. */
export const REFERENCE_INSTRUCTIONS =
  "Before designing a screen (dashboard, table, settings, search, chat, pricing…), call find_references with its pattern: real shipped screens with why-they-work notes, measured specs and matched installable components. Study them for structure and rhythm; never copy their screenshots, logos or brand.";

export const DEFAULT_LIMIT = 4;
export const MAX_LIMIT = 6;

const USAGE =
  "References for study: structure, hierarchy, spacing and type. Don't ship these screenshots, logos, copy or brand colours; adapt the mechanisms to your own tokens. Screens are credited to their products (sourceUrl).";

export type ThemeFilter = "light" | "dark" | "any";

export interface ReferenceQuery {
  pattern: ScreenPattern;
  mode?: ScreenMode;
  density?: ScreenDensity;
  theme?: ThemeFilter;
  section?: SectionKind;
  query?: string;
  limit: number;
}

export interface Picked {
  record: ReferenceRecord;
  /** Every requested filter holds (otherwise it was added to fill the list; see `note`). */
  exact: boolean;
  /** Set when a cross-pattern dark screen is appended for surface/contrast specs. */
  companionRole?: "dark-surface";
}

// ---------------------------------------------------------------------------------------------
// Diversity: a rough "look" per screen, so the picks differ in more than the product name.

interface Look {
  site: string;
  category: string;
  mode: string;
  density: string;
  base: "light" | "dark";
  /** Accent hue family (0–11, 30° each), or -1 for none. */
  hue: number;
  font: string;
  /** sharp (≤3px), soft (≤8px) or round. */
  corners: string;
}

function hueOf(hex: string | undefined): number {
  if (!hex) return -1;
  const n = Number.parseInt(hex.slice(1), 16);
  const r = ((n >> 16) & 255) / 255;
  const g = ((n >> 8) & 255) / 255;
  const b = (n & 255) / 255;
  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const c = max - min;
  if (c < 0.15) return -1;
  let h = max === r ? ((g - b) / c) % 6 : max === g ? (b - r) / c + 2 : (r - g) / c + 4;
  h = (h * 60 + 360) % 360;
  return Math.floor(h / 30);
}

export function lookOf(record: ReferenceRecord): Look {
  const specs = record.screen.specs;
  const radius = specs?.radius?.[0];
  return {
    site: record.site.slug,
    category: record.site.category,
    mode: record.screen.mode ?? "",
    density: record.screen.density ?? "",
    base: record.screen.themes[0] === "dark" ? "dark" : "light",
    hue: hueOf(specs?.palette?.accent ?? specs?.accents?.[0]),
    font: (specs?.fonts?.[0] ?? "").toLowerCase(),
    corners: radius === undefined ? "" : radius <= 3 ? "sharp" : radius <= 8 ? "soft" : "round",
  };
}

/** How much a candidate repeats what is already picked (0 = nothing in common). */
function sameness(look: Look, picked: readonly Look[]): number {
  let score = 0;
  for (const p of picked) {
    if (p.site === look.site) score += 5;
    if (p.category === look.category) score += 0.8;
    if (p.density && p.density === look.density) score += 0.6;
    if (p.base === look.base) score += 0.5;
    if (p.hue !== -1 && p.hue === look.hue) score += 0.7;
    if (p.font && p.font === look.font) score += 0.5;
    if (p.corners && p.corners === look.corners) score += 0.3;
    if (p.mode && p.mode === look.mode) score += 0.2;
  }
  return score;
}

function supportsDark(record: ReferenceRecord): boolean {
  return record.screen.themes.includes("dark") || Boolean(record.screen.imageDark);
}

function matchesFilters(record: ReferenceRecord, q: ReferenceQuery): boolean {
  if (q.mode && record.screen.mode !== q.mode) return false;
  if (q.density && record.screen.density !== q.density) return false;
  if (q.theme === "light" && !record.screen.themes.includes("light")) return false;
  if (q.theme === "dark" && !supportsDark(record)) return false;
  return true;
}

/**
 * Pick up to `limit` references for a pattern: the requested filters first (exact), then the
 * nearest relaxed ones to fill the list. Each pick maximises relevance minus sameness to the
 * picks before it, so results spread across products and looks. When `theme: "dark"` finds no
 * dark-capable screens for the requested pattern, appends up to 2 diverse dark-mode companion
 * screens (preferring the same `mode`) so callers get both structure and dark surface/contrast
 * references. Deterministic: `records` come in curated order (site position, then screen
 * position), which breaks ties.
 */
export function pickReferences(records: readonly ReferenceRecord[], q: ReferenceQuery): Picked[] {
  const pool = records
    .filter((r) => r.screen.patterns.includes(q.pattern))
    .map((record, order) => {
      const rank = record.screen.patterns.indexOf(q.pattern);
      return {
        record,
        order,
        look: lookOf(record),
        exact: matchesFilters(record, q),
        relevance: rank === 0 ? 2 : rank === 1 ? 1.3 : 0.9,
      };
    });
  const picked: (typeof pool)[number][] = [];
  while (picked.length < q.limit) {
    const left = pool.filter((c) => !picked.includes(c));
    if (!left.length) break;
    // Exhaust exact matches before considering relaxed candidates so cumulative diversity
    // penalties never let a relaxed screen displace an exact match.
    const leftExact = left.filter((c) => c.exact);
    const candidates = leftExact.length > 0 ? leftExact : left;
    const looks = picked.map((p) => p.look);
    const best = candidates
      .map((c) => ({ c, score: c.relevance - sameness(c.look, looks) }))
      .sort(
        // Ties keep the curated order: site position, then screen position.
        (a, b) => b.score - a.score || a.c.order - b.c.order,
      )[0];
    if (!best) break;
    picked.push(best.c);
  }

  const results: Picked[] = picked.map((p) => ({ record: p.record, exact: p.exact }));

  if (q.theme === "dark" && results.length > 0 && !results.some((p) => supportsDark(p.record))) {
    const pickedIds = new Set(results.map((p) => p.record.screen.id));
    const darkPool = records
      .map((record, order) => ({ record, order, look: lookOf(record) }))
      .filter((c) => !pickedIds.has(c.record.screen.id) && supportsDark(c.record));

    if (darkPool.length > 0) {
      let slots = 0;
      if (results.length < q.limit) {
        slots = Math.min(2, q.limit - results.length);
      } else if (results.length >= 2) {
        let replaceIdx = -1;
        for (let i = results.length - 1; i >= 0; i--) {
          if (!results[i]?.exact) {
            replaceIdx = i;
            break;
          }
        }
        if (replaceIdx !== -1) {
          results.splice(replaceIdx, 1);
          slots = 1;
        }
      }

      const companions: (typeof darkPool)[number][] = [];
      const looks = results.map((p) => lookOf(p.record));
      while (companions.length < slots) {
        const left = darkPool.filter((c) => !companions.includes(c));
        if (!left.length) break;
        const best = left
          .map((c) => ({
            c,
            score:
              (q.mode && c.record.screen.mode === q.mode ? 10 : 0) +
              (q.density && c.record.screen.density === q.density ? 1 : 0) -
              sameness(c.look, looks),
          }))
          .sort((a, b) => b.score - a.score || a.c.order - b.c.order)[0];
        if (!best) break;
        companions.push(best.c);
        looks.push(best.c.look);
      }

      for (const c of companions) {
        results.push({ record: c.record, exact: false, companionRole: "dark-surface" });
      }
    }
  }

  return results;
}

// ---------------------------------------------------------------------------------------------
// Views (compact: this lands in an agent's context)

function specsView(specs: ScreenSpecs | null, density: ScreenDensity | null) {
  const out: Record<string, unknown> = {};
  if (specs?.typeSizes) out.typeSizes = specs.typeSizes;
  if (specs?.fonts) out.fonts = specs.fonts;
  if (specs?.spacing) out.spacing = specs.spacing;
  if (specs?.grid) out.grid = specs.grid;
  if (specs?.radius) out.radius = specs.radius;
  if (specs?.accentCount !== undefined) out.accentCount = specs.accentCount;
  if (specs?.controlHeight) out.controlHeight = specs.controlHeight;
  if (specs?.palette) out.palette = specs.palette;
  if (density) out.density = density;
  // How values were obtained: one word when they share a method, otherwise per value.
  const methods = specs ? [...new Set(Object.values(specs.method))] : [];
  if (methods.length === 1) out.measured = methods[0];
  else if (methods.length > 1 && specs) out.method = specs.method;
  return out;
}

async function referenceView(
  { record, exact, companionRole }: Picked,
  q: ReferenceQuery,
  catalog: CatalogProvider,
  site: SiteConfig,
) {
  const { site: owner, screen, parts } = record;
  const dark = q.theme === "dark" && Boolean(screen.imageDark);
  const asset = (path: string | null | undefined) => previewAssetUrl(site.previewOrigin, path);
  const theme = dark ? "dark" : (screen.themes[0] ?? "light");

  const ids = [
    ...new Set(
      parts.flatMap((p) =>
        [...p.matches]
          .sort((a, b) => b.score - a.score)
          .slice(0, 1)
          .map((m) => m.id),
      ),
    ),
  ].slice(0, 4);
  const urls = kesaiUrls(site.siteUrl);
  const components = (await Promise.all(ids.map((id) => catalog.getComponent(id)))).flatMap((c) => {
    if (!c) return [];
    const imageLight = asset(c.cardLight ?? c.thumbLight);
    const imageDark = asset(c.cardDark ?? c.thumbDark);
    return [
      {
        library: c.lib,
        item: c.item,
        title: c.title,
        installCmd: c.installCmd,
        url: urls.component(c.lib, c.item),
        ...(imageLight ? { imageLight } : {}),
        ...(imageDark ? { imageDark } : {}),
      },
    ];
  });

  const partCrops = parts.flatMap((p) => {
    const imageUrl = asset(dark && p.cropDark ? p.cropDark : p.crop);
    return imageUrl ? [{ label: p.label, type: p.componentType, imageUrl }] : [];
  });

  const builtWith = owner.builtWith.map(
    (b) => `${b.name} (${b.tag === "own" ? "own design" : b.tag})`,
  );
  const primaryPattern =
    companionRole && !screen.patterns.includes(q.pattern)
      ? (screen.patterns[0] ?? q.pattern)
      : q.pattern;
  const alsoShows = screen.patterns.filter((p) => p !== primaryPattern);
  return {
    site: owner.slug,
    siteName: owner.name,
    screen: screen.slug,
    title: screen.title,
    pattern: primaryPattern,
    ...(alsoShows.length ? { alsoShows } : {}),
    mode: screen.mode,
    theme,
    imageUrl: asset(dark ? screen.imageDark : screen.imageLight),
    ...(partCrops.length ? { partCrops: partCrops.slice(0, 4) } : {}),
    whyItWorks: screen.why,
    specs: specsView(screen.specs, screen.density),
    digest: specsDigest(screen.specs),
    components,
    sourceUrl: screen.sourceUrl,
    ...(builtWith.length ? { builtWith } : {}),
    kesaiUrl: `${site.siteUrl.replace(/\/+$/, "")}/sites/${encodeURIComponent(owner.slug)}`,
    ...(exact ? {} : { relaxed: true }),
    ...(companionRole ? { companionRole } : {}),
  };
}

type ReferenceView = Awaited<ReturnType<typeof referenceView>>;

function noteFor(
  q: ReferenceQuery,
  picked: readonly Picked[],
  available: number,
  covered: readonly ScreenPattern[],
): string | null {
  const filters = [
    q.mode ? `mode=${q.mode}` : null,
    q.density ? `density=${q.density}` : null,
    q.theme && q.theme !== "any" ? `theme=${q.theme}` : null,
  ].filter(Boolean);
  const exact = picked.filter((p) => p.exact).length;
  const darkCompanions = picked.filter((p) => p.companionRole === "dark-surface");
  const label = patternLabel(q.pattern).toLowerCase();
  const notes: string[] = [];
  if (!available) {
    notes.push(
      `No approved ${label} references yet.${covered.length ? ` Patterns with references: ${covered.join(", ")}.` : ""}`,
    );
  } else if (darkCompanions.length > 0) {
    const allCompanionsMatchMode =
      Boolean(q.mode) && darkCompanions.every((p) => p.record.screen.mode === q.mode);
    const companionScope = allCompanionsMatchMode
      ? `dark-mode ${q.mode} screens`
      : "dark-mode screens";
    notes.push(
      `No dark-mode ${label} screens are catalogued yet; showing ${label} structure references plus ${companionScope} for dark surface/contrast specs (marked relaxed).`,
    );
  } else if (filters.length && exact < picked.length) {
    notes.push(
      `${exact} of ${picked.length} match ${filters.join(", ")}; the rest are the closest others, marked relaxed.`,
    );
  }
  if (available > 0 && available < 3) {
    notes.push(
      `Only ${available} exact ${q.pattern} reference${available === 1 ? "" : "s"} exist (<3); treat specs as a loose signal rather than a template (check_design skips reference spec-drift below 3 exact matches).`,
    );
  } else if (available && available < q.limit) {
    notes.push(`Only ${available} ${q.pattern} references exist so far.`);
  }
  return notes.length ? notes.join(" ") : null;
}

function sectionReferenceView(
  s: SectionRecord,
  q: ReferenceQuery,
  site: SiteConfig,
  detectedTheme: "light" | "dark",
  relaxed: boolean,
): ReferenceView {
  const base = site.siteUrl.replace(/\/+$/, "");
  const specDigest = Object.entries(s.specs)
    .slice(0, 4)
    .map(([k, v]) => `${k}: ${v}`)
    .join(" · ");
  return {
    site: s.site.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, ""),
    siteName: s.site.name,
    screen: s.slug,
    title: s.name,
    pattern: q.pattern,
    mode: "website",
    theme: detectedTheme,
    imageUrl: `${base}${s.image}`,
    cardUrl: `${base}${s.card}`,
    whyItWorks: [s.whyItWorks, s.technique],
    specs: { ...s.specs, measured: "source" },
    digest: specDigest || null,
    components: [],
    sourceUrl: s.site.url,
    kesaiUrl: `${base}/sections/${encodeURIComponent(s.slug)}`,
    sectionKind: s.kind,
    extractability: s.extractability,
    sourceReady: Boolean(s.extracted),
    ...(relaxed ? { relaxed: true } : {}),
  } as ReferenceView;
}

async function productScreenReferenceView(
  s: ProductScreenRecord,
  q: ReferenceQuery,
  catalog: CatalogProvider,
  site: SiteConfig,
  relaxed: boolean,
): Promise<ReferenceView> {
  const base = site.siteUrl.replace(/\/+$/, "");
  const asset = (path: string | null | undefined) => previewAssetUrl(site.previewOrigin, path);
  const urls = kesaiUrls(site.siteUrl);
  const specDigest = Object.entries(s.specs)
    .slice(0, 4)
    .map(([k, v]) => `${k}: ${v}`)
    .join(" · ");

  // Match up to 3 Kesai component taxonomy types from this product screen to real measured OSS components.
  const matchedComponents: Array<{
    library: string;
    item: string;
    title: string;
    installCmd: string | null;
    url: string;
    imageLight?: string;
    imageDark?: string;
  }> = [];
  if (catalog.configured && s.components.length > 0) {
    const seen = new Set<string>();
    const supportedTypes = s.components.filter(isComponentType).slice(0, 3);
    const lookups = await Promise.all(
      supportedTypes.map((t) => catalog.compare(t, { limit: 1 }).catch(() => null)),
    );
    for (const res of lookups) {
      const top = res?.entries?.[0];
      if (!top) continue;
      const key = `${top.lib}/${top.item}`;
      if (seen.has(key)) continue;
      seen.add(key);
      const imageLight = asset(top.cardLight ?? top.thumbLight);
      const imageDark = asset(top.cardDark ?? top.thumbDark);
      matchedComponents.push({
        library: top.lib,
        item: top.item,
        title: top.title,
        installCmd: top.installCmd,
        url: urls.component(top.lib, top.item),
        ...(imageLight ? { imageLight } : {}),
        ...(imageDark ? { imageDark } : {}),
      });
    }
  }

  return {
    site: s.product.name
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-|-$/g, ""),
    siteName: s.product.name,
    screen: s.slug,
    title: s.name,
    pattern: q.pattern,
    mode: s.mode,
    theme: s.theme,
    imageUrl: `${base}${s.image}`,
    cardUrl: `${base}${s.card}`,
    whyItWorks: [s.whyItWorks, ...s.uxMechanics.slice(0, 2)],
    uxMechanics: s.uxMechanics,
    specs: { ...s.specs, density: s.density, measured: "source" },
    digest: specDigest || null,
    components: matchedComponents,
    sourceUrl: s.product.url,
    kesaiUrl: `${base}/screens/${encodeURIComponent(s.slug)}`,
    ...(relaxed ? { relaxed: true } : {}),
  } as ReferenceView;
}

export async function findReferences(
  provider: SitesProvider,
  catalog: CatalogProvider,
  site: SiteConfig,
  q: ReferenceQuery,
): Promise<{
  references: ReferenceView[];
  note: string | null;
  exactCount: number;
  imageTargets: InlineImageTarget[];
}> {
  const all = await provider.listReferences();
  const available = all.filter((r) => r.screen.patterns.includes(q.pattern)).length;
  // When a website/unspecified landing query (or explicit landing section filter) has no approved
  // site_screens yet, serve curated landing-page sections from @cc/core/sections. Never bridge
  // `mode: "platform"` into website landing sections.
  const canBridgeLanding =
    provider.configured &&
    q.mode !== "platform" &&
    q.pattern === "landing" &&
    (Boolean(q.section) || available === 0);
  if (canBridgeLanding) {
    const kind: SectionKind = q.section ?? "hero";
    const candidates = rankSections({ kind, query: q.query });
    const wantedTheme = q.theme && q.theme !== "any" ? q.theme : null;
    const classified = candidates.map((s) => {
      const theme = sectionThemeOf(s.slug);
      const exactTheme = !wantedTheme || theme === wantedTheme;
      return { s, theme, exact: exactTheme };
    });
    const exactPool = classified.filter((c) => c.exact);
    const relaxedPool = classified.filter((c) => !c.exact);
    const chosen = [...exactPool, ...relaxedPool].slice(0, q.limit);
    const references = chosen.map((c) => sectionReferenceView(c.s, q, site, c.theme, !c.exact));
    const kindLabel = SECTION_KIND_LABELS[kind].toLowerCase();
    const relaxedCount = chosen.filter((c) => !c.exact).length;
    const noteParts = [
      `Served from Kesai's curated landing-page sections library (${exactPool.length} exact ${wantedTheme ? `${wantedTheme} ` : ""}${kindLabel} section${exactPool.length === 1 ? "" : "s"}, ${SECTIONS.length} total across shipped open-source sites).`,
    ];
    if (relaxedCount > 0 && wantedTheme) {
      noteParts.push(
        `${chosen.length - relaxedCount} of ${chosen.length} match theme=${wantedTheme}; the remaining ${relaxedCount} are marked relaxed.`,
      );
    }
    if (q.density) {
      noteParts.push(
        `Curated landing sections do not carry a density tag, so \`density=${q.density}\` was not filtered.`,
      );
    }
    noteParts.push(
      "Call `find_sections({ kind, query })` or `get_section({ slug })` for full specs, pinned source lines and cleaned code, or `start_build` for a full landing-page plan.",
    );
    return {
      references,
      note: noteParts.join(" "),
      exactCount: exactPool.length,
      imageTargets: chosen.map(({ s }) => ({
        label: `${s.site.name}: ${s.name} (\`${s.slug}\`)`,
        allowedOrigin: site.siteUrl,
        paths: [s.card, s.image],
      })),
    };
  }
  const picked = pickReferences(all, q);
  const dbExactTotal = all.filter(
    (r) => r.screen.patterns.includes(q.pattern) && matchesFilters(r, q),
  ).length;
  const dbReferences = await Promise.all(picked.map((p) => referenceView(p, q, catalog, site)));
  const dbImageTargets: InlineImageTarget[] = dbReferences
    .filter((r) => typeof r.imageUrl === "string" && r.imageUrl.length > 0)
    .map((r) => ({
      label: `${r.siteName}: ${r.title} (\`${r.site}/${r.screen}\`)`,
      allowedOrigin: site.previewOrigin,
      paths: [r.imageUrl as string],
    }));

  // Bridge curated open-source product UI screens (@cc/core/product-screens) ranked alongside
  // DB site_screens so exact curated matches ALWAYS beat relaxed DB results before truncating
  // to q.limit, and exactCount reflects both sources consistently.
  const curatedPattern = productScreenPatternFor(q.pattern);
  if (provider.configured && curatedPattern && PRODUCT_SCREENS.length > 0) {
    const rankedCurated = rankProductScreens({
      pattern: curatedPattern,
      mode: q.mode,
      density: q.density,
      theme: q.theme,
      query: q.query,
    });
    if (rankedCurated.length > 0) {
      const curatedExactPool = rankedCurated.filter((c) => c.exact);
      const curatedRelaxedPool = rankedCurated.filter((c) => !c.exact);
      const totalExact = dbExactTotal + curatedExactPool.length;

      type Slot =
        | { kind: "db"; idx: number; siteKey: string }
        | { kind: "curated"; entry: (typeof rankedCurated)[number]; siteKey: string };

      const dbExactSlots: Slot[] = [];
      const dbRelaxedSlots: Slot[] = [];
      const dbCompanionSlots: Slot[] = [];
      for (let i = 0; i < picked.length; i++) {
        const p = picked[i];
        const ref = dbReferences[i];
        if (!p || !ref) continue;
        const slot: Slot = { kind: "db", idx: i, siteKey: ref.site.toLowerCase() };
        if (p.companionRole) dbCompanionSlots.push(slot);
        else if (p.exact) dbExactSlots.push(slot);
        else dbRelaxedSlots.push(slot);
      }

      const siteKeyOf = (name: string) =>
        name
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, "-")
          .replace(/^-|-$/g, "");

      const chosenSlots: Slot[] = [];
      const usedSites = new Set<string>();
      const pushCurated = (pool: typeof rankedCurated) => {
        const fresh = pool.filter((c) => !usedSites.has(siteKeyOf(c.screen.product.name)));
        const repeat = pool.filter((c) => usedSites.has(siteKeyOf(c.screen.product.name)));
        for (const entry of [...fresh, ...repeat]) {
          if (chosenSlots.length >= q.limit) break;
          const siteKey = siteKeyOf(entry.screen.product.name);
          chosenSlots.push({ kind: "curated", entry, siteKey });
          usedSites.add(siteKey);
        }
      };

      // Priority order: 1. exact DB -> 2. exact curated -> 3. relaxed DB -> 4. relaxed curated -> 5. dark companions
      for (const s of dbExactSlots) {
        if (chosenSlots.length >= q.limit) break;
        chosenSlots.push(s);
        usedSites.add(s.siteKey);
      }
      pushCurated(curatedExactPool);
      for (const s of dbRelaxedSlots) {
        if (chosenSlots.length >= q.limit) break;
        chosenSlots.push(s);
        usedSites.add(s.siteKey);
      }
      pushCurated(curatedRelaxedPool);
      if (totalExact === 0) {
        for (const s of dbCompanionSlots) {
          if (chosenSlots.length >= q.limit) break;
          chosenSlots.push(s);
          usedSites.add(s.siteKey);
        }
      }

      const usedCurated = chosenSlots.some((s) => s.kind === "curated");
      if (usedCurated) {
        const combined: ReferenceView[] = [];
        const combinedTargets: InlineImageTarget[] = [];
        let dbCount = 0;
        let curatedCount = 0;
        for (const slot of chosenSlots) {
          if (slot.kind === "db") {
            const ref = dbReferences[slot.idx];
            if (ref) {
              combined.push(ref);
              dbCount++;
              if (typeof ref.imageUrl === "string" && ref.imageUrl.length > 0) {
                combinedTargets.push({
                  label: `${ref.siteName}: ${ref.title} (\`${ref.site}/${ref.screen}\`)`,
                  allowedOrigin: site.previewOrigin,
                  paths: [ref.imageUrl],
                });
              }
            }
          } else {
            const { screen: s, exact } = slot.entry;
            combined.push(await productScreenReferenceView(s, q, catalog, site, !exact));
            curatedCount++;
            combinedTargets.push({
              label: `${s.product.name}: ${s.name} (\`${s.slug}\`)`,
              allowedOrigin: site.siteUrl,
              paths: [s.card, s.image],
            });
          }
        }
        const relaxedCount = combined.filter((r) => r.relaxed).length;
        const noteParts = [
          dbCount > 0
            ? `Includes ${dbCount} self-hosted teardown${dbCount === 1 ? "" : "s"} and ${curatedCount} curated open-source product screen${curatedCount === 1 ? "" : "s"} (${totalExact} exact ${q.pattern} match${totalExact === 1 ? "" : "es"} across Kesai).`
            : `Served from Kesai's curated open-source product UI library (${totalExact} exact ${q.pattern} screen${totalExact === 1 ? "" : "s"}, ${PRODUCT_SCREENS.length} total across shipped open-source apps).`,
        ];
        if (relaxedCount > 0 && (q.theme || q.density || q.mode)) {
          noteParts.push(
            `${combined.length - relaxedCount} of ${combined.length} match every requested filter; the remaining ${relaxedCount} are marked relaxed.`,
          );
        }
        if (totalExact === 0) {
          noteParts.push("No exact filter matches; showing the closest available screens.");
        }
        return {
          references: combined,
          note: noteParts.join(" "),
          exactCount: totalExact,
          imageTargets: combinedTargets,
        };
      }
      // Even when DB exact slots filled q.limit, still report honest totalExact across both sources.
      const covered = SCREEN_PATTERNS.filter((p) => {
        if (all.some((r) => r.screen.patterns.includes(p))) return true;
        if (!provider.configured) return false;
        const mapped = productScreenPatternFor(p);
        return Boolean(mapped && PRODUCT_SCREENS.some((s) => s.pattern === mapped));
      });
      return {
        references: dbReferences,
        note: noteFor(q, picked, totalExact, covered),
        exactCount: totalExact,
        imageTargets: dbImageTargets,
      };
    }
  }

  const covered = SCREEN_PATTERNS.filter((p) => {
    if (all.some((r) => r.screen.patterns.includes(p))) return true;
    if (!provider.configured) return false;
    const mapped = productScreenPatternFor(p);
    return Boolean(mapped && PRODUCT_SCREENS.some((s) => s.pattern === mapped));
  });
  return {
    references: dbReferences,
    note: noteFor(q, picked, available, covered),
    exactCount: dbExactTotal,
    imageTargets: dbImageTargets,
  };
}

function markdown(q: ReferenceQuery, references: readonly ReferenceView[], note: string | null) {
  const lines = [
    `${references.length} ${patternLabel(q.pattern).toLowerCase()} reference${references.length === 1 ? "" : "s"} from real products${note ? ` (${note})` : ""}:`,
  ];
  for (const [i, r] of references.entries()) {
    lines.push(
      "",
      `${i + 1}. **${r.siteName}: ${r.title}** · ${[r.mode, r.specs.density, r.theme].filter(Boolean).join(" · ")}${r.relaxed ? " · relaxed" : ""}${r.companionRole === "dark-surface" ? " · dark-surface companion" : ""}`,
      `   Image: ${r.imageUrl}`,
      ...r.whyItWorks.map((w) => `   - ${w}`),
    );
    if (r.digest) lines.push(`   Specs: ${r.digest}`);
    if (r.components.length) {
      lines.push(
        `   Start from: ${r.components.map((c) => `${c.library}/${c.item}${c.installCmd ? ` (\`${c.installCmd}\`)` : ""}`).join("; ")}`,
      );
    }
    lines.push(`   Source: ${r.sourceUrl}`);
  }
  lines.push(
    "",
    USAGE,
    "Next: start from these specs, fetch matched components with `get_component_source` (or `find_teardown` for interactive parts; `find_sections` / `get_section` for landing sections), then verify the rendered screen with `check_design`.",
  );
  return lines.join("\n");
}

// ---------------------------------------------------------------------------------------------
// Registration

const READ_ONLY = { readOnlyHint: true, destructiveHint: false, idempotentHint: true } as const;
const NOT_CONFIGURED =
  "The Kesai database is not configured on this server (dbConfigured: false), so there are no references.";

function result(
  markdownText: string,
  data: Record<string, unknown>,
  configured: boolean,
  images: readonly LabeledInlineImage[] = [],
) {
  const payload = configured ? data : { ...data, dbConfigured: false, note: NOT_CONFIGURED };
  const text = configured ? markdownText : `${markdownText}\n\n> ${NOT_CONFIGURED}`;
  return {
    content: [
      { type: "text" as const, text },
      { type: "text" as const, text: JSON.stringify(payload) },
      ...inlineImageContent(images),
    ],
    structuredContent: payload,
  } satisfies CallToolResult;
}

function fail(message: string): CallToolResult {
  return { content: [{ type: "text", text: message }], isError: true };
}

const patternList = SCREEN_PATTERNS.join(", ");
const sectionKindList = SECTION_KINDS.join(", ");

export function registerReferences(
  server: McpServer,
  deps: { sites: SitesProvider; catalog: CatalogProvider; site: SiteConfig; fetch?: typeof fetch },
): void {
  const { sites: provider, catalog, site } = deps;

  server.registerTool(
    "find_references",
    {
      title: "Find design references",
      description: `Real shipped screens and curated landing-page sections for a screen pattern, picked to differ from each other (products, themes, density, type). Returns inline visual previews, image URLs, part crops, why-it-works notes, measured specs (type sizes, spacing, radius, accent count, palette) and matched installable components. Call before designing a screen. Patterns: ${patternList}.`,
      inputSchema: {
        pattern: z
          .string()
          .min(2)
          .max(40)
          .describe(
            "Screen pattern, e.g. `dashboard`, `landing`, `table`, `settings` (aliases accepted).",
          ),
        mode: z
          .enum(SCREEN_MODES)
          .optional()
          .describe("`platform` (app UI) or `website` (public pages)."),
        density: z.enum(SCREEN_DENSITIES).optional(),
        theme: z.enum(["light", "dark", "any"]).optional(),
        section: z
          .string()
          .min(2)
          .max(40)
          .optional()
          .describe(
            `Optional landing-page section kind (${sectionKindList}; aliases like \`feature-tabs\` or \`social-proof\` work) to pull curated website sections directly.`,
          ),
        query: z
          .string()
          .max(200)
          .optional()
          .describe(
            "Optional brief/technique keywords used to rank curated landing-page sections (e.g. `minimal mac app`, `code tabs`, `terminal`).",
          ),
        limit: z.number().int().min(1).max(MAX_LIMIT).default(DEFAULT_LIMIT),
        includeImages: z
          .boolean()
          .default(true)
          .describe(
            "Attach inline preview images for up to 3 returned references so you can inspect visual taste directly. Set false for text-only output.",
          ),
      },
      annotations: { title: "Find design references", ...READ_ONLY, openWorldHint: false },
    },
    async (args): Promise<CallToolResult> => {
      try {
        const pattern = resolvePattern(args.pattern);
        if (!pattern) {
          return fail(`Unknown pattern "${args.pattern}". Use one of: ${patternList}.`);
        }
        const section = args.section ? resolveSectionKind(args.section) : undefined;
        if (args.section && !section) {
          return fail(`Unknown section kind "${args.section}". Use one of: ${sectionKindList}.`);
        }
        if (section && (pattern !== "landing" || args.mode === "platform")) {
          return fail(
            '`section` only applies to `pattern: "landing"` (with `mode: "website"` or omitted). Call `find_sections({ kind })` directly for curated landing-page sections.',
          );
        }
        const q: ReferenceQuery = {
          pattern,
          mode: args.mode,
          density: args.density,
          theme: args.theme,
          section: section ?? undefined,
          query: args.query,
          limit: args.limit,
        };
        const { references, note, exactCount, imageTargets } = await findReferences(
          provider,
          catalog,
          site,
          q,
        );
        const images =
          args.includeImages && provider.configured
            ? await fetchInlineImages(imageTargets, { fetch: deps.fetch, maxCount: 3 })
            : [];
        const uxPattern = productScreenPatternFor(pattern) ?? pattern;
        const uxRules = uxRulesForPattern(
          uxPattern as Parameters<typeof uxRulesForPattern>[0],
          false,
        ).map((r) => ({ id: r.id, title: r.title, rule: r.rule, avoid: r.avoid }));
        const data = {
          references,
          exactCount,
          ...(uxRules.length ? { uxRules } : {}),
          ...(note ? { note } : {}),
          usage: USAGE,
        };
        const uxBlock = uxRules.length
          ? `\n\nUX interaction rules (${pattern}):\n${uxRules.map((u) => `- **${u.title}**: ${u.rule}`).join("\n")}`
          : "";
        return result(
          `${markdown(q, references, note)}${uxBlock}`,
          data,
          provider.configured,
          images,
        );
      } catch (error) {
        return fail(error instanceof Error ? error.message : "Unexpected error.");
      }
    },
  );

  server.registerResource(
    "references",
    new ResourceTemplate("kesai://references/{pattern}", {
      list: async () => {
        const all = await provider.listReferences();
        return {
          resources: SCREEN_PATTERNS.filter((p) => {
            if (all.some((r) => r.screen.patterns.includes(p))) return true;
            if (!provider.configured) return false;
            if (p === "landing") return true;
            const mapped = productScreenPatternFor(p);
            return Boolean(mapped && PRODUCT_SCREENS.some((s) => s.pattern === mapped));
          }).map((p) => ({
            uri: `kesai://references/${p}`,
            name: `${PATTERN_LABELS[p]} references`,
            mimeType: "application/json",
          })),
        };
      },
    }),
    {
      title: "Design references",
      description:
        "Diverse real-product references for one screen pattern (same as find_references).",
      mimeType: "application/json",
    },
    async (uri, vars) => {
      const raw = Array.isArray(vars.pattern) ? vars.pattern.join("/") : (vars.pattern ?? "");
      const pattern = resolvePattern(decodeURIComponent(raw));
      if (!pattern) {
        throw Object.assign(new Error(`Resource not found: ${uri.href}`), { code: -32002 });
      }
      const { references, note } = await findReferences(provider, catalog, site, {
        pattern,
        limit: MAX_LIMIT,
      });
      return {
        contents: [
          {
            uri: uri.href,
            mimeType: "application/json",
            text: JSON.stringify({ pattern, references, ...(note ? { note } : {}), usage: USAGE }),
          },
        ],
      };
    },
  );
}
