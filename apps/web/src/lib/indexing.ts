/** A library's page is worth finding with this many components to look at. */
export const MIN_INDEXABLE_LIBRARY_PREVIEWS = 3;

/** Or with this many to read through, each with its type and its install command. */
export const MIN_INDEXABLE_LIBRARY_ITEMS = 20;

/** Asked by the page itself and by the sitemap, so the two never disagree. */
export function isIndexableLibrary({ previews, items }: { previews: number; items: number }) {
  return previews >= MIN_INDEXABLE_LIBRARY_PREVIEWS || items >= MIN_INDEXABLE_LIBRARY_ITEMS;
}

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
