// Catalog reads from Supabase Postgres (`app` schema) via `readCatalogue()`. With no DATABASE_URL /
// HYPERDRIVE binding (local dev, CI, previews) they return empty data; a failing query throws.
import { buildPreviewUrl } from "@cc/config";
import {
  ADAPTER_LABELS,
  type Adapter,
  type CompareEntry,
  classifyType,
  compareTier,
  displayTitle,
  distinctTitles,
  humanizeSlug,
  ICON_PACK_LIBRARIES,
  isCompareExcluded,
  isIconPackLibrary,
  isLightOnly,
  isStandaloneIconItem,
  isStylizedLibrary,
  LEAD_TYPES,
  licenceLabel,
  MIN_STAGE,
  type PreviewFacts,
  shownBox,
  showsComponent,
  stripEmoji,
  typeLabel,
} from "@cc/core";
import {
  and,
  asc,
  comparablePreview,
  compareSets,
  count,
  type Database,
  desc,
  eq,
  ilike,
  inArray,
  isNotNull,
  items,
  type Library,
  libraries,
  ne,
  not,
  or,
  type Preview,
  previews,
  shownPreview,
  sql,
} from "@cc/db";
import { COLLAGES } from "../content/collages.ts";
import {
  type CloseUp,
  COLLAGE_TILES,
  type CollageLayout,
  collageLayout,
  onPlainPage,
  type PreviewPicture,
  pickForCollage,
} from "./collage.ts";
import { isDbConfigured, orWithout, readCatalogue } from "./db.server.ts";
import { MIN_COMPARED_LIBRARIES, MIN_INDEXABLE_TYPE_PREVIEWS } from "./indexing.ts";
import { EMPTY_FACETS, type LibraryFacets } from "./library-filters.ts";
import { MAX_SHORTLIST } from "./limits.ts";
import { encodePathSegment, encodeSplatPath } from "./seo.ts";
import { TtlCache } from "./ttl-cache.ts";

/** Per-isolate cache TTLs for read-only catalog data (catalog updates weekly or on deploy). */
const CATALOG_TTL_MS = 60 * 60_000;
const LIST_TTL_MS = 60 * 60_000;
const SEARCH_TTL_MS = 10 * 60_000;
const SITEMAP_TTL_MS = 60 * 60_000;

const compareSetsCache = new TtlCache<CompareSet[]>({
  ttlMs: CATALOG_TTL_MS,
  maxEntries: 2,
  shouldCache: (v) => v.length > 0,
});
const comparePageCache = new TtlCache<ComparePageData | null>({
  ttlMs: CATALOG_TTL_MS,
  maxEntries: 64,
  shouldCache: (v) => v !== null,
});
const librariesListCache = new TtlCache<LibrarySummary[]>({
  ttlMs: LIST_TTL_MS,
  maxEntries: 64,
  shouldCache: (v) => v.length > 0,
});
const libraryDetailCache = new TtlCache<LibraryDetail | null>({
  ttlMs: CATALOG_TTL_MS,
  maxEntries: 128,
  shouldCache: (v) => v !== null,
});
const componentDetailCache = new TtlCache<ComponentDetail | null>({
  ttlMs: CATALOG_TTL_MS,
  maxEntries: 256,
  shouldCache: (v) => v !== null,
});
const searchCache = new TtlCache<SearchHit[]>({
  ttlMs: SEARCH_TTL_MS,
  maxEntries: 128,
});
const sitemapCache = new TtlCache<SitemapEntry[]>({
  ttlMs: SITEMAP_TTL_MS,
  maxEntries: 2,
  shouldCache: (v) => v.length > 0,
});
const rootShellCache = new TtlCache<RootShellData>({
  ttlMs: CATALOG_TTL_MS,
  maxEntries: 2,
  shouldCache: (v) =>
    v.chrome.libraryCount > 0 || v.chrome.previewCount > 0 || v.navTypes.length > 0,
});
const componentTypesCache = new TtlCache<ComponentTypeSummary[]>({
  ttlMs: CATALOG_TTL_MS,
  maxEntries: 2,
  shouldCache: (v) => v.length > 0,
});
const componentTypePageCache = new TtlCache<ComponentTypePageData | null>({
  ttlMs: CATALOG_TTL_MS,
  maxEntries: 64,
  shouldCache: (v) => v !== null,
});

import { site } from "./site.ts";
import { searchSites } from "./sites.server.ts";

// ---------------------------------------------------------------------------------------------
// Shapes returned to routes (all JSON-serialisable).

export interface CompareSetSummary {
  type: string;
  label: string;
  libraryCount: number;
  entryCount: number;
  adapters: string[];
  updatedAt: string;
}

export interface LibrarySummary {
  slug: string;
  name: string;
  description: string | null;
  adapter: Library["adapter"];
  adapterLabel: string;
  framework: string | null;
  featured: boolean;
  licence: string;
  licenceClass: Library["licenceClass"];
  pricing: string | null;
  author: string | null;
  homepage: string | null;
  repo: string | null;
  stars: number | null;
  itemCount: number;
  previewCount: number;
  logo: string | null;
  archived: boolean;
}

export interface LibraryItemRow {
  id: string;
  name: string;
  title: string;
  componentType: string | null;
  role: string | null;
  installCmd: string | null;
}

export interface ComparePageData {
  type: string;
  label: string;
  libraryCount: number;
  entries: CompareEntry[];
  siblings: CompareSetSummary[];
}

export interface LibraryDetail {
  library: LibrarySummary;
  previews: CompareEntry[];
  items: LibraryItemRow[];
  compareTypes: { type: string; label: string }[];
}

export interface ComponentDetail {
  entry: CompareEntry;
  /** Worth a place in a search engine: a component, not one icon out of a set. */
  indexable: boolean;
  /** The preview shows the component. Where it doesn't, the page opens on the code. */
  shown: boolean;
  description: string | null;
  componentType: string;
  typeLabel: string;
  library: LibrarySummary | null;
  compareCount: number;
  sameType: CompareEntry[];
  others: CompareEntry[];
}

export type SearchKind = "compare" | "library" | "component" | "site";

