// Sites reads (`app.sites`, `app.site_screens`, `app.site_parts`). Kept apart from the catalog:
// every function catches its own failure, so a database without the sites tables yet (before
// `bun run db:migrate` has run) only empties /sites and never breaks another page.
import { type CompareEntry, typeLabel } from "@cc/core";
import {
  type BuiltWithClaim,
  type BuiltWithTag,
  isLegacyPart,
  liveMatches,
  type PartBox,
  type PartCrop,
  type PartMatch,
  type PartReview,
  type ScreenPattern,
  type ScreenSpecs,
  type SiteLogo,
  siteCategoryLabel,
} from "@cc/core/sites";
import {
  and,
  asc,
  type Database,
  eq,
  ilike,
  inArray,
  isNotNull,
  libraries,
  or,
  previews,
  siteParts,
  siteScreens,
  sites,
  sql,
} from "@cc/db";
import { openThumbPath, previewAsset, toEntry } from "./catalog.server.ts";
import { isDbConfigured, withDb } from "./db.server.ts";
import { LOCAL_ON, localDesignMd, localGallery, localSitePage } from "./sites.local.ts";
import { sitePath } from "./sites.ts";
import {
  deepOf,
  gradesOf,
  kitPreviewOf,
  kitRendersOf,
  type PartKit,
  shownGrade,
  stateViews,
  type TeardownPart,
  type TeardownSite,
  type TeardownSummary,
  teardownSite,
} from "./teardown.ts";
import { TtlCache } from "./ttl-cache.ts";

const SITES_TTL_MS = 60 * 60_000;
const SITES_SITEMAP_TTL_MS = 60 * 60_000;

const sitesGalleryCache = new TtlCache<SitesGallery>({
  ttlMs: SITES_TTL_MS,
  maxEntries: 2,
  shouldCache: (v) => v.sites.length > 0 || v.parts.length > 0,
});
const sitePageCache = new TtlCache<SitePage | null>({
  ttlMs: SITES_TTL_MS,
  maxEntries: 32,
  shouldCache: (v) => v !== null,
});
const seenInCache = new TtlCache<SeenInPart[]>({
  ttlMs: SITES_TTL_MS,
  maxEntries: 64,
});
const teardownCountCache = new TtlCache<number>({
  ttlMs: SITES_TTL_MS,
  maxEntries: 1,
  shouldCache: (n) => n > 0,
});
const sitesSitemapCache = new TtlCache<{ path: string; lastmod: string | null }[]>({
  ttlMs: SITES_SITEMAP_TTL_MS,
  maxEntries: 2,
  shouldCache: (v) => v.length > 0,
});

// ---------------------------------------------------------------------------------------------
// Shapes (JSON-serialisable)

/** A part cut out of its screenshot (absolute URLs on the preview origin). */
export interface CropView {
  light: string;
  dark: string | null;
  width: number;
  height: number;
  tone: { light: string; dark: string | null };
}

/** A product's icon (absolute URL) and whether it needs a tile on one theme. */
export interface LogoView {
  url: string;
  tone: "dark" | "light" | null;
}

/** Where the component sits in a card image, as fractions of the card (x, y, width, height). */
export interface CardBox {
  x: number;
  y: number;
  w: number;
  h: number;
}

/**
 * A live preview plus its 16:10 card images (framed for cards, unlike the stage thumbnails).
 * `cardBox` (measured per theme) lets a pane align the component itself, not the page around it;
 * the catalog doesn't store it yet, so only entries that carry it get that alignment.
 */
export type MatchEntry = CompareEntry & {
  card: { light: string; dark: string };
  cardBox?: { light: CardBox; dark: CardBox };
};

/** One real part paired with its closest live component: the unit of the gallery. */
export interface GalleryPart {
  site: string;
  siteName: string;
  siteLogo: LogoView | null;
  /** `<screen>/<part>` */
  key: string;
  label: string;
  type: string;
  typeLabel: string;
  crop: CropView;
  match: MatchEntry | null;
  /** How the product builds it (the v1 claim), for "How real products build it". */
  builtWith: BuiltWithClaim | null;
  /** Teardown facts (v2 only): grade of `match`, pinned source and the product's licence. */
  teardown: TeardownSummary | null;
}

