// Data access for the Kesai MCP server. Tools, resources and prompts only ever talk to a
// `CatalogProvider`, so tests can run them against an in-memory catalog while production reads
// Supabase Postgres (via Hyperdrive or DATABASE_URL) with a request-scoped `withDbClient`.
import { buildPreviewUrl } from "@cc/config";
import {
  type Adapter,
  displayTitle,
  humanizeSlug,
  isCompareExcluded,
  type LicenceClass,
  licenceLabel,
  type PreviewFacts,
  type SourceFile,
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
  type Library,
  libraries,
  or,
  type Preview,
  previews,
  type SQL,
  shortlistItems,
  shortlists,
  shownPreview,
  sql,
  withDbClient,
} from "@cc/db";
import { z } from "zod";
import { connectionString, dbCacheScope, type Env } from "./env.ts";

// ---------------------------------------------------------------------------------------------
// Records

export interface ComponentRecord {
  /** `<lib>/<item>` */
  id: string;
  lib: string;
  item: string;
  title: string;
  description: string | null;
  componentType: string;
  adapter: Adapter;
  library: string;
  libraryStars: number | null;
  framework: string | null;
  featured: boolean;
  licence: string;
  licenceClass: LicenceClass;
  author: string | null;
  homepage: string | null;
  /** Incremental gzip size in KB (falls back to total when incremental is unavailable). */
  sizeKB: number | null;
  /** Total first-component gzip size in KB (including runtime/peer bundle cost when measured). */
  sizeTotalKB: number | null;
  facts: PreviewFacts;
  installCmd: string | null;
  /** Raw (relative or absolute) path on the preview origin; resolve with `previewAssetUrl`. */
  previewPath: string | null;
  /** Raw path of the `{ files: [{ path, content }] }` source JSON on the preview origin. */
  sourceFile: string | null;
  /** Raw paths for static preview screenshots on the preview origin (light/dark cards and thumbs). */
  cardLight?: string | null;
  cardDark?: string | null;
  thumbLight?: string | null;
  thumbDark?: string | null;
}

export interface LibraryRecord {
  slug: string;
  name: string;
  description: string | null;
  adapter: Adapter;
  framework: string | null;
  licence: string;
  licenceClass: LicenceClass;
  stars: number | null;
  itemCount: number;
  previewCount: number;
  featured: boolean;
  homepage: string | null;
  repo: string | null;
  author: string | null;
  archived: boolean;
}

export interface TypeSummary {
  type: string;
  label: string;
  previewCount: number;
  libraryCount: number;
  hasCompareSet: boolean;
}

export interface CompareRecord {
  type: string;
  label: string;
  /** `compare_set` when curated ordering from `app.compare_sets` was used. */
  source: "compare_set" | "type";
  entries: ComponentRecord[];
}

export interface LibraryDetailRecord {
  library: LibraryRecord;
  previews: ComponentRecord[];
  /** Components that install but whose captures don't show them, so they aren't in `previews`. */
  withoutPreview?: number;
}

export interface ShortlistRecord {
  slug: string;
  title: string;
  entries: ComponentRecord[];
}

export interface ComponentSearch {
  query: string;
  type?: string;
  adapter?: Adapter;
  primitive?: string;
  licenceClass?: LicenceClass;
  maxSizeKb?: number;
  limit: number;
}

export interface LibrarySearch {
  query?: string;
  adapter?: Adapter;
  framework?: string;
  licenceClass?: LicenceClass;
  featuredOnly?: boolean;
  /** When true, only return libraries with at least one live measured preview. */
  hasPreviews?: boolean;
  limit: number;
}

export interface CatalogProvider {
  /** False when no database is configured: every read returns empty data. */
  readonly configured: boolean;
  searchComponents(search: ComponentSearch): Promise<ComponentRecord[]>;
  compare(
    type: string,
    options: { adapter?: Adapter; limit: number },
  ): Promise<CompareRecord | null>;
  getComponent(id: string): Promise<ComponentRecord | null>;
  listLibraries(search: LibrarySearch): Promise<LibraryRecord[]>;
  getLibrary(
    slug: string,
    options: { type?: string; limit: number },
  ): Promise<LibraryDetailRecord | null>;
  /** Only shortlists with `isPublic = true`; private or missing shortlists return null. */
  getPublicShortlist(slug: string): Promise<ShortlistRecord | null>;
  listTypes(): Promise<TypeSummary[]>;
}

export class CatalogError extends Error {
  constructor(label: string, cause?: unknown) {
    super(`Kesai catalog query failed (${label}). Try again shortly.`, { cause });
    this.name = "CatalogError";
  }
}