export interface SearchHit {
  id: string;
  kind: SearchKind;
  title: string;
  sub: string;
  /** What tells hits of one kind apart, for a row that already says which kind it is. */
  detail: string;
  url: string;
  /** Library hits only: measured live previews (0 means the library is indexed only). */
  previewCount?: number;
  /** Library hits only: true when the library has at least one live preview. */
  hasPreviews?: boolean;
  /** The mark of the library or product it is from, where there is one. */
  logo?: { url: string; tone: "dark" | "light" | null } | null;
}

export interface SitemapEntry {
  path: string;
  lastmod: string | null;
}

export interface LibraryFilters {
  q?: string;
  adapter?: string;
  licenceClass?: string;
  limit?: number;
}

// ---------------------------------------------------------------------------------------------
// Helpers

const EMPTY_FACTS: PreviewFacts = {
  primitives: [],
  engines: [],
  packages: [],
  versions: {},
  filesAdded: 0,
};

const PREVIEW_ORIGIN_PARSED = new URL(site.PREVIEW_ORIGIN).origin;

/** Absolute URL on the preview origin, or "" when the path is missing or escapes the origin. */
export function previewAsset(path: string | null | undefined): string {
  if (!path) return "";
  if (/^https?:\/\//i.test(path)) {
    try {
      const parsed = new URL(path);
      return parsed.origin === PREVIEW_ORIGIN_PARSED ? parsed.toString() : "";
    } catch {
      return "";
    }
  }
  try {
    return buildPreviewUrl(site.PREVIEW_ORIGIN, path);
  } catch {
    return "";
  }
}

function libraryLicence(lib: Pick<Library, "licence" | "licenceName" | "licenceClass">): string {
  return licenceLabel({
    licence: lib.licence ?? "",
    licenceName: lib.licenceName,
    licenceClass: lib.licenceClass,
  });
}

export function componentPath(lib: string, item: string): string {
  return `/c/${encodePathSegment(lib)}/${encodeSplatPath(item)}`;
}

/**
 * Swap a closed-state thumbnail/card path for its open-state sibling (`-open-`) when `autoOpen`
 * is true. `open-thumbs.mjs` writes `<base>-open-{light,dark}.webp` and
 * `<base>-open-card-{light,dark}.webp` alongside the closed captures.
 */
export function openThumbPath(
  path: string | null | undefined,
  autoOpen: boolean,
  mode: "light" | "dark",
  card = false,
): string | null {
  if (!path) return null;
  if (!autoOpen) return path;
  const suffix = card ? `-card-${mode}.webp` : `-${mode}.webp`;
  const openSuffix = card ? `-open-card-${mode}.webp` : `-open-${mode}.webp`;
  if (path.endsWith(openSuffix)) return path;
  if (path.endsWith(suffix)) return `${path.slice(0, -suffix.length)}${openSuffix}`;
  return path;
}

/** A `previews` row (plus its library, when joined) → the serialisable compare tile shape. */
export function toEntry(p: Preview, lib: Library | null): CompareEntry {
  const credit = p.credit;
  const desktopHeight = p.autoOpen
    ? Math.max(p.heightDesktop ?? MIN_STAGE, 480)
    : (p.heightDesktop ?? MIN_STAGE);
  const box = shownBox(p);
  return {
    id: p.id,
    lib: p.librarySlug,
    item: p.itemName,
    title: displayTitle(p.title, p.itemName),
    library: credit?.library ?? lib?.name ?? humanizeSlug(p.librarySlug),
    libraryUrl: `/libraries/${encodePathSegment(p.librarySlug)}`,
    componentUrl: componentPath(p.librarySlug, p.itemName),
    homepage: credit?.sourceUrl ?? lib?.homepage ?? null,
    author: credit?.author ?? lib?.author ?? null,
    licence: lib ? libraryLicence(lib) : (credit?.licence ?? "Licence not stated"),
    adapter: p.adapter,
    adapterLabel: ADAPTER_LABELS[p.adapter] ?? p.adapter,
    componentType: p.componentType ?? undefined,
    facts: { ...EMPTY_FACTS, ...(p.facts ?? {}) },
    sizeKB: p.sizeIncrementalGzipKb ?? p.sizeTotalGzipKb ?? null,
    install: p.installCmd ?? "",
    path: previewAsset(p.previewPath),
    sourceFile: previewAsset(p.sourceFile),
    thumbs: {
      light: previewAsset(openThumbPath(p.thumbLight, p.autoOpen, "light")),
      dark: previewAsset(
        openThumbPath(p.thumbDark, p.autoOpen, "dark") ??
          openThumbPath(p.thumbLight, p.autoOpen, "light"),
      ),
      phone: previewAsset(p.thumbPhone ?? p.thumbLight),
      card: previewAsset(openThumbPath(p.cardLight, p.autoOpen, "light", true)) || undefined,
      cardDark: isLightOnly(p.librarySlug)
        ? undefined
        : previewAsset(openThumbPath(p.cardDark, p.autoOpen, "dark", true)) || undefined,
    },
    height: {
      desktop: desktopHeight,
      phone: p.heightPhone ?? p.heightDesktop ?? MIN_STAGE,
    },
    featured: lib?.featured ?? false,
    autoOpen: p.autoOpen,
    ...(box ? { content: { left: box.x, top: box.y, width: box.w, height: box.h } } : {}),
    ...(p.tone ? { tone: p.tone } : {}),
    logo: previewAsset(lib?.logoUrl) || null,
  };
}

function toLibrarySummary(lib: Library, previewCount = 0): LibrarySummary {
  return {
    slug: lib.slug,
    name: lib.name,
    description: lib.description && stripEmoji(lib.description),
    adapter: lib.adapter,
    adapterLabel: ADAPTER_LABELS[lib.adapter] ?? lib.adapter,
    framework: lib.framework,
    featured: lib.featured,
    licence: libraryLicence(lib),
    licenceClass: lib.licenceClass,
    pricing: lib.pricing,
    author: lib.author,
    homepage: lib.homepage,
    repo: lib.repo,
    stars: lib.stars,
    itemCount: lib.itemCount,
    previewCount,
    logo: previewAsset(lib.logoUrl) || null,
    archived: lib.archived,
  };
}

type CompareSet = typeof compareSets.$inferSelect;

function toSetSummary(set: CompareSet): CompareSetSummary {
  return {
    type: set.type,
    label: set.label || typeLabel(set.type),
    libraryCount: set.libraryCount,
    entryCount: set.entryIds.length,
    adapters: set.adapters,
    updatedAt: set.updatedAt.toISOString(),
  };
}

