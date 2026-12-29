import { isCompareExcluded } from "@cc/core";
import { isLegacyPart } from "@cc/core/sites";
import {
  and,
  comparablePreview,
  count,
  eq,
  previews,
  shownPreview,
  siteParts,
  siteScreens,
  sites,
} from "@cc/db";
import { getComparePageData } from "./catalog.server.ts";
import { isDbConfigured, withDb } from "./db.server.ts";
import {
  MIN_INDEXABLE_LIBRARY_PREVIEWS,
  resolveCatalogPage,
  type SitemapEligibility,
} from "./indexing.ts";
import { encodePathSegment } from "./seo.ts";
import { sitePath } from "./sites.ts";
import { TtlCache } from "./ttl-cache.ts";

/** Keep catalog outages as errors, never as false not-found responses. */
export function getComparisonPageForRoute(type: string) {
  return resolveCatalogPage(
    isDbConfigured(),
    () => getComparePageData(type),
    () =>
      withDb(async (db) => {
        const rows = await db
          .select({ name: previews.itemName, title: previews.title, lib: previews.librarySlug })
          .from(previews)
          .where(and(eq(previews.componentType, type), comparablePreview()));
        return rows.some((row) => !isCompareExcluded(row, type, row.lib));
      }),
  );
}

const eligibilityCache = new TtlCache<SitemapEligibility>({
  ttlMs: 60 * 60_000,
  maxEntries: 2,
});

/** Match library head and sitePageOf rules without one page query per sitemap URL. */
export async function getSitemapEligibility(): Promise<SitemapEligibility> {
  if (!isDbConfigured()) return { libraryPaths: new Set(), sitePaths: new Set() };
  return eligibilityCache.getOrLoad("eligibility", async () => {
    const result = await withDb(async (db) => {
      const [libraryRows, siteRows] = await Promise.all([
        db
          .select({ slug: previews.librarySlug, n: count() })
          .from(previews)
          .where(shownPreview())
          .groupBy(previews.librarySlug),
        db
          .select({ slug: sites.slug, part: siteParts })
          .from(sites)
          .innerJoin(siteParts, eq(siteParts.siteSlug, sites.slug))
          .innerJoin(siteScreens, eq(siteParts.screenId, siteScreens.id))
          .where(
            and(
              eq(sites.archived, false),
              eq(sites.legacy, false),
              eq(siteParts.status, "approved"),
            ),
          ),
      ]);
      return {
        libraryPaths: new Set(
          libraryRows
            .filter((row) => Number(row.n) >= MIN_INDEXABLE_LIBRARY_PREVIEWS)
            .map((row) => `/libraries/${encodePathSegment(row.slug)}`),
        ),
        sitePaths: new Set(
          siteRows
            .filter(
              ({ part }) => !(typeof part.legacy === "boolean" ? part.legacy : isLegacyPart(part)),
            )
            .flatMap(({ slug, part }) => [
              sitePath(slug),
              ...(part.kit ? [sitePath(slug, part.slug)] : []),
            ]),
        ),
      };
    });
    // Do not serve a successful, incomplete sitemap during a failed database read.
    if (!result) throw new Error("Sitemap eligibility temporarily unavailable");
    return result;
  });
}