// ---------------------------------------------------------------------------------------------
// Pure helpers (shared by the DB and in-memory providers)

export const EMPTY_FACTS: PreviewFacts = {
  primitives: [],
  engines: [],
  packages: [],
  versions: {},
  filesAdded: 0,
};

/** Escape `%`, `_` and `\` so user input is matched literally inside an ILIKE pattern. */
export function escapeLike(term: string): string {
  return term.replace(/[\\%_]/g, (c) => `\\${c}`);
}

export function likePattern(term: string): string {
  return `%${escapeLike(term)}%`;
}

/** Up to 6 search tokens; every token must match somewhere for a component to be a hit. */
export function searchTokens(query: string): string[] {
  return [
    ...new Set(
      query
        .toLowerCase()
        .split(/[\s,]+/)
        .map((t) => t.trim())
        .filter(Boolean),
    ),
  ].slice(0, 6);
}

export const SEARCH_STOPWORDS = new Set([
  "section",
  "sections",
  "page",
  "pages",
  "block",
  "blocks",
  "component",
  "components",
  "ui",
  "widget",
  "widgets",
  "element",
  "elements",
  "kit",
  "template",
  "layout",
  "screen",
  "view",
  "design",
  "for",
  "the",
  "a",
  "an",
  "with",
  "and",
  "or",
  "of",
  "in",
  "on",
  "to",
  "style",
]);

export const SEARCH_SYNONYMS: Readonly<Record<string, readonly string[]>> = {
  bento: ["bento", "feature", "grid", "card"],
  hero: ["hero", "landing"],
  landing: ["landing", "hero"],
  plans: ["pricing", "plan"],
  plan: ["pricing", "plan"],
  pricing: ["pricing", "plan"],
  table: ["table", "data-table", "pricing"],
  counter: ["number", "ticker", "counter", "stat", "marquee"],
  ticker: ["number", "ticker", "counter", "stat", "marquee"],
  number: ["number", "ticker", "counter", "stat", "marquee"],
  metric: ["number", "ticker", "counter", "stat", "marquee"],
  stat: ["number", "ticker", "counter", "stat", "marquee"],
  stats: ["number", "ticker", "counter", "stat", "marquee"],
  nav: ["navigation", "nav", "navbar", "header"],
  navbar: ["navigation", "nav", "navbar", "header"],
  topbar: ["navigation", "nav", "navbar", "header"],
  modal: ["modal", "dialog"],
  popup: ["modal", "dialog"],
  dropdown: ["dropdown", "select", "menu"],
  toast: ["toast", "notification"],
  snackbar: ["toast", "notification"],
  spinner: ["spinner", "skeleton", "loader", "progress"],
  loading: ["spinner", "skeleton", "loader", "progress"],
  loader: ["spinner", "skeleton", "loader", "progress"],
  tabs: ["tabs", "tab"],
  cards: ["card"],
  buttons: ["button"],
  inputs: ["input"],
  charts: ["chart"],
  graph: ["chart"],
  graphs: ["chart"],
  forms: ["form"],
  marquee: ["marquee", "ticker"],
};

function meaningfulQueryTokens(query: string): string[] {
  const raw = [
    ...new Set(
      query
        .toLowerCase()
        .split(/[\s,]+/)
        .map((t) => t.trim())
        .filter(Boolean),
    ),
  ];
  if (!raw.length) return [];
  const filtered = raw.filter((t) => !SEARCH_STOPWORDS.has(t));
  return (filtered.length ? filtered : raw).slice(0, 6);
}

/**
 * Natural-language search token groups: strips UI filler stopwords (falling back to the raw tokens
 * if every token is a stopword), expands each token via `SEARCH_SYNONYMS`, and deduplicates groups.
 */
export function searchTokenGroups(query: string): string[][] {
  const tokens = meaningfulQueryTokens(query);
  if (!tokens.length) return [];
  const groups: string[][] = [];
  const seenKeys = new Set<string>();
  for (const token of tokens) {
    // Always preserve the literal user token so synonym expansion never drops an exact spelling.
    // Own keys only: a query like "constructor" or "__proto__" must not read inherited properties.
    const synonyms = Object.hasOwn(SEARCH_SYNONYMS, token) ? SEARCH_SYNONYMS[token] : [];
    const expanded = [...new Set([token, ...(synonyms ?? [])])];
    const key = [...expanded].sort().join("\0");
    if (seenKeys.has(key)) continue;
    seenKeys.add(key);
    groups.push(expanded);
    if (groups.length >= 6) break;
  }
  return groups;
}