/** LEAD_TYPES first (in their order), then the widest comparisons. */
function rankSets(sets: CompareSetSummary[]): CompareSetSummary[] {
  const lead = (type: string) => {
    const i = LEAD_TYPES.indexOf(type);
    return i === -1 ? Number.POSITIVE_INFINITY : i;
  };
  return [...sets].sort(
    (a, b) =>
      lead(a.type) - lead(b.type) ||
      b.libraryCount - a.libraryCount ||
      a.label.localeCompare(b.label),
  );
}

/** Escape `%`, `_` and `\` for a literal ILIKE match. */
function likePattern(term: string): string {
  return `%${term.replace(/[\\%_]/g, (c) => `\\${c}`)}%`;
}

/**
 * Compare sets as their pages show them. The stored sets are picked while the catalogue is built,
 * before any preview is captured, so the ones that show nothing come out here, and with them every
 * count. A type left with one library is no longer a comparison and nothing leads to it.
 */
function readSets(db: Database): Promise<CompareSet[]> {
  return compareSetsCache.getOrLoad("sets", async () => {
    const [sets, rows] = await Promise.all([
      db.select().from(compareSets),
      db
        .select({ id: previews.id, lib: previews.librarySlug })
        .from(previews)
        .where(comparablePreview()),
    ]);
    const libraryOf = new Map(rows.map((r) => [r.id, r.lib]));
    return sets.flatMap((set) => {
      const entryIds = set.entryIds.filter((id) => libraryOf.has(id));
      const libraryCount = new Set(entryIds.map((id) => libraryOf.get(id))).size;
      return libraryCount >= MIN_COMPARED_LIBRARIES ? [{ ...set, entryIds, libraryCount }] : [];
    });
  });
}

async function previewCounts(db: Database, slugs?: string[]): Promise<Map<string, number>> {
  const rows = await db
    .select({ slug: previews.librarySlug, n: count() })
    .from(previews)
    .where(and(shownPreview(), slugs?.length ? inArray(previews.librarySlug, slugs) : undefined))
    .groupBy(previews.librarySlug);
  return new Map(rows.map((r) => [r.slug, Number(r.n)]));
}

/** Previews (with libraries) for the given ids, returned in the ids' order. */
async function entriesByIds(db: Database, ids: readonly string[]): Promise<CompareEntry[]> {
  if (!ids.length) return [];
  const rows = await db
    .select({ preview: previews, library: libraries })
    .from(previews)
    .leftJoin(libraries, eq(previews.librarySlug, libraries.slug))
    .where(inArray(previews.id, [...ids]));
  const byId = new Map(rows.map((r) => [r.preview.id, toEntry(r.preview, r.library)]));
  return ids.flatMap((id) => {
    const entry = byId.get(id);
    return entry ? [entry] : [];
  });
}

/** Previews of one type that show it, featured libraries first, then by ranking. */
async function entriesOfType(
  db: Database,
  type: string,
  limit: number,
  excludeLib?: string,
): Promise<CompareEntry[]> {
  const rows = await db
    .select({ preview: previews, library: libraries })
    .from(previews)
    .leftJoin(libraries, eq(previews.librarySlug, libraries.slug))
    .where(
      and(
        eq(previews.componentType, type),
        comparablePreview(),
        excludeLib ? ne(previews.librarySlug, excludeLib) : undefined,
      ),
    )
    .orderBy(desc(libraries.featured), desc(libraries.rankingScore), asc(previews.id))
    .limit(limit);
  return rows.map((r) => toEntry(r.preview, r.library));
}

/** Keeps the ranking inside each tier: `sort` is stable. */
const byTier = (a: CompareEntry, b: CompareEntry) => compareTier(a.lib) - compareTier(b.lib);

/** Standalone icons and video lightboxes are told apart by name, which the query can't do. */
const isTrueToType = (type: string) => (e: CompareEntry) =>
  !isCompareExcluded({ name: e.item, title: e.title }, type, e.lib);

function onePerLibrary(entries: CompareEntry[], max: number): CompareEntry[] {
  const seen = new Set<string>();
  return entries.filter((e) => !seen.has(e.lib) && seen.add(e.lib)).slice(0, max);
}

// ---------------------------------------------------------------------------------------------
// Public API

export function listCompareSets(): Promise<CompareSetSummary[]> {
  if (!isDbConfigured()) return Promise.resolve([]);
  return readCatalogue("listCompareSets", [], async (db) =>
    rankSets((await readSets(db)).map(toSetSummary)),
  );
}

export function getComparePageData(type: string): Promise<ComparePageData | null> {
  if (!isDbConfigured()) return Promise.resolve(null);
  return comparePageCache.getOrLoad(type, () =>
    readCatalogue("getComparePageData", null, async (db) => {
      const sets = await readSets(db);
      const set = sets.find((s) => s.type === type);
      const entries = (
        set ? await entriesByIds(db, set.entryIds) : await entriesOfType(db, type, 48)
      )
        .filter(isTrueToType(type))
        .sort(byTier);
      if (!entries.length) return null;
      return {
        type,
        label: set?.label || typeLabel(type),
        libraryCount: new Set(entries.map((e) => e.lib)).size,
        entries,
        siblings: rankSets(sets.filter((s) => s.type !== type).map(toSetSummary)),
      };
    }),
  );
}

export function listLibraries(filters: LibraryFilters = {}): Promise<LibrarySummary[]> {
  if (!isDbConfigured()) return Promise.resolve([]);
  const key = JSON.stringify([
    filters.q?.trim().toLowerCase() ?? "",
    filters.adapter ?? "",
    filters.licenceClass ?? "",
    filters.limit ?? 1000,
  ]);
  return librariesListCache.getOrLoad(key, () =>
    readCatalogue("listLibraries", [], async (db) => {
      const conditions = [];
      const q = filters.q?.trim();
      if (q) {
        const pattern = likePattern(q);
        conditions.push(
          or(
            ilike(libraries.name, pattern),
            ilike(libraries.slug, pattern),
            ilike(libraries.description, pattern),
          ),
        );
      }
      if (filters.adapter)
        conditions.push(eq(libraries.adapter, filters.adapter as Library["adapter"]));
      if (filters.licenceClass) {
        conditions.push(
          eq(libraries.licenceClass, filters.licenceClass as Library["licenceClass"]),
        );
      }
      const rows = await db
        .select()
        .from(libraries)
        .where(conditions.length ? and(...conditions) : undefined)
        .orderBy(desc(libraries.featured), desc(libraries.rankingScore), asc(libraries.name))
        .limit(Math.min(Math.max(filters.limit ?? 1000, 1), 1000));
      const counts = await previewCounts(db);
      return rows.map((l) => toLibrarySummary(l, counts.get(l.slug) ?? 0));
    }),
  );
}

