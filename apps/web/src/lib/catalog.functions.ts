// Client-safe server functions for route loaders. The `.server.ts` imports are only referenced
// inside handlers, which the Start compiler strips from the client bundle (RPC stubs remain).
import type { CompareEntry } from "@cc/core";
import { notFound } from "@tanstack/react-router";
import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import {
  type ChromeSummary,
  type CompareHubSet,
  EMPTY_ROOT_SHELL,
  getCatalogNav,
  getChromeSummary,
  getCompareHubData,
  getComparePageData,
  getComponentDetail,
  getComponentTypePageData,
  getLibraryDetail,
  getLibraryFacets,
  getPreviewsByIds,
  getRootShellData,
  listComponentTypes,
  listLibraries,
  type SearchHit,
  type SearchKind,
  searchCatalog,
} from "./catalog.server.ts";
import { isDbConfigured, orWithout } from "./db.server.ts";
import { getClerkPublishableKey, serverEnv } from "./env.server.ts";
import { previewIdsInput } from "./schemas.ts";
import { countTeardowns } from "./sites.server.ts";

const slugSchema = z.string().trim().min(1).max(200);

export const fetchComparePage = createServerFn({ method: "GET" })
  .validator(z.object({ type: slugSchema }))
  .handler(async ({ data }) => {
    const dbConfigured = isDbConfigured();
    const page = await getComparePageData(data.type);
    if (dbConfigured && !page) throw notFound();
    return { dbConfigured, page };
  });

export const fetchLibraries = createServerFn({ method: "GET" }).handler(async () => ({
  dbConfigured: isDbConfigured(),
  libraries: await listLibraries(),
}));

export const fetchLibraryDetail = createServerFn({ method: "GET" })
  .validator(z.object({ slug: slugSchema }))
  .handler(async ({ data }) => ({
    dbConfigured: isDbConfigured(),
    detail: await getLibraryDetail(data.slug),
  }));

export const fetchComponentDetail = createServerFn({ method: "GET" })
  .validator(z.object({ lib: slugSchema, item: z.string().trim().min(1).max(400) }))
  .handler(async ({ data }) => ({
    dbConfigured: isDbConfigured(),
    detail: await getComponentDetail(data.lib, data.item),
  }));

export const fetchPreviewsByIds = createServerFn({ method: "POST" })
  .validator(previewIdsInput)
  .handler(({ data }) => getPreviewsByIds(data.ids));

const typeSchema = z
  .string()
  .trim()
  .min(1)
  .max(80)
  .regex(/^[a-z0-9-]+$/);

export interface ChromeData extends ChromeSummary {
  /** `owner/repo` for the footer's GitHub link. */
  githubRepo: string;
  /** Where the blog lives, when a CMS is configured; null hides blog links. */
  cmsOrigin: string | null;
  /** Products with published parts; 0 hides links to Teardowns. */
  teardownCount: number;
}

/**
 * Header, rail and footer data (counts, popular comparisons, top libraries). Like the rest of the
 * shell, a page can do without it.
 */
export const fetchChromeSummary = createServerFn({ method: "GET" }).handler(
  async (): Promise<ChromeData> => {
    const env = serverEnv();
    const [summary, teardownCount] = await Promise.all([
      orWithout(getChromeSummary(), EMPTY_ROOT_SHELL.chrome),
      orWithout(countTeardowns(), 0),
    ]);
    return {
      ...summary,
      teardownCount,
      githubRepo: env.GITHUB_REPO,
      cmsOrigin:
        env.CMS_ORIGIN ??
        (env.WEBFLOW_API_TOKEN && env.WEBFLOW_COLLECTION_ID ? "https://api.webflow.com" : null),
    };
  },
);

export const fetchCompareHub = createServerFn({ method: "GET" }).handler(async () => ({
  dbConfigured: isDbConfigured(),
  sets: await getCompareHubData(),
}));

/** Root shell payload (auth key, chrome summary, sidebar nav, library facets) in one RPC. */
export const fetchRootShell = createServerFn({ method: "GET" }).handler(async () => {
  const env = serverEnv();
  const [shell, teardownCount] = await Promise.all([
    orWithout(getRootShellData(), EMPTY_ROOT_SHELL),
    orWithout(countTeardowns(), 0),
  ]);
  return {
    clerkPublishableKey: getClerkPublishableKey(env),
    chrome: {
      ...shell.chrome,
      teardownCount,
      githubRepo: env.GITHUB_REPO,
      cmsOrigin:
        env.CMS_ORIGIN ??
        (env.WEBFLOW_API_TOKEN && env.WEBFLOW_COLLECTION_ID ? "https://api.webflow.com" : null),
    } satisfies ChromeData,
    navTypes: shell.navTypes,
    libraryFacets: shell.libraryFacets,
  };
});

/** Types with counts for the /compare and /components sidebar (no tiles; cached per isolate). */
export const fetchCatalogNav = createServerFn({ method: "GET" }).handler(async () => {
  const [types, libraryFacets] = await Promise.all([getCatalogNav(), getLibraryFacets()]);
  return { types, libraryFacets };
});

export const fetchComponentTypes = createServerFn({ method: "GET" }).handler(async () => ({
  dbConfigured: isDbConfigured(),
  types: await listComponentTypes(),
}));

export const fetchComponentTypePage = createServerFn({ method: "GET" })
  .validator(z.object({ type: typeSchema }))
  .handler(async ({ data }) => ({
    dbConfigured: isDbConfigured(),
    page: await getComponentTypePageData(data.type),
  }));

/** How many hits the shareable `/search` page shows (⌘K keeps its shorter list). */
const SEARCH_PAGE_LIMIT = 40;

/** What matched, in the shapes the cards on the other catalogue pages take. */
export interface SearchPageData {
  q: string;
  dbConfigured: boolean;
  sets: CompareHubSet[];
  components: CompareEntry[];
  libraries: SearchHit[];
  sites: SearchHit[];
  /** Popular comparisons, for a page without a query or without a match. */
  popular: CompareHubSet[];
}

/** `/search?q=` results, plus popular comparisons to jump into when the query is empty. */
export const fetchSearchResults = createServerFn({ method: "GET" })
  .validator(z.object({ q: z.string().max(200).default("") }))
  .handler(async ({ data }): Promise<SearchPageData> => {
    const q = data.q.trim().slice(0, 64);
    const hits = q ? await searchCatalog(q, SEARCH_PAGE_LIMIT) : [];
    const of = (kind: SearchKind) => hits.filter((h) => h.kind === kind);
    const ids = (kind: SearchKind) => of(kind).map((h) => h.id.slice(kind.length + 1));
    const [hub, components] = await Promise.all([
      getCompareHubData(),
      getPreviewsByIds(ids("component")),
    ]);
    return {
      q,
      dbConfigured: isDbConfigured(),
      sets: ids("compare").flatMap((type) => hub.find((s) => s.type === type) ?? []),
      components,
      libraries: of("library"),
      sites: of("site"),
      popular: hits.length ? [] : hub.slice(0, 8),
    };
  });