export interface SiteSummary {
  slug: string;
  name: string;
  url: string;
  category: string;
  categoryLabel: string;
  summary: string;
  ossAlternativeTo: string | null;
  partCount: number;
  logo: LogoView | null;
  /** The part that represents the site (curated `hero`, else its first approved part). */
  hero: GalleryPart | null;
  /** Screen patterns of its approved reference screens (gallery filter). */
  patterns: string[];
  /** v2 teardown facts; null for sites captured before teardowns. */
  teardown: TeardownSite | null;
  /** The parts to show on the index, best first (teardowns show several, v1 sites their hero). */
  showcase: GalleryPart[];
  /** Captured states across all parts (0 for v1 sites). */
  stateCount: number;
}

export interface SitesGallery {
  sites: SiteSummary[];
  /** Every approved part with a crop, for browsing by component type. */
  parts: GalleryPart[];
}

export interface ScreenView {
  slug: string;
  title: string;
  imageLight: string;
  imageDark: string | null;
  imagePhone: string | null;
  thumb: string;
  width: number;
  height: number;
  phoneWidth: number | null;
  phoneHeight: number | null;
  capturedAt: string;
  /** Public sites: the page. Self-hosted: the repo tree at the captured commit. */
  sourceUrl: string;
  /** Self-hosted only: the app route captured (`/objects/companies`). */
  route: string | null;
  patterns: string[];
  mode: string | null;
  density: string | null;
  /** Reviewed "why it works" notes; empty unless the screen is an approved reference. */
  why: string[];
  /** Measured specs, shown with the notes (approved references only). */
  specs: ScreenSpecs | null;
}

export interface PartView {
  /** `<screen>/<part>`: the `?part=` deep link. */
  key: string;
  screen: string;
  slug: string;
  label: string;
  type: string;
  typeLabel: string;
  box: PartBox;
  boxPhone: PartBox | null;
  crop: CropView | null;
  builtWith: BuiltWithClaim | null;
  /** Technical notes from the capture (role, structure); How it's built shows them. */
  notes: string | null;
  /** One plain sentence on what the part is, for the part line (B's `partSummarySchema`). */
  summary: string | null;
  /** Up to three closest live previews of the same type, best first. */
  matches: MatchEntry[];
  /** v2 teardown of this part; null for parts captured before teardowns. */
  teardown: TeardownPart | null;
}

export interface SitePage {
  site: {
    slug: string;
    name: string;
    url: string;
    category: string;
    categoryLabel: string;
    summary: string;
    ossAlternativeTo: string | null;
    builtWith: BuiltWithClaim[];
    captureMethod: string;
    hero: string | null;
    logo: LogoView | null;
    teardown: TeardownSite | null;
    /** A DESIGN.md generated from the product's source exists (served at `<site>/design.md`). */
    designMd: boolean;
  };
  screens: ScreenView[];
  parts: PartView[];
  /** Other sites for the "More sites" row. */
  more: SiteSummary[];
}

export interface SeenInPart extends GalleryPart {
  url: string;
}

async function safe<T>(label: string, fallback: T, fn: (db: Database) => Promise<T>): Promise<T> {
  try {
    return (await withDb(fn)) ?? fallback;
  } catch (error) {
    console.error(`[sites] ${label} failed`, error);
    return fallback;
  }
}

/** Resolves a stored image key to an absolute URL ("" when it can't be served). */
export type AssetUrl = (key: string | null | undefined) => string;

export type SiteRow = typeof sites.$inferSelect;
export type ScreenRow = typeof siteScreens.$inferSelect;
export type PartRow = typeof siteParts.$inferSelect;