/** Entries of one library, with the ones that would share a title told apart. */
function withDistinctTitles(
  entries: readonly CompareEntry[],
  siblings: readonly { id: string; itemName: string; title: string | null }[],
): CompareEntry[] {
  const titles = distinctTitles(
    siblings.map((s) => ({ id: s.id, item: s.itemName, title: s.title })),
  );
  return entries.map((e) => ({ ...e, title: titles.get(e.id) ?? e.title }));
}

export function getLibraryDetail(slug: string): Promise<LibraryDetail | null> {
  if (!isDbConfigured()) return Promise.resolve(null);
  return libraryDetailCache.getOrLoad(slug, () =>
    readCatalogue("getLibraryDetail", null, async (db) => {
      const [lib] = await db.select().from(libraries).where(eq(libraries.slug, slug)).limit(1);
      if (!lib) return null;
      const [previewRows, itemRows, sets] = await Promise.all([
        db
          .select()
          .from(previews)
          .where(and(eq(previews.librarySlug, slug), shownPreview()))
          .orderBy(asc(previews.componentType), asc(previews.itemName)),
        db
          .select()
          .from(items)
          .where(eq(items.librarySlug, slug))
          .orderBy(asc(items.componentType), asc(items.name))
          .limit(200),
        readSets(db),
      ]);
      const entries = withDistinctTitles(
        previewRows.map((p) => toEntry(p, lib)),
        previewRows,
      );
      const types = new Set(previewRows.map((p) => p.componentType));
      return {
        library: toLibrarySummary(lib, entries.length),
        previews: entries,
        items: itemRows.map((i) => ({
          id: i.id,
          name: i.name,
          title: displayTitle(i.title, i.name),
          componentType: i.componentType,
          role: i.role,
          installCmd: i.installCmd,
        })),
        compareTypes: sets
          .filter((s) => types.has(s.type))
          .map((s) => ({ type: s.type, label: s.label || typeLabel(s.type) })),
      };
    }),
  );
}

export function getComponentDetail(lib: string, item: string): Promise<ComponentDetail | null> {
  if (!isDbConfigured()) return Promise.resolve(null);
  return componentDetailCache.getOrLoad(`${lib}/${item}`, () =>
    readCatalogue("getComponentDetail", null, async (db) => {
      const [row] = await db
        .select({ preview: previews, library: libraries })
        .from(previews)
        .leftJoin(libraries, eq(previews.librarySlug, libraries.slug))
        .where(and(eq(previews.librarySlug, lib), eq(previews.itemName, item)))
        .limit(1);
      if (!row) return null;
      const p = row.preview;
      const named = { name: p.itemName, title: p.title };
      const shown = showsComponent(p);
      const set = (await readSets(db)).find((s) => s.type === p.componentType);
      const [setEntries, sameTypeRest, otherRows, siblings] = await Promise.all([
        set ? entriesByIds(db, set.entryIds.slice(0, 24)) : Promise.resolve([]),
        p.componentType === "other"
          ? Promise.resolve([])
          : entriesOfType(db, p.componentType, 24, lib),
        db
          .select()
          .from(previews)
          .where(and(eq(previews.librarySlug, lib), ne(previews.id, p.id), shownPreview()))
          .orderBy(asc(previews.itemName))
          .limit(3),
        db
          .select({ id: previews.id, itemName: previews.itemName, title: previews.title })
          .from(previews)
          .where(and(eq(previews.librarySlug, lib), shownPreview()))
          .orderBy(asc(previews.itemName)),
      ]);
      const sameType = onePerLibrary(
        [...setEntries, ...sameTypeRest].filter((e) => e.lib !== lib),
        3,
      );
      const [entry = toEntry(p, row.library), ...others] = withDistinctTitles(
        [p, ...otherRows].map((o) => toEntry(o, row.library)),
        siblings,
      );
      return {
        entry,
        indexable: !isIconPackLibrary(lib) && !isStandaloneIconItem(named),
        shown,
        description: p.description,
        componentType: p.componentType ?? undefined,
        typeLabel: typeLabel(p.componentType),
        library: row.library ? toLibrarySummary(row.library) : null,
        // A preview that isn't in the comparison has no place to be picked out on its page.
        compareCount:
          set?.entryIds.includes(p.id) && !isCompareExcluded(named, p.componentType, lib)
            ? set.entryIds.length - 1
            : 0,
        sameType,
        others,
      };
    }),
  );
}

export function getPreviewsByIds(ids: readonly string[]): Promise<CompareEntry[]> {
  const clean = [...new Set(ids.filter((id) => typeof id === "string" && id.length > 0))].slice(
    0,
    MAX_SHORTLIST,
  );
  if (!clean.length) return Promise.resolve([]);
  return readCatalogue("getPreviewsByIds", [], (db) => entriesByIds(db, clean));
}

const SEARCH_LIMIT = 20;
/** How many matching libraries are read before tiering, so live ones are never crowded out. */
const SEARCH_LIBRARY_POOL = 24;

/** `"1 live preview"` / `"12 live previews"`. */
function livePreviewsLabel(n: number): string {
  return `${n.toLocaleString("en")} live ${n === 1 ? "preview" : "previews"}`;
}

/**
 * Catalog search for ⌘K, `/search`, `/api/search` and `/.well-known/search`. Hits come back in
 * four tiers: comparisons, live components, libraries with live previews, then libraries that are
 * only indexed (their `sub` says so, so nobody opens an empty demo by surprise).
 */
export function searchCatalog(raw: string, limit = SEARCH_LIMIT): Promise<SearchHit[]> {
  const term = raw.trim().slice(0, 64);
  if (!term || !isDbConfigured()) return Promise.resolve([]);
  const max = Math.max(1, Math.min(Math.floor(limit), 60));
  return searchCache.getOrLoad(`${term.toLowerCase()}:${max}`, () =>
    searchCatalogUncached(term, max),
  );
}

