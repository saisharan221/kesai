/** Match the library detail route's existing preview threshold. */
export const MIN_INDEXABLE_LIBRARY_PREVIEWS = 3;

/** `/components/<type>` pages with fewer previews than this stay out of search and the sitemap. */
export const MIN_INDEXABLE_TYPE_PREVIEWS = 3;

/** With fewer libraries than this there is nothing to compare: the page stays up, unlisted. */
export const MIN_COMPARED_LIBRARIES = 2;

export interface SitemapEligibility {
  libraryPaths: ReadonlySet<string>;
  /** Products with an approved part, and the pages of the parts that can be installed. */
  sitePaths: ReadonlySet<string>;
}

/** Preserve order and lastmod; filter only route families with explicit eligibility rules. */
export function filterIndexableSitemapEntries<T extends { path: string }>(
  entries: readonly T[],
  eligibility: SitemapEligibility,
): T[] {
  return entries.filter((entry) => {
    if (entry.path.startsWith("/libraries/")) return eligibility.libraryPaths.has(entry.path);
    if (entry.path === "/sites") return eligibility.sitePaths.size > 0;
    if (entry.path.startsWith("/sites/")) return eligibility.sitePaths.has(entry.path);
    return true;
  });
}

/** A failed catalog read is not proof that a URL does not exist. */
export async function resolveCatalogPage<T>(
  configured: boolean,
  read: () => Promise<T | null>,
  exists: () => Promise<boolean | null>,
): Promise<T | null> {
  if (!configured) return null;
  const page = await read();
  if (page !== null) return page;
  // The existing catalog reader catches DB errors. Independently prove absence before 404.
  if ((await exists()) !== false) throw new Error("Catalog page temporarily unavailable");
  return null;
}