/** An approved part with the screen and site facts the gallery shows next to it. */
export interface GalleryPartRow {
  part: PartRow;
  screen: string;
  siteName: string;
  siteLogo: SiteRow["logo"];
  captureMethod: string;
  licence: string | null;
  repo: string | null;
  version: SiteRow["version"];
  seed: SiteRow["seed"];
  gate: SiteRow["gate"];
}

function claimOf(p: PartRow): BuiltWithClaim | null {
  if (!p.builtWith || !p.builtWithName) return null;
  return {
    name: p.builtWithName,
    tag: p.builtWith as BuiltWithTag,
    url: p.builtWithUrl,
    note: p.builtWithNote,
  };
}

function logoOf(logo: SiteLogo | null | undefined, asset: AssetUrl): LogoView | null {
  const url = logo ? asset(logo.key) : "";
  return logo && url ? { url, tone: logo.tone } : null;
}

function cropOf(crop: PartCrop | null | undefined, asset: AssetUrl): CropView | null {
  if (!crop) return null;
  const light = asset(crop.light);
  if (!light) return null;
  return {
    light,
    dark: asset(crop.dark) || null,
    width: crop.width,
    height: crop.height,
    tone: crop.tone,
  };
}

/**
 * Catalogue entries for these preview ids from the database, or null when no database is
 * configured. Local dev uses this so a local bundle matches against the real catalogue.
 */
/**
 * Previews by id from the database catalogue: null when there's no database or it can't be read
 * (callers fall back), an empty map when it's reachable and has none of these ids.
 */
export async function catalogEntries(
  ids: readonly string[],
): Promise<Map<string, MatchEntry> | null> {
  if (!isDbConfigured()) return null;
  return safe<Map<string, MatchEntry> | null>("catalogEntries", null, (db) => entries(db, ids));
}

/** Previews by id as compare entries with card images (gone or archived ones dropped). */
async function entries(db: Database, ids: readonly string[]): Promise<Map<string, MatchEntry>> {
  if (!ids.length) return new Map();
  const rows = await db
    .select({ preview: previews, library: libraries })
    .from(previews)
    .leftJoin(libraries, eq(previews.librarySlug, libraries.slug))
    .where(inArray(previews.id, [...ids]));
  return new Map(
    rows
      .filter((r) => !r.library?.archived)
      .map((r): [string, MatchEntry] => {
        const e = toEntry(r.preview, r.library);
        const p = r.preview;
        const light = previewAsset(openThumbPath(p.cardLight, p.autoOpen, "light", true));
        const dark = previewAsset(openThumbPath(p.cardDark, p.autoOpen, "dark", true));
        return [
          p.id,
          {
            ...e,
            card: { light: light || e.thumbs.light, dark: dark || light || e.thumbs.dark },
          },
        ];
      }),
  );
}

/** Every match id the rows mention, to load their previews in one query. */
export function matchIds(parts: readonly PartRow[]): string[] {
  return [...new Set(parts.flatMap((p) => (p.matches ?? []).map((m) => m.id)))];
}

/** A part's teardown, when it was traced to source; matches keep the live (graded-first) order. */
function teardownOf(
  part: PartRow,
  live: (id: string) => boolean,
  asset: AssetUrl,
): TeardownPart | null {
  if (!part.source) return null;
  const review = part.review as PartReview | string | null;
  const states = stateViews(part.states ?? [], asset, cropOf(part.crop, asset));
  return {
    source: part.source,
    kit: part.kit ?? null,
    preview: kitPreviewOf(part.kit, (key) => asset(key)),
    verification: part.verification ?? null,
    kitRenders: part.kit ? kitRendersOf(part.verification?.renders ?? [], states, asset) : [],
    states,
    a11y: part.a11y ?? null,
    grades: gradesOf(liveMatches(part.matches ?? [], live)),
    noMatch: part.noMatch ?? null,
    review: typeof review === "string" ? { note: review } : review,
    gate: part.gate ?? null,
    deep: deepOf(part.deep, part.a11y?.screenReader, (key) => asset(key)),
  };
}