function searchCatalogUncached(term: string, max: number): Promise<SearchHit[]> {
  const pattern = likePattern(term);
  // Words people use for a type ("command palette", "snackbar", "date range") find its comparison.
  const synonym = classifyType({ name: term });
  const synonymTypes =
    synonym === "other"
      ? []
      : synonym === "date-range-picker"
        ? ["date-range-picker", "date-picker"]
        : [synonym];
  const lower = term.toLowerCase();
  return readCatalogue("searchCatalog", [], async (db) => {
    const [sets, libRows, previewRows] = await Promise.all([
      readSets(db),
      db
        .select()
        .from(libraries)
        .where(
          or(
            ilike(libraries.name, pattern),
            ilike(libraries.slug, pattern),
            ilike(libraries.description, pattern),
          ),
        )
        // Live libraries first in SQL too, so a broad query never trims them out of the pool.
        .orderBy(
          desc(
            sql<boolean>`exists (select 1 from ${previews} where ${previews.librarySlug} = ${libraries.slug} and ${shownPreview()})`,
          ),
          desc(libraries.featured),
          desc(libraries.rankingScore),
          asc(libraries.name),
        )
        .limit(Math.max(SEARCH_LIBRARY_POOL, max)),
      db
        .select({ preview: previews, libraryName: libraries.name, logoUrl: libraries.logoUrl })
        .from(previews)
        .leftJoin(libraries, eq(previews.librarySlug, libraries.slug))
        .where(
          and(
            shownPreview(),
            or(
              ilike(previews.title, pattern),
              ilike(previews.itemName, pattern),
              ilike(previews.componentType, pattern),
            ),
          ),
        )
        // "Calendar" means the component before it means a drawing of one.
        .orderBy(
          inArray(previews.librarySlug, [...ICON_PACK_LIBRARIES]),
          desc(libraries.featured),
          desc(libraries.rankingScore),
          asc(previews.id),
        )
        .limit(max),
    ]);
    const setRows = sets
      .filter(
        (s) =>
          s.type.includes(lower) ||
          (s.label || typeLabel(s.type)).toLowerCase().includes(lower) ||
          synonymTypes.includes(s.type),
      )
      .sort((a, b) => b.libraryCount - a.libraryCount)
      .slice(0, max >= 30 ? 8 : 4);
    const counts = libRows.length
      ? await previewCounts(
          db,
          libRows.map((l) => l.slug),
        )
      : new Map<string, number>();
    // Stable sort: live libraries first, keeping featured + ranking order within each tier.
    const rankedLibs = libRows
      .map((l, i) => ({ l, i, n: counts.get(l.slug) ?? 0 }))
      .sort((a, b) => Number(b.n > 0) - Number(a.n > 0) || a.i - b.i);
    const markOf = (path: string | null) => (path ? { url: previewAsset(path), tone: null } : null);
    const libraryHit = ({ l, n }: { l: Library; n: number }): SearchHit => {
      const live = n > 0 ? livePreviewsLabel(n) : "No live previews";
      return {
        id: `library:${l.slug}`,
        kind: "library",
        title: l.name,
        sub: [live, ADAPTER_LABELS[l.adapter], libraryLicence(l)].filter(Boolean).join(", "),
        detail: live,
        url: `/libraries/${encodePathSegment(l.slug)}`,
        previewCount: n,
        hasPreviews: n > 0,
        logo: markOf(l.logoUrl),
      };
    };
    const hits: SearchHit[] = [
      ...setRows.map(
        (s): SearchHit => ({
          id: `compare:${s.type}`,
          kind: "compare",
          title: s.label || typeLabel(s.type),
          sub: `${s.libraryCount} libraries side by side`,
          detail: `${s.libraryCount} libraries`,
          url: `/compare/${encodePathSegment(s.type)}`,
        }),
      ),
      ...previewRows.map(({ preview: p, libraryName, logoUrl }): SearchHit => {
        const library = libraryName ?? humanizeSlug(p.librarySlug);
        return {
          id: `component:${p.id}`,
          kind: "component",
          title: displayTitle(p.title, p.itemName),
          sub: `${typeLabel(p.componentType)} from ${library}`,
          detail: library,
          url: componentPath(p.librarySlug, p.itemName),
          logo: markOf(logoUrl),
        };
      }),
      ...rankedLibs.filter((r) => r.n > 0).map(libraryHit),
      ...rankedLibs.filter((r) => r.n === 0).map(libraryHit),
    ];
    // Sites run on their own connection, and search answers without them (no sites tables yet).
    const siteHits = await orWithout(searchSites(term, max >= 30 ? 8 : 4), []);
    return balanceHits(
      [...hits, ...siteHits.map((h): SearchHit => ({ ...h, kind: "site", detail: h.sub }))],
      max,
    );
  });
}

/**
 * Trim tiered hits to `max` without letting one kind crowd out the rest: each kind keeps a fair
 * share first, then leftover room goes back in tier order. The tier order is preserved.
 */
function balanceHits(hits: SearchHit[], max: number): SearchHit[] {
  if (hits.length <= max) return hits;
  const kinds: SearchKind[] = ["compare", "component", "library", "site"];
  const byKind = new Map(kinds.map((k) => [k, hits.filter((h) => h.kind === k)]));
  const share = Math.max(1, Math.floor(max / kinds.length));
  const keep = new Set<string>();
  for (const k of kinds) for (const h of (byKind.get(k) ?? []).slice(0, share)) keep.add(h.id);
  for (const h of hits) {
    if (keep.size >= max) break;
    keep.add(h.id);
  }
  return hits.filter((h) => keep.has(h.id)).slice(0, max);
}

