// find_references: whole screens of real products as design references, by screen pattern.
// Each reference is an approved screen from /sites with reviewed "why it works" notes, measured
// specs (type, spacing, radius, colours; each value says how it was obtained), and, once a person
// has approved them, the parts of it that install as working code and the catalog components
// matched to those. Results are picked to differ from each other on purpose: other products, other
// themes, densities, accents and type, not five takes on one house style.
//
// Registered from server.ts with one line, so other tools can be added there without conflicts.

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
import {
  hasTeardownPage,
  type PartRecord,
  partIsLegacy,
  type ReferenceRecord,
  type SitesProvider,
} from "./sites.ts";
import { isLocalRegistry } from "./teardowns/tools.ts";

export const REFERENCE_TOOL_NAMES = ["find_references"] as const;
export const REFERENCE_RESOURCE_URIS = ["kesai://references/{pattern}"] as const;

/** Appended to the server's connect-time instructions. */
export const REFERENCE_INSTRUCTIONS =
  "Before designing a screen (dashboard, table, settings, search, chat, pricing…), call find_references with its pattern: real shipped screens with why-they-work notes, measured specs and any parts of them you can install. Study them for structure and rhythm; never copy their screenshots, logos or brand.";

export const DEFAULT_LIMIT = 4;
export const MAX_LIMIT = 6;
/** Installable parts listed per reference; the rest are counted (find_teardown searches them). */
export const MAX_PARTS = 6;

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
    const looks = picked.map((p) => p.look);
    const best = left
      .map((c) => ({ c, score: c.relevance + (c.exact ? 10 : 0) - sameness(c.look, looks) }))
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

/** A part someone can install: a published kit, not one on a registry on this machine. */
const installs = (p: PartRecord): boolean =>
  Boolean(p.kit) && !partIsLegacy(p) && !isLocalRegistry(p.kit?.registryUrl ?? "");