/**
 * A public capture without source, states or a11y (B's stored flag; older bundles fall back to the
 * same rule). Earlier captures are not teardowns and are never served.
 */
function legacyOf(part: PartRow): boolean {
  return typeof part.legacy === "boolean" ? part.legacy : isLegacyPart(part);
}

function kitOf(part: PartRow): Pick<PartKit, "kind" | "licence"> | null {
  const kit = part.kit;
  return kit ? { kind: kit.kind, licence: kit.licence } : null;
}

function summaryOf(
  part: PartRow,
  site: TeardownSite | null,
  live: (id: string) => boolean,
): TeardownSummary | null {
  if (!site || !part.source) return null;
  const kept = liveMatches(part.matches ?? [], live);
  const top = kept[0];
  const checks = part.a11y?.keyboard ?? [];
  return {
    grade: top?.grade ? shownGrade(top.grade, top.diff) : null,
    source: part.source,
    licence: site.licence,
    copy: site.copy,
    version: site.version.tag,
    states: part.states?.length ?? 0,
    keyboard: checks.length
      ? { pass: checks.filter((c) => c.pass).length, total: checks.length }
      : null,
    graded: kept.filter((m) => m.grade && m.diff).length,
    kit: kitOf(part),
  };
}

function bestMatch(
  matches: readonly PartMatch[] | null,
  byId: ReadonlyMap<string, MatchEntry>,
): MatchEntry | null {
  const [top] = liveMatches(matches ?? [], (id) => byId.has(id), 1);
  return top ? (byId.get(top.id) ?? null) : null;
}

/** Gallery parts (with crops) from their rows, each with its best match. */
export function galleryPartsOf(
  rows: readonly GalleryPartRow[],
  byId: ReadonlyMap<string, MatchEntry>,
  asset: AssetUrl,
): GalleryPart[] {
  const live = (id: string) => byId.has(id);
  return rows.flatMap(({ part, screen, siteName, siteLogo, ...site }) => {
    const crop = cropOf(part.crop, asset);
    if (!crop || legacyOf(part)) return [];
    return [
      {
        site: part.siteSlug,
        siteName,
        siteLogo: logoOf(siteLogo, asset),
        key: `${screen}/${part.slug}`,
        label: part.label,
        type: part.componentType,
        typeLabel: typeLabel(part.componentType),
        crop,
        match: bestMatch(part.matches, byId),
        builtWith: claimOf(part),
        teardown: summaryOf(part, teardownSite(site), live),
      },
    ];
  });
}

/** Approved parts (with crops) of live sites, optionally of one type, each with its best match. */
async function galleryParts(db: Database, type?: string, limit = 200): Promise<GalleryPart[]> {
  const rows = await db
    .select({
      part: siteParts,
      screen: siteScreens.slug,
      siteName: sites.name,
      siteLogo: sites.logo,
      captureMethod: sites.captureMethod,
      licence: sites.licence,
      repo: sites.repo,
      version: sites.version,
      seed: sites.seed,
      gate: sites.gate,
    })
    .from(siteParts)
    .innerJoin(siteScreens, eq(siteParts.screenId, siteScreens.id))
    .innerJoin(sites, eq(siteParts.siteSlug, sites.slug))
    .where(
      and(
        eq(siteParts.status, "approved"),
        eq(siteParts.legacy, false),
        eq(sites.archived, false),
        type ? eq(siteParts.componentType, type) : undefined,
      ),
    )
    .orderBy(asc(sites.position), asc(siteScreens.position), asc(siteParts.position))
    .limit(limit);
  const byId = await entries(db, matchIds(rows.map((r) => r.part)));
  return galleryPartsOf(rows, byId, previewAsset);
}