export function getSitemapEntries(): Promise<SitemapEntry[]> {
  if (!isDbConfigured()) return Promise.resolve([]);
  return sitemapCache.getOrLoad("sitemap", () =>
    readCatalogue("getSitemapEntries", [], async (db) => {
      const [setRows, libRows, previewRows] = await Promise.all([
        readSets(db),
        db
          .select({ slug: libraries.slug, updatedAt: libraries.updatedAt })
          .from(libraries)
          .where(eq(libraries.archived, false)),
        db
          .select({
            lib: previews.librarySlug,
            item: previews.itemName,
            title: previews.title,
            type: previews.componentType,
            updatedAt: previews.updatedAt,
            shown: sql<boolean>`${shownPreview()}`,
            comparable: sql<boolean>`${comparablePreview()}`,
          })
          .from(previews)
          // The pages `ComponentDetail.indexable` leaves out carry a noindex, so they stay out here.
          .where(not(inArray(previews.librarySlug, [...ICON_PACK_LIBRARIES])))
          .limit(20_000)
          .then((rows) =>
            rows.filter((r) => !isStandaloneIconItem({ name: r.item, title: r.title })),
          ),
      ]);
      const types = new Map<string, { previews: number; libs: Set<string>; updated: number }>();
      for (const row of previewRows) {
        // The page of a type lists only what a preview shows.
        if (!row.shown) continue;
        if (!/^[a-z0-9-]{1,80}$/.test(row.type) || row.type === "other") continue;
        if (isCompareExcluded({ name: row.item, title: row.title }, row.type, row.lib)) continue;
        const seen = types.get(row.type) ?? { previews: 0, libs: new Set(), updated: 0 };
        types.set(row.type, {
          previews: seen.previews + 1,
          libs: row.comparable ? seen.libs.add(row.lib) : seen.libs,
          updated: Math.max(seen.updated, row.updatedAt.getTime()),
        });
      }
      const ranked = new Set(setRows.map((s) => s.type));
      return [
        ...setRows.map((s) => ({
          path: `/compare/${encodePathSegment(s.type)}`,
          lastmod: s.updatedAt.toISOString(),
        })),
        // Too new for a ranking, but `getComparePageData` compares them all the same.
        ...[...types]
          .filter(([type, t]) => !ranked.has(type) && t.libs.size >= MIN_COMPARED_LIBRARIES)
          .map(([type, t]) => ({
            path: `/compare/${encodePathSegment(type)}`,
            lastmod: new Date(t.updated).toISOString(),
          })),
        ...[...types]
          .filter(([, t]) => t.previews >= MIN_INDEXABLE_TYPE_PREVIEWS)
          .map(([type, t]) => ({
            path: `/components/${encodePathSegment(type)}`,
            lastmod: new Date(t.updated).toISOString(),
          })),
        ...libRows.map((l) => ({
          path: `/libraries/${encodePathSegment(l.slug)}`,
          lastmod: l.updatedAt.toISOString(),
        })),
        ...previewRows.map((p) => ({
          path: componentPath(p.lib, p.item),
          lastmod: p.updatedAt.toISOString(),
        })),
      ];
    }),
  );
}

// ---------------------------------------------------------------------------------------------
// Chrome, landing and browse queries. Each runs inside ONE `withDb()` connection (via `readCatalogue`),
// fanning out with `Promise.all`, and reads only the narrow columns it needs.

/** A component type as a picture: a few libraries' versions, arranged to suit their shape. */
export interface Collage {
  layout: CollageLayout;
  closeUp?: CloseUp;
  tiles: { id: string; library: string; picture: PreviewPicture }[];
}

export interface ChromeSummary {
  libraryCount: number;
  previewCount: number;
  /** Distinct libraries with at least one live preview. */
  previewLibraryCount: number;
  compareSetCount: number;
  popularSets: { type: string; label: string }[];
  topLibraries: { slug: string; name: string }[];
  /** Most recent catalog update (ISO), or null with no data. */
  updatedAt: string | null;
}

export interface CompareHubSet extends CompareSetSummary {
  collage: Collage;
}

export interface ComponentTypeSummary {
  type: string;
  label: string;
  libraryCount: number;
  itemCount: number;
  previewCount: number;
  /** True when a curated compare page exists for this type. */
  hasCompare: boolean;
  collage: Collage;
}

export interface ComponentTypePageData {
  type: string;
  label: string;
  libraryCount: number;
  itemCount: number;
  previewCount: number;
  /** Entries on the compare page, or 0 when the type has none. */
  compareCount: number;
  entries: CompareEntry[];
  adapters: { adapter: Adapter; label: string; count: number }[];
  /** Headless primitives the previews build on, most used first. */
  primitives: { name: string; count: number }[];
}

const TILE_COLUMNS = {
  id: previews.id,
  lib: previews.librarySlug,
  type: previews.componentType,
  cardLight: previews.cardLight,
  cardDark: previews.cardDark,
  tone: previews.tone,
  frame: previews.frame,
  autoOpen: previews.autoOpen,
  creditLibrary: sql<string | null>`${previews.credit} ->> 'library'`,
} as const;

type TileRow = Pick<Preview, "id" | "cardLight" | "cardDark" | "tone" | "frame" | "autoOpen"> & {
  lib: string;
  type: string;
  creditLibrary: string | null;
};

interface LibraryLite {
  slug: string;
  name: string;
  featured: boolean;
  rankingScore: number;
}

/** Drawn in its own world (a cream page, a pixel font): fine on its own, odd among the others. */
const COLLAGE_MISFITS: ReadonlySet<string> = new Set(["animate-ui", "000h-cojeev"]);

function tilePicture(row: TileRow): PreviewPicture {
  const box = shownBox(row);
  return {
    light: previewAsset(openThumbPath(row.cardLight, row.autoOpen, "light", true)),
    dark: isLightOnly(row.lib)
      ? ""
      : previewAsset(openThumbPath(row.cardDark, row.autoOpen, "dark", true)),
    tone: row.tone,
    size: box ? { w: box.w, h: box.h } : null,
  };
}

/**
 * One type's collage from its previews, best library first: the picked ones, then whatever suits
 * the arrangement, one per library.
 */
function collageOf(
  type: string,
  rows: readonly TileRow[],
  libs: ReadonlyMap<string, LibraryLite>,
): Collage {
  const tileOf = (row: TileRow, picture: PreviewPicture) => ({
    id: row.id,
    lib: row.lib,
    library: row.creditLibrary ?? libs.get(row.lib)?.name ?? humanizeSlug(row.lib),
    picture,
  });
  const picks = COLLAGES[type];
  const picked = (picks?.ids ?? []).flatMap((id) => {
    const row = rows.find((r) => r.id === id);
    return row ? [tileOf(row, tilePicture(row))] : [];
  });
  const candidates = rows.flatMap((row) => {
    const picture = tilePicture(row);
    const { light, dark, size, tone } = picture;
    if (!light || !dark || !size || !onPlainPage(tone)) return [];
    if (COLLAGE_MISFITS.has(row.lib) || isStylizedLibrary(row.lib)) return [];
    return [{ ...tileOf(row, picture), size }];
  });
  // With none of the picks left, the type's own sizes decide.
  const layout =
    picks && picked.length ? picks.layout : collageLayout(candidates.map((c) => c.size));
  const seen = new Set<string>();
  const tiles = [...picked, ...pickForCollage(candidates, layout, candidates.length)].filter(
    (t) => !seen.has(t.lib) && seen.add(t.lib),
  );
  return {
    layout,
    ...(picks?.closeUp && picked.length > 0 && { closeUp: picks.closeUp }),
    tiles: tiles
      .slice(0, COLLAGE_TILES[layout])
      .map(({ id, library, picture }) => ({ id, library, picture })),
  };
}