async function referenceView(
  { record, exact, companionRole }: Picked,
  q: ReferenceQuery,
  catalog: CatalogProvider,
  site: SiteConfig,
  /** Products an earlier reference already listed every part of. */
  listed: ReadonlySet<string>,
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

  // What installs: this screen's parts, then the product's others (a second screen of the same
  // product doesn't repeat them).
  const installable = [...parts, ...(listed.has(owner.slug) ? [] : record.kitsElsewhere)].filter(
    installs,
  );
  const kits = installable.slice(0, MAX_PARTS).flatMap((p) => {
    if (!p.kit) return [];
    return [
      {
        part: `${p.screenSlug}/${p.slug}`,
        label: p.label,
        type: p.componentType,
        ...(p.summary && p.screenSlug === screen.slug ? { summary: p.summary } : {}),
        installCmd: p.kit.installCmd,
        licence: p.kit.licence,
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
    ...(kits.length ? { parts: kits } : {}),
    ...(installable.length > kits.length ? { moreParts: installable.length - kits.length } : {}),
    components,
    sourceUrl: screen.sourceUrl,
    ...(builtWith.length ? { builtWith } : {}),
    ...(hasTeardownPage(record)
      ? { kesaiUrl: `${site.siteUrl.replace(/\/+$/, "")}/sites/${encodeURIComponent(owner.slug)}` }
      : {}),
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
      `Only ${available} exact ${q.pattern} reference${available === 1 ? " exists" : "s exist"} (<3); treat specs as a loose signal rather than a template (check_design skips reference spec-drift below 3 exact matches).`,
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

export async function findReferences(
  provider: SitesProvider,
  catalog: CatalogProvider,
  site: SiteConfig,
  q: ReferenceQuery,
): Promise<{
  references: ReferenceView[];
  note: string | null;
  exactCount: number;
  /** Some product has a part to install, listed here or not. */
  partsExist: boolean;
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
      partsExist: all.some((r) => [...r.parts, ...r.kitsElsewhere].some(installs)),
      imageTargets: chosen.map(({ s }) => ({
        label: `${s.site.name}: ${s.name} (\`${s.slug}\`)`,
        allowedOrigin: site.siteUrl,
        paths: [s.card, s.image],
      })),
    };
  }
  const picked = pickReferences(all, q);
  const references = await Promise.all(
    picked.map((p, i) =>
      referenceView(
        p,
        q,
        catalog,
        site,
        new Set(picked.slice(0, i).map((x) => x.record.site.slug)),
      ),
    ),
  );
  const covered = SCREEN_PATTERNS.filter((p) => all.some((r) => r.screen.patterns.includes(p)));
  const imageTargets: InlineImageTarget[] = references
    .filter((r) => typeof r.imageUrl === "string" && r.imageUrl.length > 0)
    .map((r) => ({
      label: `${r.siteName}: ${r.title} (\`${r.site}/${r.screen}\`)`,
      allowedOrigin: site.previewOrigin,
      paths: [r.imageUrl as string],
    }));
  return {
    references,
    note: noteFor(q, picked, available, covered),
    exactCount: available,
    partsExist: all.some((r) => [...r.parts, ...r.kitsElsewhere].some(installs)),
    imageTargets,
  };
}

/** What to do with these references: names a tool only when it has something to give. */
function nextSteps(references: readonly ReferenceView[], partsExist: boolean): string {
  return [
    "Next:",
    references.length ? "Start from these specs." : null,
    references.some((r) => r.parts?.length)
      ? "Install the parts the brief needs instead of writing them (`get_build_kit` has the wiring); `find_teardown` searches the parts of every product."
      : partsExist
        ? "`find_teardown` searches the working parts of real products you can install."
        : null,
    references.some((r) => r.components.length)
      ? "Fetch a matched component with `get_component_source`."
      : "Pick components with `compare_components`.",
    "Then check the rendered screen with `check_design`.",
  ]
    .filter((s) => s !== null)
    .join(" ");
}

function markdown(
  q: ReferenceQuery,
  references: readonly ReferenceView[],
  note: string | null,
  partsExist: boolean,
) {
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
    if (r.parts?.length) {
      lines.push(
        `   Install from ${r.siteName} (\`site: "${r.site}"\`):`,
        ...r.parts.map(
          (p) =>
            `   - ${p.label} (\`${p.part}\`, ${p.type}, ${p.licence}): \`${p.installCmd}\`${p.summary ? `. ${p.summary}` : ""}`,
        ),
        ...(r.moreParts
          ? [`   - ${r.moreParts} more: \`find_teardown\` with what you need and "${r.siteName}"`]
          : []),
      );
    }
    if (r.components.length) {
      lines.push(
        `   Start from: ${r.components.map((c) => `${c.library}/${c.item}${c.installCmd ? ` (\`${c.installCmd}\`)` : ""}`).join("; ")}`,
      );
    }
    lines.push(`   Source: ${r.sourceUrl}`);
  }
  lines.push("", USAGE, nextSteps(references, partsExist));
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
      description: `Real shipped screens and curated landing-page sections for a screen pattern, picked to differ from each other (products, themes, density, type). Each has an inline preview, an image URL, why-it-works notes and measured specs (type sizes, spacing, radius, accent count, palette). Where a product's parts are open it also has \`parts\`, which install as working code, with their crops and matched catalog components. Call before designing a screen. Patterns: ${patternList}.`,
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
        const { references, note, exactCount, partsExist, imageTargets } = await findReferences(
          provider,
          catalog,
          site,
          q,
        );
        const images =
          args.includeImages && provider.configured
            ? await fetchInlineImages(imageTargets, { fetch: deps.fetch, maxCount: 3 })
            : [];
        const data = { references, exactCount, ...(note ? { note } : {}), usage: USAGE };
        return result(markdown(q, references, note, partsExist), data, provider.configured, images);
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
          resources: SCREEN_PATTERNS.filter(
            (p) =>
              all.some((r) => r.screen.patterns.includes(p)) ||
              (p === "landing" && provider.configured),
          ).map((p) => ({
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