/** Site summaries for the index, from the site rows and their gallery parts. */
export function galleryOf(
  siteRows: readonly SiteRow[],
  parts: GalleryPart[],
  screenRows: readonly Pick<ScreenRow, "siteSlug" | "patterns" | "referenceStatus">[],
  stateCounts: ReadonlyMap<string, number>,
  asset: AssetUrl,
): SitesGallery {
  const patternsOf = (slug: string) => [
    ...new Set(
      screenRows
        .filter((r) => r.siteSlug === slug && r.referenceStatus === "approved")
        .flatMap((r) => r.patterns ?? []),
    ),
  ];
  const summaries = siteRows.flatMap((s): SiteSummary[] => {
    const own = parts.filter((p) => p.site === s.slug);
    if (!own.length) return [];
    const hero = own.find((p) => `${s.slug}/${p.key}` === s.hero) ?? own[0] ?? null;
    const teardown = teardownSite(s);
    return [
      {
        slug: s.slug,
        name: s.name,
        url: s.url,
        category: s.category,
        categoryLabel: siteCategoryLabel(s.category),
        summary: s.summary,
        ossAlternativeTo: s.ossAlternativeTo,
        partCount: own.length,
        logo: logoOf(s.logo, asset),
        hero,
        patterns: patternsOf(s.slug),
        teardown,
        showcase: teardown ? own.filter((p) => p.teardown).slice(0, 6) : hero ? [hero] : [],
        stateCount: stateCounts.get(s.slug) ?? 0,
      },
    ];
  });
  return { sites: summaries, parts };
}

async function gallery(db: Database): Promise<SitesGallery> {
  const [siteRows, parts, refs, states] = await Promise.all([
    db
      .select()
      .from(sites)
      .where(and(eq(sites.archived, false), eq(sites.legacy, false)))
      .orderBy(asc(sites.position), asc(sites.name)),
    galleryParts(db),
    db
      .select({
        siteSlug: siteScreens.siteSlug,
        patterns: siteScreens.patterns,
        referenceStatus: siteScreens.referenceStatus,
      })
      .from(siteScreens)
      .where(eq(siteScreens.referenceStatus, "approved")),
    db
      .select({
        site: siteParts.siteSlug,
        n: sql<number>`coalesce(sum(jsonb_array_length(${siteParts.states})), 0)::int`,
      })
      .from(siteParts)
      .where(eq(siteParts.status, "approved"))
      .groupBy(siteParts.siteSlug),
  ]);
  const stateCounts = new Map(states.map((r) => [r.site, r.n] as const));
  return galleryOf(siteRows, parts, refs, stateCounts, previewAsset);
}

export async function listSites(): Promise<SitesGallery> {
  const live = isDbConfigured()
    ? await sitesGalleryCache.getOrLoad("gallery", () =>
        safe("listSites", { sites: [], parts: [] }, (db) => gallery(db)),
      )
    : { sites: [], parts: [] };
  if (!LOCAL_ON) return live;
  // Dev: add the local bundle's sites the database doesn't have (or all of them, without one).
  const local = await localGallery();
  const have = new Set(live.sites.map((s) => s.slug));
  return {
    sites: [...live.sites, ...local.sites.filter((s) => !have.has(s.slug))],
    parts: [...live.parts, ...local.parts.filter((p) => !have.has(p.site))],
  };
}

/** Products with at least one published part: every page's menus link Teardowns only then. */
export async function countTeardowns(): Promise<number> {
  const live = isDbConfigured()
    ? await teardownCountCache.getOrLoad("count", () =>
        safe("countTeardowns", 0, async (db) => {
          const [row] = await db
            .select({ n: sql<number>`count(distinct ${siteParts.siteSlug})::int` })
            .from(siteParts)
            .innerJoin(sites, eq(siteParts.siteSlug, sites.slug))
            .where(
              and(
                eq(siteParts.status, "approved"),
                eq(siteParts.legacy, false),
                isNotNull(siteParts.crop),
                eq(sites.archived, false),
                eq(sites.legacy, false),
              ),
            );
          return row?.n ?? 0;
        }),
      )
    : 0;
  return LOCAL_ON ? Math.max(live, (await localGallery()).sites.length) : live;
}