/** "Date picker" → "date-picker" (component type slug form). */
export function typeSlug(value: string): string {
  return value
    .trim()
    .toLowerCase()
    .replace(/[\s_]+/g, "-")
    .replace(/[^a-z0-9-]/g, "");
}

/** `<lib>/<item>` → parts, or null when malformed. The item may itself contain `/`. */
export function parseComponentId(id: string): { lib: string; item: string } | null {
  const trimmed = id.trim();
  const slash = trimmed.indexOf("/");
  if (slash <= 0 || slash === trimmed.length - 1) return null;
  const lib = trimmed.slice(0, slash);
  const item = trimmed.slice(slash + 1);
  if (item.split("/").some((s) => !s || s === "." || s === "..")) return null;
  return { lib, item };
}

export function componentPassesFilters(record: ComponentRecord, search: ComponentSearch): boolean {
  if (search.type && record.componentType !== search.type) return false;
  if (search.adapter && record.adapter !== search.adapter) return false;
  if (search.licenceClass && record.licenceClass !== search.licenceClass) return false;
  if (
    search.maxSizeKb !== undefined &&
    (record.sizeKB === null || record.sizeKB > search.maxSizeKb)
  )
    return false;
  if (search.primitive) {
    const needle = search.primitive.toLowerCase();
    if (!record.facts.primitives.some((p) => p.toLowerCase().includes(needle))) return false;
  }
  return true;
}

function componentHaystack(record: ComponentRecord): string {
  return [
    record.title,
    record.item,
    record.componentType,
    record.description ?? "",
    record.library,
    record.lib,
  ]
    .join(" ")
    .toLowerCase();
}

export function countMatchedGroups(
  record: ComponentRecord,
  groups: readonly (readonly string[])[],
): number {
  if (!groups.length) return 0;
  const haystack = componentHaystack(record);
  let matched = 0;
  for (const group of groups) {
    if (group.some((term) => haystack.includes(term))) matched += 1;
  }
  return matched;
}

export function componentMatches(record: ComponentRecord, search: ComponentSearch): boolean {
  if (!componentPassesFilters(record, search)) return false;
  const groups = searchTokenGroups(search.query);
  if (!groups.length) return false;
  return countMatchedGroups(record, groups) === groups.length;
}

/** Lower is better: exact type → phrase/all-original in title → original token in title/type → original token anywhere → synonym in type/title → other. */
export function componentRank(record: ComponentRecord, query: string): number {
  const q = query.trim().toLowerCase();
  const slug = typeSlug(q);
  if (slug && record.componentType === slug) return 0;
  const titleAndItem = `${record.title} ${record.item}`.toLowerCase();
  const tokens = meaningfulQueryTokens(query);
  if (
    record.title.toLowerCase().includes(q) ||
    record.item.toLowerCase().includes(q) ||
    (tokens.length > 0 && tokens.every((t) => titleAndItem.includes(t)))
  ) {
    return 1;
  }
  if (
    (slug && record.componentType.includes(slug)) ||
    tokens.some((t) => titleAndItem.includes(t))
  ) {
    return 2;
  }
  const haystack = componentHaystack(record);
  if (tokens.some((t) => haystack.includes(t))) return 3;
  const groups = searchTokenGroups(query);
  if (
    groups.some((g) => g.some((t) => record.componentType === typeSlug(t))) ||
    groups.some((g) => g.some((t) => titleAndItem.includes(t)))
  ) {
    return 4;
  }
  return 5;
}

export function libraryMatches(record: LibraryRecord, search: LibrarySearch): boolean {
  if (search.adapter && record.adapter !== search.adapter) return false;
  if (search.licenceClass && record.licenceClass !== search.licenceClass) return false;
  if (search.featuredOnly && !record.featured) return false;
  if (search.framework && !record.framework?.toLowerCase().includes(search.framework.toLowerCase()))
    return false;
  const q = search.query?.trim().toLowerCase();
  if (q) {
    const haystack = `${record.name} ${record.slug} ${record.description ?? ""}`.toLowerCase();
    if (!haystack.includes(q)) return false;
  }
  return true;
}

// ---------------------------------------------------------------------------------------------
// URLs

/**
 * Absolute URL of an asset on the preview origin, or null when the path is missing or resolves
 * anywhere other than `previewOrigin` (absolute cross-origin URLs, `//host`, `..` escapes, etc.).
 */
export function previewAssetUrl(
  previewOrigin: string,
  path: string | null | undefined,
): string | null {
  if (!path) return null;
  let origin: string;
  try {
    origin = new URL(previewOrigin).origin;
  } catch {
    return null;
  }
  try {
    if (/^[a-z][a-z0-9+.-]*:/i.test(path) || path.startsWith("//")) {
      const parsed = new URL(path, origin);
      return parsed.origin === origin ? parsed.toString() : null;
    }
    const built = buildPreviewUrl(previewOrigin, path);
    return new URL(built).origin === origin ? built : null;
  } catch {
    return null;
  }
}