async function libraryLites(db: Database): Promise<Map<string, LibraryLite>> {
  const rows = await db
    .select({
      slug: libraries.slug,
      name: libraries.name,
      featured: libraries.featured,
      rankingScore: libraries.rankingScore,
    })
    .from(libraries)
    .where(eq(libraries.archived, false));
  return new Map(rows.map((r) => [r.slug, r]));
}

function leadIndex(type: string): number {
  const i = LEAD_TYPES.indexOf(type);
  return i === -1 ? Number.POSITIVE_INFINITY : i;
}

const EMPTY_CHROME: ChromeSummary = {
  libraryCount: 0,
  previewCount: 0,
  previewLibraryCount: 0,
  compareSetCount: 0,
  popularSets: [],
  topLibraries: [],
  updatedAt: null,
};

export interface RootShellData {
  chrome: ChromeSummary;
  navTypes: CatalogNavType[];
  libraryFacets: LibraryFacets;
}

export const EMPTY_ROOT_SHELL: RootShellData = {
  chrome: EMPTY_CHROME,
  navTypes: [],
  libraryFacets: EMPTY_FACETS,
};

/**
 * Everything the root shell (header, sidebar nav, library facets, and footer) needs, loaded in
 * ONE `withDb()` connection and 6 non-duplicate queries (cached per isolate for 1 hour with
 * in-flight deduplication).
 */
export function getRootShellData(): Promise<RootShellData> {
  if (!isDbConfigured()) return Promise.resolve(EMPTY_ROOT_SHELL);
  return rootShellCache.getOrLoad("shell", () =>
    readCatalogue("getRootShellData", EMPTY_ROOT_SHELL, async (db) => {
      const [[previewTotals], sets, topLibs, typeRows, bySource, byLicence] = await Promise.all([
        db
          .select({
            n: count(),
            libraries: sql<number>`count(distinct ${previews.librarySlug})`,
            updatedAt: sql<Date | string | null>`max(${previews.updatedAt})`,
          })
          .from(previews)
          .where(shownPreview()),
        readSets(db),
        // Featured libraries with the most live previews (any library when none are featured).
        db
          .select({ slug: libraries.slug, name: libraries.name, n: count(previews.id) })
          .from(libraries)
          .leftJoin(previews, and(eq(previews.librarySlug, libraries.slug), shownPreview()))
          .where(eq(libraries.archived, false))
          .groupBy(libraries.slug, libraries.name, libraries.featured)
          .orderBy(desc(libraries.featured), desc(count(previews.id)), asc(libraries.name))
          .limit(6),
        db
          .select({
            type: previews.componentType,
            n: count(),
            libs: sql<number>`count(distinct ${previews.librarySlug})`,
          })
          .from(previews)
          .where(and(ne(previews.componentType, "other"), comparablePreview()))
          .groupBy(previews.componentType),
        db
          .select({ key: libraries.adapter, n: count() })
          .from(libraries)
          .where(eq(libraries.archived, false))
          .groupBy(libraries.adapter),
        db
          .select({ key: libraries.licenceClass, n: count() })
          .from(libraries)
          .where(eq(libraries.archived, false))
          .groupBy(libraries.licenceClass),
      ]);

      const sources = Object.fromEntries(bySource.map((r) => [r.key, Number(r.n)]));
      const totalLibraries = Object.values(sources).reduce((a, b) => a + b, 0);
      const previewLibraryCount = Number(previewTotals?.libraries ?? 0);

      const ranked = [...sets].sort(
        (a, b) =>
          leadIndex(a.type) - leadIndex(b.type) ||
          b.libraryCount - a.libraryCount ||
          a.type.localeCompare(b.type),
      );
      const setUpdated = sets.reduce<number>((max, s) => Math.max(max, s.updatedAt.getTime()), 0);
      // postgres-js may hand back the aggregate as a Date or as text, depending on type parsing.
      const rawUpdated: unknown = previewTotals?.updatedAt;
      const previewUpdated =
        rawUpdated instanceof Date
          ? rawUpdated.getTime()
          : typeof rawUpdated === "string"
            ? Date.parse(rawUpdated)
            : 0;
      const latest = Math.max(setUpdated, Number.isNaN(previewUpdated) ? 0 : previewUpdated);

      const byType = new Map<string, CatalogNavType>();
      for (const r of typeRows) {
        const libs = Number(r.libs);
        byType.set(r.type, {
          type: r.type,
          label: typeLabel(r.type),
          previewCount: Number(r.n),
          // Without a stored set the page lines up every preview of the type.
          compareCount: libs >= MIN_COMPARED_LIBRARIES ? libs : 0,
        });
      }
      for (const s of sets) {
        const row = byType.get(s.type);
        if (row) row.compareCount = s.libraryCount;
        else
          byType.set(s.type, {
            type: s.type,
            label: s.label || typeLabel(s.type),
            previewCount: 0,
            compareCount: s.libraryCount,
          });
      }

      return {
        chrome: {
          libraryCount: totalLibraries,
          previewCount: Number(previewTotals?.n ?? 0),
          previewLibraryCount,
          // Every type with a comparison, stored or built from its previews: /compare's count.
          compareSetCount: [...byType.values()].filter((t) => t.compareCount > 0).length,
          popularSets: ranked.slice(0, 6).map((s) => ({
            type: s.type,
            label: s.label || typeLabel(s.type),
          })),
          topLibraries: topLibs.map((l) => ({ slug: l.slug, name: l.name })),
          updatedAt: latest ? new Date(latest).toISOString() : null,
        },
        navTypes: [...byType.values()],
        libraryFacets: {
          total: totalLibraries,
          withPreviews: previewLibraryCount,
          sources,
          licences: Object.fromEntries(byLicence.map((r) => [r.key, Number(r.n)])),
        },
      };
    }),
  );
}