/** The site's generated DESIGN.md (markdown), from the database or, in dev, the local bundle. */
export async function getSiteDesignMd(slug: string): Promise<string | null> {
  const fromDb = isDbConfigured()
    ? await safe("getSiteDesignMd", null, async (db) => {
        const [row] = await db
          .select({ designMd: sites.designMd })
          .from(sites)
          .where(and(eq(sites.slug, slug), eq(sites.archived, false), eq(sites.legacy, false)))
          .limit(1);
        return row?.designMd ?? null;
      })
    : null;
  return fromDb ?? (LOCAL_ON ? localDesignMd(slug) : null);
}

export async function getSitePage(slug: string): Promise<SitePage | null> {
  const page = isDbConfigured() ? await getLiveSitePage(slug) : null;
  return page ?? (LOCAL_ON ? localSitePage(slug) : null);
}

/** One site's page from its rows: screens in order, parts with their matches and teardowns. */
export function sitePageOf(
  site: SiteRow,
  screenRows: readonly (ScreenRow & { route?: string | null })[],
  partRows: readonly { part: PartRow; screen: string }[],
  byId: ReadonlyMap<string, MatchEntry>,
  more: SiteSummary[],
  asset: AssetUrl,
): SitePage | null {
  const live = (id: string) => byId.has(id);
  // Earlier captures are never served: a site of only those is not found.
  const kept = partRows.filter(({ part }) => !legacyOf(part));
  const shown = new Set(kept.map((r) => r.screen));
  const screensShown = screenRows.filter((s) => shown.has(s.slug));
  if (!kept.length || !screensShown.length) return null;
  const parts: PartView[] = kept.map(({ part, screen }) => ({
    key: `${screen}/${part.slug}`,
    screen,
    slug: part.slug,
    label: part.label,
    type: part.componentType,
    typeLabel: typeLabel(part.componentType),
    box: part.box,
    boxPhone: part.boxPhone ?? null,
    crop: cropOf(part.crop, asset),
    builtWith: claimOf(part),
    notes: part.notes,
    summary: part.summary ?? null,
    matches: liveMatches(part.matches ?? [], live).flatMap((m) => {
      const e = byId.get(m.id);
      return e ? [e] : [];
    }),
    teardown: teardownOf(part, live, asset),
  }));
  return {
    site: {
      slug: site.slug,
      name: site.name,
      url: site.url,
      category: site.category,
      categoryLabel: siteCategoryLabel(site.category),
      summary: site.summary,
      ossAlternativeTo: site.ossAlternativeTo,
      builtWith: site.builtWith ?? [],
      captureMethod: site.captureMethod,
      hero: site.hero,
      designMd: Boolean(site.designMd),
      logo: logoOf(site.logo, asset),
      teardown: teardownSite(site),
    },
    screens: screensShown.map((s) => ({
      slug: s.slug,
      title: s.title,
      imageLight: asset(s.imageLight),
      imageDark: asset(s.imageDark) || null,
      imagePhone: asset(s.imagePhone) || null,
      thumb: asset(s.thumb),
      width: s.width,
      height: s.height,
      phoneWidth: s.phoneWidth,
      phoneHeight: s.phoneHeight,
      capturedAt: s.capturedAt.toISOString(),
      sourceUrl: s.sourceUrl,
      route: s.route ?? null,
      patterns: s.patterns ?? [],
      mode: s.mode ?? null,
      density: s.density ?? null,
      why: s.referenceStatus === "approved" ? (s.why ?? []) : [],
      specs: s.referenceStatus === "approved" ? (s.specs ?? null) : null,
    })),
    parts,
    more,
  };
}