/** Canonical kesai.dev links, every dynamic segment percent-encoded. */
export function kesaiUrls(siteUrl: string) {
  const base = siteUrl.replace(/\/+$/, "");
  const seg = encodeURIComponent;
  return {
    home: `${base}/`,
    compare: (type: string) => `${base}/compare/${seg(type)}`,
    library: (slug: string) => `${base}/libraries/${seg(slug)}`,
    component: (lib: string, item: string) =>
      `${base}/c/${seg(lib)}/${item.split("/").filter(Boolean).map(seg).join("/")}`,
    shortlist: (slug: string) => `${base}/shortlist?list=${seg(slug)}`,
  };
}

// ---------------------------------------------------------------------------------------------
// Source files on the preview origin (R2)

export const SOURCE_FETCH_TIMEOUT_MS = 5000;
export const SOURCE_MAX_BYTES = 512 * 1024;
const MAX_SOURCE_FILES = 64;

const sourceJsonSchema = z.object({
  files: z
    .array(z.object({ path: z.string().min(1).max(300), content: z.string() }))
    .min(1)
    .max(MAX_SOURCE_FILES),
});

export type SourceFetchResult = { ok: true; files: SourceFile[] } | { ok: false; reason: string };

export interface SourceFetchOptions {
  fetch?: typeof fetch;
  timeoutMs?: number;
  maxBytes?: number;
}

async function readCapped(res: Response, maxBytes: number): Promise<string | null> {
  const declared = Number(res.headers.get("content-length"));
  if (Number.isFinite(declared) && declared > maxBytes) {
    await res.body?.cancel();
    return null;
  }
  if (!res.body) return "";
  const reader = res.body.getReader();
  const chunks: Uint8Array[] = [];
  let total = 0;
  for (;;) {
    const { done, value } = await reader.read();
    if (done) break;
    total += value.byteLength;
    if (total > maxBytes) {
      await reader.cancel();
      return null;
    }
    chunks.push(value);
  }
  const buf = new Uint8Array(total);
  let offset = 0;
  for (const chunk of chunks) {
    buf.set(chunk, offset);
    offset += chunk.byteLength;
  }
  return new TextDecoder().decode(buf);
}

/**
 * Fetch a component's source JSON from the preview origin. Rejects any URL outside
 * `previewOrigin`, never follows redirects, times out after 5 s and refuses bodies over 512 KB.
 */
export async function fetchSourceFiles(
  previewOrigin: string,
  sourcePath: string | null | undefined,
  options: SourceFetchOptions = {},
): Promise<SourceFetchResult> {
  const url = previewAssetUrl(previewOrigin, sourcePath);
  if (!url) {
    return sourcePath
      ? { ok: false, reason: "Source URL is not on the Kesai preview origin; refusing to fetch." }
      : { ok: false, reason: "No source bundle is published for this component." };
  }
  const doFetch = options.fetch ?? fetch;
  const maxBytes = options.maxBytes ?? SOURCE_MAX_BYTES;
  try {
    const res = await doFetch(url, {
      redirect: "manual",
      headers: { accept: "application/json" },
      signal: AbortSignal.timeout(options.timeoutMs ?? SOURCE_FETCH_TIMEOUT_MS),
    });
    if (!res.ok) {
      await res.body?.cancel();
      return { ok: false, reason: `Source bundle unavailable (HTTP ${res.status}).` };
    }
    const text = await readCapped(res, maxBytes);
    if (text === null) {
      const limit = maxBytes >= 1024 ? `${Math.round(maxBytes / 1024)} KB` : `${maxBytes} bytes`;
      return { ok: false, reason: `Source bundle exceeds ${limit}.` };
    }
    const parsed = sourceJsonSchema.safeParse(JSON.parse(text));
    if (!parsed.success) return { ok: false, reason: "Source bundle has an unexpected format." };
    return { ok: true, files: parsed.data.files };
  } catch (error) {
    const name = error instanceof Error ? error.name : "";
    if (name === "TimeoutError" || name === "AbortError") {
      return { ok: false, reason: "Source bundle fetch timed out." };
    }
    if (error instanceof SyntaxError) {
      return { ok: false, reason: "Source bundle is not valid JSON." };
    }
    return { ok: false, reason: "Source bundle could not be fetched." };
  }
}

// ---------------------------------------------------------------------------------------------
// Empty catalog (no DB configured)