/** Everything the header, rail and footer show, derived from the shared root-shell cache. */
export async function getChromeSummary(): Promise<ChromeSummary> {
  return (await getRootShellData()).chrome;
}

const EMPTY_COLLAGE: Collage = { layout: "quad", tiles: [] };

/** Every compare set, ranked, with the picture its type has on /components. */
export async function getCompareHubData(): Promise<CompareHubSet[]> {
  const [sets, types] = await Promise.all([listCompareSets(), listComponentTypes()]);
  const collages = new Map(types.map((t) => [t.type, t.collage]));
  return sets.map((set) => ({ ...set, collage: collages.get(set.type) ?? EMPTY_COLLAGE }));
}

/** One row in the /compare and /components sidebar. */
export interface CatalogNavType {
  type: string;
  label: string;
  previewCount: number;
  /** Libraries on the compare page, or 0 when the type has no compare page. */
  compareCount: number;
}

/** Every type with previews or a compare page, derived from the shared root-shell cache. */
export async function getCatalogNav(): Promise<CatalogNavType[]> {
  return (await getRootShellData()).navTypes;
}

/** Directory filter counts (source, licence, live previews), derived from the shared root-shell cache. */
export async function getLibraryFacets(): Promise<LibraryFacets> {
  return (await getRootShellData()).libraryFacets;
}

/** Every classified component type with counts and a collage of a few libraries' versions. */
export function listComponentTypes(): Promise<ComponentTypeSummary[]> {
  if (!isDbConfigured()) return Promise.resolve([]);
  return componentTypesCache.getOrLoad("component-types", () =>
    readCatalogue("listComponentTypes", [], async (db) => {
      const [typeRows, itemRows, setRows, libs, samples] = await Promise.all([
        db
          .select({
            type: previews.componentType,
            n: count(),
            libs: sql<number>`count(distinct ${previews.librarySlug})`,
          })
          .from(previews)
          .where(and(ne(previews.componentType, "other"), comparablePreview()))
          .groupBy(previews.componentType),
        db
          .select({ type: items.componentType, n: count() })
          .from(items)
          .where(and(isNotNull(items.componentType), ne(items.componentType, "other")))
          .groupBy(items.componentType),
        readSets(db),
        libraryLites(db),
        // Every preview that could be in a collage: about a thousand narrow rows.
        db
          .select(TILE_COLUMNS)
          .from(previews)
          .where(
            and(
              ne(previews.componentType, "other"),
              comparablePreview(),
              isNotNull(previews.cardLight),
              isNotNull(previews.frame),
            ),
          ),
      ]);
      const itemCounts = new Map(itemRows.map((r) => [r.type ?? "", Number(r.n)]));
      const compareTypes = new Set(setRows.map((r) => r.type));
      const libRank = (slug: string) => {
        const l = libs.get(slug);
        return (l?.featured ? 1000 : 0) + (l?.rankingScore ?? 0);
      };
      const byRank = (a: TileRow, b: TileRow) =>
        libRank(b.lib) - libRank(a.lib) || a.id.localeCompare(b.id);
      const pool = new Map<string, TileRow[]>();
      for (const row of samples) {
        const list = pool.get(row.type);
        if (list) list.push(row);
        else pool.set(row.type, [row]);
      }
      return typeRows
        .map((r) => ({
          type: r.type,
          label: typeLabel(r.type),
          libraryCount: Number(r.libs),
          itemCount: itemCounts.get(r.type) ?? Number(r.n),
          previewCount: Number(r.n),
          hasCompare: compareTypes.has(r.type),
          collage: collageOf(r.type, (pool.get(r.type) ?? []).sort(byRank), libs),
        }))
        .sort(
          (a, b) =>
            leadIndex(a.type) - leadIndex(b.type) ||
            b.libraryCount - a.libraryCount ||
            a.label.localeCompare(b.label),
        );
    }),
  );
}

const TYPE_PAGE_LIMIT = 240;

/** One component type: every preview (ranked), sources, primitives and counts. */
export async function getComponentTypePageData(
  type: string,
): Promise<ComponentTypePageData | null> {
  if (!type || type === "other" || !isDbConfigured()) return null;
  return componentTypePageCache.getOrLoad(type, () =>
    readCatalogue("getComponentTypePageData", null, async (db) => {
      const [rawEntries, [totals], [itemTotal], sets] = await Promise.all([
        entriesOfType(db, type, TYPE_PAGE_LIMIT),
        db
          .select({ n: count(), libs: sql<number>`count(distinct ${previews.librarySlug})` })
          .from(previews)
          .where(and(eq(previews.componentType, type), comparablePreview())),
        db.select({ n: count() }).from(items).where(eq(items.componentType, type)),
        readSets(db),
      ]);
      const entries = rawEntries.filter(isTrueToType(type)).sort(byTier);
      if (!entries.length) return null;
      const adapterCounts = new Map<Adapter, number>();
      const primitiveCounts = new Map<string, number>();
      for (const e of entries) {
        adapterCounts.set(e.adapter, (adapterCounts.get(e.adapter) ?? 0) + 1);
        for (const p of e.facts.primitives)
          primitiveCounts.set(p, (primitiveCounts.get(p) ?? 0) + 1);
      }
      const previewTotal = Number(totals?.n ?? entries.length);
      return {
        type,
        label: typeLabel(type),
        libraryCount: Number(totals?.libs ?? new Set(entries.map((e) => e.lib)).size),
        itemCount: Number(itemTotal?.n ?? 0) || previewTotal,
        previewCount: previewTotal,
        compareCount: sets.find((s) => s.type === type)?.entryIds.length ?? 0,
        // Featured libraries first, then registry ranking (the compare pages' ordering rule).
        entries,
        adapters: [...adapterCounts.entries()]
          .sort((a, b) => b[1] - a[1])
          .map(([adapter, n]) => ({
            adapter,
            label: ADAPTER_LABELS[adapter] ?? adapter,
            count: n,
          })),
        primitives: [...primitiveCounts.entries()]
          .sort((a, b) => b[1] - a[1])
          .map(([name, n]) => ({ name, count: n })),
      };
    }),
  );
}