function getLiveSitePage(slug: string): Promise<SitePage | null> {
  return sitePageCache.getOrLoad(slug, () =>
    safe("getSitePage", null, async (db) => {
      const [site] = await db
        .select()
        .from(sites)
        .where(and(eq(sites.slug, slug), eq(sites.archived, false), eq(sites.legacy, false)))
        .limit(1);
      if (!site) return null;
      const [screenRows, partRows] = await Promise.all([
        db
          .select()
          .from(siteScreens)
          .where(eq(siteScreens.siteSlug, slug))
          .orderBy(asc(siteScreens.position)),
        db
          .select({ part: siteParts, screen: siteScreens.slug })
          .from(siteParts)
          .innerJoin(siteScreens, eq(siteParts.screenId, siteScreens.id))
          .where(and(eq(siteParts.siteSlug, slug), eq(siteParts.status, "approved")))
          .orderBy(asc(siteScreens.position), asc(siteParts.position)),
      ]);
      const byId = await entries(db, matchIds(partRows.map((r) => r.part)));
      const others = (await gallery(db)).sites.filter((o) => o.slug !== slug);
      return sitePageOf(site, screenRows, partRows, byId, others, previewAsset);
    }),
  );
}

/** An approved reference screen, as `find_references` serves it to agents (for /design). */
export interface DesignReference {
  /** `site/screen`: the id agents pass to `check_design({ references })`. */
  id: string;
  site: { slug: string; name: string; logo: LogoView | null };
  /** The site has a teardown page on /sites (earlier captures only feed references). */
  teardown: boolean;
  title: string;
  image: string;
  imageDark: string | null;
  width: number;
  height: number;
  why: string[];
  specs: ScreenSpecs | null;
  mode: string | null;
  density: string | null;
  sourceUrl: string;
  capturedAt: string;
}

/**
 * Approved reference screens for each pattern, one per product, screens whose main pattern is the
 * requested one first (the same records `find_references` serves). Empty without a database.
 */
export function getDesignReferences(
  patterns: readonly ScreenPattern[],
  perPattern = 3,
): Promise<{ byPattern: Record<string, DesignReference[]>; total: number }> {
  const empty = {
    byPattern: Object.fromEntries(patterns.map((p) => [p, [] as DesignReference[]])),
    total: 0,
  };
  return safe("getDesignReferences", empty, async (db) => {
    const rows = await db
      .select({ screen: siteScreens, site: sites })
      .from(siteScreens)
      .innerJoin(sites, eq(siteScreens.siteSlug, sites.slug))
      .where(and(eq(siteScreens.referenceStatus, "approved"), eq(sites.archived, false)))
      .orderBy(asc(sites.position), asc(sites.name), asc(siteScreens.position));
    const out: Record<string, DesignReference[]> = {};
    for (const pattern of patterns) {
      const hits = rows
        .filter(
          (r) => (r.screen.patterns ?? []).includes(pattern) && previewAsset(r.screen.imageLight),
        )
        .sort(
          (a, b) =>
            Number((b.screen.patterns ?? [])[0] === pattern) -
            Number((a.screen.patterns ?? [])[0] === pattern),
        );
      const seen = new Set<string>();
      out[pattern] = hits
        .filter((r) => !seen.has(r.site.slug) && seen.add(r.site.slug))
        .slice(0, perPattern)
        .map(({ screen: s, site }) => ({
          id: `${site.slug}/${s.slug}`,
          site: { slug: site.slug, name: site.name, logo: logoOf(site.logo, previewAsset) },
          teardown: !site.legacy,
          title: s.title,
          image: previewAsset(s.imageLight),
          imageDark: previewAsset(s.imageDark) || null,
          width: s.width,
          height: s.height,
          why: s.why ?? [],
          specs: s.specs ?? null,
          mode: s.mode ?? null,
          density: s.density ?? null,
          sourceUrl: s.sourceUrl,
          capturedAt: s.capturedAt.toISOString(),
        }));
    }
    return { byPattern: out, total: rows.length };
  });
}