export const emptyCatalog: CatalogProvider = {
  configured: false,
  searchComponents: async () => [],
  compare: async () => null,
  getComponent: async () => null,
  listLibraries: async () => [],
  getLibrary: async () => null,
  getPublicShortlist: async () => null,
  listTypes: async () => [],
};

// ---------------------------------------------------------------------------------------------
// Postgres catalog

function libraryLicence(lib: Pick<Library, "licence" | "licenceName" | "licenceClass">): string {
  return licenceLabel({
    licence: lib.licence ?? "",
    licenceName: lib.licenceName,
    licenceClass: lib.licenceClass,
  });
}

export function toComponentRecord(p: Preview, lib: Library | null): ComponentRecord {
  const credit = p.credit;
  return {
    id: p.id,
    lib: p.librarySlug,
    item: p.itemName,
    title: displayTitle(p.title, p.itemName),
    description: p.description,
    componentType: p.componentType,
    adapter: p.adapter,
    library: lib?.name ?? credit?.library ?? humanizeSlug(p.librarySlug),
    libraryStars: lib?.stars ?? null,
    framework: lib?.framework ?? null,
    featured: lib?.featured ?? false,
    licence: lib ? libraryLicence(lib) : (credit?.licence ?? "Licence not stated"),
    licenceClass: lib?.licenceClass ?? "not-stated",
    author: credit?.author ?? lib?.author ?? null,
    homepage: credit?.sourceUrl ?? lib?.homepage ?? null,
    sizeKB: p.sizeIncrementalGzipKb ?? p.sizeTotalGzipKb ?? null,
    sizeTotalKB: p.sizeTotalGzipKb ?? null,
    facts: { ...EMPTY_FACTS, ...(p.facts ?? {}) },
    installCmd: p.installCmd,
    previewPath: p.previewPath,
    sourceFile: p.sourceFile,
    cardLight: p.cardLight ?? null,
    cardDark: p.cardDark ?? null,
    thumbLight: p.thumbLight ?? null,
    thumbDark: p.thumbDark ?? null,
  };
}

function toLibraryRecord(lib: Library, previewCount: number): LibraryRecord {
  return {
    slug: lib.slug,
    name: lib.name,
    description: lib.description,
    adapter: lib.adapter,
    framework: lib.framework,
    licence: libraryLicence(lib),
    licenceClass: lib.licenceClass,
    stars: lib.stars,
    itemCount: lib.itemCount,
    previewCount,
    featured: lib.featured,
    homepage: lib.homepage,
    repo: lib.repo,
    author: lib.author,
    archived: lib.archived,
  };
}

async function previewCounts(db: Database, slugs: string[]): Promise<Map<string, number>> {
  if (!slugs.length) return new Map();
  const rows = await db
    .select({ slug: previews.librarySlug, n: count() })
    .from(previews)
    .where(and(inArray(previews.librarySlug, slugs), shownPreview()))
    .groupBy(previews.librarySlug);
  return new Map(rows.map((r) => [r.slug, Number(r.n)]));
}

async function componentsByIds(
  db: Database,
  ids: readonly string[],
  only?: SQL,
): Promise<ComponentRecord[]> {
  if (!ids.length) return [];
  const rows = await db
    .select({ preview: previews, library: libraries })
    .from(previews)
    .leftJoin(libraries, eq(previews.librarySlug, libraries.slug))
    .where(and(inArray(previews.id, [...ids]), only));
  const byId = new Map(rows.map((r) => [r.preview.id, toComponentRecord(r.preview, r.library)]));
  return ids.flatMap((id) => {
    const rec = byId.get(id);
    return rec ? [rec] : [];
  });
}

const sizeExpr = sql`coalesce(${previews.sizeIncrementalGzipKb}, ${previews.sizeTotalGzipKb})`;

function primitiveCondition(primitive: string): SQL {
  const prims = sql`${previews.facts} -> 'primitives'`;
  return sql`exists (select 1 from jsonb_array_elements_text(case when jsonb_typeof(${prims}) = 'array' then ${prims} else '[]'::jsonb end) as prim(v) where prim.v ilike ${likePattern(primitive)})`;
}

const MCP_CACHE_TTL_MS = 5 * 60_000;
const MCP_CACHE_MAX = 128;
const mcpReadCache = new Map<string, { value: unknown; expiresAt: number }>();

export function clearMcpReadCache(): void {
  mcpReadCache.clear();
}

/**
 * Cache resolved read-only query values in isolate memory.
 * Stores resolved values (never in-flight Promises) so Cloudflare Workers never shares I/O
 * handles across concurrent request boundaries.
 */
