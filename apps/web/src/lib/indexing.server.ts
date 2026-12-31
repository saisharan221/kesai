import { isLegacyPart } from "@cc/core/sites";
import {
  and,
  count,
  eq,
  libraries,
  previews,
  shownPreview,
  siteParts,
  siteScreens,
  sites,
} from "@cc/db";
import { isDbConfigured, withDb } from "./db.server.ts";
import { isIndexableLibrary, type SitemapEligibility } from "./indexing.ts";
import { encodePathSegment } from "./seo.ts";
import { sitePath } from "./sites.ts";
import { TtlCache } from "./ttl-cache.ts";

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
          .select({
            slug: libraries.slug,
            items: libraries.itemCount,
            previews: count(previews.id),
          })
          .from(libraries)
          .leftJoin(previews, and(eq(previews.librarySlug, libraries.slug), shownPreview()))
          .groupBy(libraries.slug, libraries.itemCount),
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
            .filter((row) =>
              isIndexableLibrary({ previews: Number(row.previews), items: row.items }),
            )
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