/** Approved parts of one component type, for the "Seen in" strip on /compare/$type. */
export async function getSeenIn(type: string, limit = 8): Promise<SeenInPart[]> {
  const live = isDbConfigured()
    ? await seenInCache.getOrLoad(`${type}:${limit}`, () =>
        safe("getSeenIn", [], async (db) =>
          (await galleryParts(db, type, limit)).map((p) => ({
            ...p,
            url: sitePath(p.site, p.key),
          })),
        ),
      )
    : [];
  if (!LOCAL_ON) return live;
  const have = new Set(live.map((p) => p.site));
  const local = (await localGallery()).parts
    .filter((p) => p.type === type && !have.has(p.site))
    .map((p) => ({ ...p, url: sitePath(p.site, p.key) }));
  return [...live, ...local].slice(0, limit);
}

export interface SiteSearchHit {
  id: string;
  title: string;
  sub: string;
  url: string;
  logo: LogoView | null;
}

/** Sites and their parts matching a term (⌘K, /search, /api/search). */
export function searchSites(term: string, limit = 6): Promise<SiteSearchHit[]> {
  const q = term.trim().slice(0, 64);
  if (!q) return Promise.resolve([]);
  const literal = (t: string) => t.replace(/[\\%_]/g, (c) => `\\${c}`);
  const pattern = `%${literal(q)}%`;
  // "date picker" should find parts of type `date-picker`.
  const typePattern = `%${literal(q.toLowerCase().replace(/\s+/g, "-"))}%`;
  return safe("searchSites", [], async (db) => {
    const [siteRows, partRows] = await Promise.all([
      db
        .select()
        .from(sites)
        .where(
          and(
            eq(sites.archived, false),
            eq(sites.legacy, false),
            or(
              ilike(sites.name, pattern),
              ilike(sites.slug, pattern),
              ilike(sites.category, pattern),
              ilike(sites.ossAlternativeTo, pattern),
            ),
          ),
        )
        .orderBy(asc(sites.position))
        .limit(limit),
      db
        .select({
          part: siteParts,
          screen: siteScreens.slug,
          siteName: sites.name,
          siteLogo: sites.logo,
        })
        .from(siteParts)
        .innerJoin(siteScreens, eq(siteParts.screenId, siteScreens.id))
        .innerJoin(sites, eq(siteParts.siteSlug, sites.slug))
        .where(
          and(
            eq(siteParts.status, "approved"),
            eq(siteParts.legacy, false),
            eq(sites.archived, false),
            or(
              ilike(siteParts.label, pattern),
              ilike(siteParts.componentType, typePattern),
              ilike(sites.name, pattern),
            ),
          ),
        )
        .orderBy(asc(sites.position), asc(siteParts.position))
        .limit(limit),
    ]);
    return [
      ...siteRows.map((s) => ({
        id: `site:${s.slug}`,
        title: s.name,
        sub: s.ossAlternativeTo
          ? `UI teardown, open-source alternative to ${s.ossAlternativeTo}`
          : `UI teardown, ${siteCategoryLabel(s.category).toLowerCase()}`,
        url: sitePath(s.slug),
        logo: logoOf(s.logo, previewAsset),
      })),
      ...partRows.map(({ part, screen, siteName, siteLogo }) => ({
        id: `site:${part.id}`,
        title: `${siteName}: ${part.label}`,
        sub: `${typeLabel(part.componentType)} in a real product`,
        url: sitePath(part.siteSlug, `${screen}/${part.slug}`),
        logo: logoOf(siteLogo, previewAsset),
      })),
    ].slice(0, limit);
  });
}

export function getSitesSitemapEntries(): Promise<{ path: string; lastmod: string | null }[]> {
  if (!isDbConfigured()) return Promise.resolve([]);
  return sitesSitemapCache.getOrLoad("sites-sitemap", () =>
    safe("getSitesSitemapEntries", [], async (db) => {
      const rows = await db
        .select({ slug: sites.slug, updatedAt: sites.updatedAt })
        .from(sites)
        .where(and(eq(sites.archived, false), eq(sites.legacy, false)));
      return rows.map((r) => ({ path: sitePath(r.slug), lastmod: r.updatedAt.toISOString() }));
    }),
  );
}