export async function cachedMcpRead<T>(
  key: string,
  load: () => Promise<T>,
  ttlMs = MCP_CACHE_TTL_MS,
): Promise<T> {
  const now = Date.now();
  const hit = mcpReadCache.get(key);
  if (hit && now < hit.expiresAt) return hit.value as T;
  if (hit) mcpReadCache.delete(key);
  const value = await load();
  if (mcpReadCache.size >= MCP_CACHE_MAX) {
    const oldest = mcpReadCache.keys().next().value;
    if (oldest !== undefined) mcpReadCache.delete(oldest);
  }
  mcpReadCache.set(key, { value, expiresAt: Date.now() + ttlMs });
  return value;
}

export function createDbCatalog(env: Env | undefined): CatalogProvider {
  const conn = connectionString(env);
  if (!conn) return emptyCatalog;
  const scope = dbCacheScope(env);

  const run = async <T>(label: string, fn: (db: Database) => Promise<T>): Promise<T> => {
    try {
      return await withDbClient(conn, fn, { max: 1 });
    } catch (error) {
      console.error(`[mcp] ${label} failed`, error);
      throw new CatalogError(label, error);
    }
  };
  const cached = <T>(key: string, label: string, fn: (db: Database) => Promise<T>): Promise<T> =>
    cachedMcpRead(`${scope}:${label}:${key}`, () => run(label, fn));

  return {
    configured: true,

    searchComponents: (search) =>
      cached(JSON.stringify(search), "searchComponents", async (db) => {
        const groups = searchTokenGroups(search.query);
        if (!groups.length) return [];

        const termCondition = (term: string): SQL => {
          const p = likePattern(term);
          return or(
            ilike(previews.title, p),
            ilike(previews.itemName, p),
            ilike(previews.componentType, p),
            ilike(previews.description, p),
            ilike(previews.librarySlug, p),
            ilike(libraries.name, p),
          ) as SQL;
        };
        const groupCondition = (group: readonly string[]): SQL => {
          const clauses = group.map(termCondition);
          return (clauses.length === 1 ? clauses[0] : or(...clauses)) as SQL;
        };
        const titleOrItemGroupCondition = (group: readonly string[]): SQL => {
          const clauses = group.flatMap((term) => {
            const p = likePattern(term);
            return [ilike(previews.title, p), ilike(previews.itemName, p)];
          });
          return (clauses.length === 1 ? clauses[0] : or(...clauses)) as SQL;
        };

        const groupConditions = groups.map(groupCondition);
        const filterConditions: (SQL | undefined)[] = [];
        if (search.type) filterConditions.push(eq(previews.componentType, search.type));
        if (search.adapter) filterConditions.push(eq(previews.adapter, search.adapter));
        if (search.licenceClass)
          filterConditions.push(eq(libraries.licenceClass, search.licenceClass));
        if (search.maxSizeKb !== undefined)
          filterConditions.push(sql`${sizeExpr} <= ${search.maxSizeKb}`);
        if (search.primitive) filterConditions.push(primitiveCondition(search.primitive));

        const phrase = likePattern(search.query.trim());
        const slug = typeSlug(search.query);
        const origTokens = meaningfulQueryTokens(search.query);
        const synonymSlugs = [...new Set(groups.flatMap((g) => g.map(typeSlug)).filter(Boolean))];
        const origTitleAll = and(
          ...origTokens.map((t) => {
            const p = likePattern(t);
            return or(ilike(previews.title, p), ilike(previews.itemName, p)) as SQL;
          }),
        ) as SQL;
        const origTitleAny = or(
          ...origTokens.flatMap((t) => {
            const p = likePattern(t);
            return [ilike(previews.title, p), ilike(previews.itemName, p)];
          }),
        ) as SQL;
        const origAnywhere = or(...origTokens.map(termCondition)) as SQL;
        const titleAnyGroup = or(...groups.map(titleOrItemGroupCondition)) as SQL;
        const exactSlugMatch = slug ? eq(previews.componentType, slug) : sql`false`;
        const partialSlugMatch = slug
          ? ilike(previews.componentType, likePattern(slug))
          : sql`false`;
        const synonymTypeMatch = synonymSlugs.length
          ? inArray(previews.componentType, synonymSlugs)
          : sql`false`;

        const rank = sql<number>`case
          when ${exactSlugMatch} then 0
          when ${previews.title} ilike ${phrase} or ${previews.itemName} ilike ${phrase} or (${origTitleAll}) then 1
          when ${partialSlugMatch} or (${origTitleAny}) then 2
          when ${origAnywhere} then 3
          when ${synonymTypeMatch} or (${titleAnyGroup}) then 4
          else 5 end`;

        // A component whose preview came out empty is still installable: it comes last, unless the
        // query is its name (and not just a type, which others show better).
        const named = sql`(lower(coalesce(${previews.title}, '')) = ${search.query.trim().toLowerCase()} or ${previews.itemName} = ${slug})`;
        const upfront = sql`(${shownPreview()} or (${named} and not ${exactSlugMatch}))`;

        const tier1Rows = await db
          .select({ preview: previews, library: libraries })
          .from(previews)
          .leftJoin(libraries, eq(previews.librarySlug, libraries.slug))
          .where(and(...groupConditions, ...filterConditions))
          .orderBy(
            desc(upfront),
            asc(rank),
            desc(libraries.featured),
            desc(libraries.rankingScore),
            asc(previews.id),
          )
          .limit(search.limit);

        const tier1 = tier1Rows.map((r) => toComponentRecord(r.preview, r.library));
        const minTarget = Math.min(3, search.limit);
        if (tier1.length >= minTarget || groups.length < 2) {
          return tier1;
        }

        // Tier 2 (ranked OR fallback): match any synonym group, deduped against Tier 1.
        const matchedCountSql = sql.join(
          groupConditions.map((cond) => sql`(case when ${cond} then 1 else 0 end)`),
          sql` + `,
        );
        const tier1Ids = tier1.map((c) => c.id);
        const notInTier1 = tier1Ids.length
          ? sql`not (${inArray(previews.id, tier1Ids)})`
          : undefined;
        const tier2Rows = await db
          .select({ preview: previews, library: libraries })
          .from(previews)
          .leftJoin(libraries, eq(previews.librarySlug, libraries.slug))
          .where(and(or(...groupConditions), notInTier1, ...filterConditions))
          .orderBy(
            desc(upfront),
            desc(matchedCountSql),
            asc(rank),
            desc(libraries.featured),
            desc(libraries.rankingScore),
            asc(previews.id),
          )
          .limit(search.limit - tier1.length);

        return [...tier1, ...tier2Rows.map((r) => toComponentRecord(r.preview, r.library))];
      }),

    compare: (type, { adapter, limit }) =>
      cached(`${type}:${adapter ?? ""}:${limit}`, "compare", async (db) => {
        const [set] = await db
          .select()
          .from(compareSets)
          .where(eq(compareSets.type, type))
          .limit(1);
        // Standalone icons and video lightboxes are told apart by name, which the query can't do.
        const trueToType = (e: ComponentRecord) =>
          !isCompareExcluded({ name: e.item, title: e.title }, type, e.lib);
        let entries: ComponentRecord[] = [];
        let source: CompareRecord["source"] = "type";
        if (set?.entryIds.length) {
          entries = (await componentsByIds(db, set.entryIds, comparablePreview())).filter(
            (e) => (!adapter || e.adapter === adapter) && trueToType(e),
          );
          source = "compare_set";
        }
        if (!entries.length) {
          const rows = await db
            .select({ preview: previews, library: libraries })
            .from(previews)
            .leftJoin(libraries, eq(previews.librarySlug, libraries.slug))
            .where(
              and(
                eq(previews.componentType, type),
                adapter ? eq(previews.adapter, adapter) : undefined,
                comparablePreview(),
              ),
            )
            .orderBy(desc(libraries.featured), desc(libraries.rankingScore), asc(previews.id))
            .limit(limit * 2);
          entries = rows.map((r) => toComponentRecord(r.preview, r.library)).filter(trueToType);
          source = "type";
        }
        if (!set && !entries.length) return null;
        return {
          type,
          label: set?.label || typeLabel(type),
          source,
          entries: entries.slice(0, limit),
        };
      }),

    getComponent: (id) =>
      cached(id, "getComponent", async (db) => {
        const parts = parseComponentId(id);
        if (!parts) return null;
        const [row] = await db
          .select({ preview: previews, library: libraries })
          .from(previews)
          .leftJoin(libraries, eq(previews.librarySlug, libraries.slug))
          .where(and(eq(previews.librarySlug, parts.lib), eq(previews.itemName, parts.item)))
          .limit(1);
        return row ? toComponentRecord(row.preview, row.library) : null;
      }),

    listLibraries: (search) =>
      cached(JSON.stringify(search), "listLibraries", async (db) => {
        const conditions: (SQL | undefined)[] = [];
        const q = search.query?.trim();
        if (q) {
          const p = likePattern(q);
          conditions.push(
            or(ilike(libraries.name, p), ilike(libraries.slug, p), ilike(libraries.description, p)),
          );
        }
        if (search.adapter) conditions.push(eq(libraries.adapter, search.adapter));
        if (search.licenceClass) conditions.push(eq(libraries.licenceClass, search.licenceClass));
        if (search.framework)
          conditions.push(ilike(libraries.framework, likePattern(search.framework.trim())));
        if (search.featuredOnly) conditions.push(eq(libraries.featured, true));
        if (search.hasPreviews) {
          conditions.push(
            sql`exists (select 1 from ${previews} where ${previews.librarySlug} = ${libraries.slug} and ${shownPreview()})`,
          );
        }
        const rows = await db
          .select()
          .from(libraries)
          .where(conditions.length ? and(...conditions) : undefined)
          .orderBy(desc(libraries.featured), desc(libraries.rankingScore), asc(libraries.name))
          .limit(search.limit);
        const counts = await previewCounts(
          db,
          rows.map((r) => r.slug),
        );
        return rows.map((l) => toLibraryRecord(l, counts.get(l.slug) ?? 0));
      }),

    getLibrary: (slug, { type, limit }) =>
      cached(`${slug}:${type ?? ""}:${limit}`, "getLibrary", async (db) => {
        const [lib] = await db.select().from(libraries).where(eq(libraries.slug, slug)).limit(1);
        if (!lib) return null;
        const [rows, [total]] = await Promise.all([
          db
            .select()
            .from(previews)
            .where(
              and(
                eq(previews.librarySlug, slug),
                type ? eq(previews.componentType, type) : undefined,
                shownPreview(),
              ),
            )
            .orderBy(asc(previews.componentType), asc(previews.itemName))
            .limit(limit),
          db
            .select({ all: count(), shown: sql<number>`count(*) filter (where ${shownPreview()})` })
            .from(previews)
            .where(eq(previews.librarySlug, slug)),
        ]);
        const shown = Number(total?.shown ?? 0);
        return {
          library: toLibraryRecord(lib, shown),
          previews: rows.map((p) => toComponentRecord(p, lib)),
          withoutPreview: Number(total?.all ?? 0) - shown,
        };
      }),

    getPublicShortlist: (slug) =>
      run("getPublicShortlist", async (db) => {
        const [list] = await db
          .select({ id: shortlists.id, slug: shortlists.slug, title: shortlists.title })
          .from(shortlists)
          .where(and(eq(shortlists.slug, slug), eq(shortlists.isPublic, true)))
          .limit(1);
        if (!list) return null;
        const itemRows = await db
          .select({ previewId: shortlistItems.previewId })
          .from(shortlistItems)
          .where(eq(shortlistItems.shortlistId, list.id))
          .orderBy(asc(shortlistItems.position), asc(shortlistItems.createdAt))
          .limit(100);
        return {
          slug: list.slug,
          title: list.title,
          entries: await componentsByIds(
            db,
            itemRows.map((r) => r.previewId),
          ),
        };
      }),

    listTypes: () =>
      cached("all", "listTypes", async (db) => {
        const [typeRows, setRows] = await Promise.all([
          db
            .select({
              type: previews.componentType,
              previewCount: count(),
              libraryCount: sql<number>`count(distinct ${previews.librarySlug})`,
            })
            .from(previews)
            .where(comparablePreview())
            .groupBy(previews.componentType),
          db.select({ type: compareSets.type, label: compareSets.label }).from(compareSets),
        ]);
        return mergeTypes(
          typeRows.map((r) => ({
            type: r.type,
            previewCount: Number(r.previewCount),
            libraryCount: Number(r.libraryCount),
          })),
          setRows,
        );
      }),
  };
}

/** Combine per-type preview counts with compare sets; compare-ready, widest types first. */
export function mergeTypes(
  counts: { type: string; previewCount: number; libraryCount: number }[],
  sets: { type: string; label: string }[],
): TypeSummary[] {
  const setLabels = new Map(sets.map((s) => [s.type, s.label]));
  const all = new Map<string, TypeSummary>();
  for (const c of counts) {
    all.set(c.type, {
      type: c.type,
      label: setLabels.get(c.type) || typeLabel(c.type),
      previewCount: c.previewCount,
      libraryCount: c.libraryCount,
      hasCompareSet: setLabels.has(c.type),
    });
  }
  for (const s of sets) {
    if (!all.has(s.type)) {
      all.set(s.type, {
        type: s.type,
        label: s.label || typeLabel(s.type),
        previewCount: 0,
        libraryCount: 0,
        hasCompareSet: true,
      });
    }
  }
  return [...all.values()].sort(
    (a, b) =>
      Number(b.hasCompareSet) - Number(a.hasCompareSet) ||
      b.libraryCount - a.libraryCount ||
      a.type.localeCompare(b.type),
  );
}
