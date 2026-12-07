// Deterministic in-memory `CatalogProvider` with the same filtering/ranking semantics as the
// Postgres catalog. Used by tests and handy for local experiments without a database.
import { typeLabel } from "@cc/core";
import {
  type CatalogProvider,
  type ComponentRecord,
  componentPassesFilters,
  componentRank,
  countMatchedGroups,
  type LibraryRecord,
  libraryMatches,
  mergeTypes,
  searchTokenGroups,
} from "./data.ts";

export interface MemoryCatalogData {
  components: ComponentRecord[];
  libraries: LibraryRecord[];
  compareSets?: { type: string; label: string; entryIds: string[] }[];
  shortlists?: { slug: string; title: string; isPublic: boolean; previewIds: string[] }[];
}

export function createMemoryCatalog(data: MemoryCatalogData): CatalogProvider {
  const byId = new Map(data.components.map((c) => [c.id, c]));
  const sets = data.compareSets ?? [];
  const lists = data.shortlists ?? [];
  const pick = (ids: string[]) =>
    ids.flatMap((id) => {
      const found = byId.get(id);
      return found ? [found] : [];
    });
  const previewCount = (slug: string) => data.components.filter((c) => c.lib === slug).length;
  const byFeatured = (a: ComponentRecord, b: ComponentRecord) =>
    Number(b.featured) - Number(a.featured) || a.id.localeCompare(b.id);

  return {
    configured: true,
    async searchComponents(search) {
      const groups = searchTokenGroups(search.query);
      if (!groups.length) return [];
      const filtered = data.components.filter((c) => componentPassesFilters(c, search));
      const rankCmp = (a: ComponentRecord, b: ComponentRecord) =>
        componentRank(a, search.query) - componentRank(b, search.query) || byFeatured(a, b);

      // Tier 1: strict AND of synonym groups.
      const tier1 = filtered
        .filter((c) => countMatchedGroups(c, groups) === groups.length)
        .sort(rankCmp)
        .slice(0, search.limit);

      const minTarget = Math.min(3, search.limit);
      if (tier1.length >= minTarget || groups.length < 2) {
        return tier1;
      }

      // Tier 2: ranked OR fallback (at least 1 synonym group matches), deduped against Tier 1.
      const seen = new Set(tier1.map((c) => c.id));
      const tier2 = filtered
        .filter((c) => !seen.has(c.id))
        .map((c) => ({ c, matched: countMatchedGroups(c, groups) }))
        .filter((x) => x.matched > 0)
        .sort((a, b) => b.matched - a.matched || rankCmp(a.c, b.c))
        .map((x) => x.c);

      return [...tier1, ...tier2].slice(0, search.limit);
    },
    async compare(type, { adapter, limit }) {
      const set = sets.find((s) => s.type === type);
      const keep = (c: ComponentRecord) => !adapter || c.adapter === adapter;
      let entries = set ? pick(set.entryIds).filter(keep) : [];
      let source: "compare_set" | "type" = "compare_set";
      if (!entries.length) {
        entries = data.components
          .filter((c) => c.componentType === type && keep(c))
          .sort(byFeatured);
        source = "type";
      }
      if (!set && !entries.length) return null;
      return {
        type,
        label: set?.label || typeLabel(type),
        source,
        entries: entries.slice(0, limit),
      };
    },
    async getComponent(id) {
      return byId.get(id.trim()) ?? null;
    },
    async listLibraries(search) {
      return data.libraries
        .filter((l) => libraryMatches(l, search))
        .map((l) => ({ ...l, previewCount: previewCount(l.slug) }))
        .filter((l) => !search.hasPreviews || l.previewCount > 0)
        .sort((a, b) => Number(b.featured) - Number(a.featured) || a.name.localeCompare(b.name))
        .slice(0, search.limit);
    },
    async getLibrary(slug, { type, limit }) {
      const library = data.libraries.find((l) => l.slug === slug);
      if (!library) return null;
      const all = data.components.filter((c) => c.lib === slug);
      return {
        library: { ...library, previewCount: all.length },
        previews: all
          .filter((c) => !type || c.componentType === type)
          .sort(
            (a, b) =>
              a.componentType.localeCompare(b.componentType) || a.item.localeCompare(b.item),
          )
          .slice(0, limit),
      };
    },
    async getPublicShortlist(slug) {
      const list = lists.find((l) => l.slug === slug && l.isPublic);
      return list ? { slug: list.slug, title: list.title, entries: pick(list.previewIds) } : null;
    },
    async listTypes() {
      const counts = new Map<string, { previewCount: number; libs: Set<string> }>();
      for (const c of data.components) {
        const entry = counts.get(c.componentType) ?? { previewCount: 0, libs: new Set<string>() };
        entry.previewCount += 1;
        entry.libs.add(c.lib);
        counts.set(c.componentType, entry);
      }
      return mergeTypes(
        [...counts].map(([type, v]) => ({
          type,
          previewCount: v.previewCount,
          libraryCount: v.libs.size,
        })),
        sets,
      );
    },
  };
}
