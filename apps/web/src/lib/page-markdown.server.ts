// Reads what page-markdown.ts writes: the data behind each address, the same as its HTML page has.
import {
  getComparePageData,
  getComponentDetail,
  getComponentTypePageData,
  getLibraryDetail,
  listCompareSets,
  listComponentTypes,
  listLibraries,
} from "./catalog.server.ts";
import { isDbConfigured } from "./db.server.ts";
import {
  comparisonPage,
  comparisonsPage,
  componentPage,
  librariesPage,
  libraryPage,
  type MarkdownContext,
  type PageMarkdown,
  partPage,
  patternPage,
  productPage,
  sectionPage,
  sectionsPage,
  teardownsPage,
  typePage,
  typesPage,
} from "./page-markdown.ts";
import { getSitePage, listSites } from "./sites.server.ts";
import { partSlug } from "./sites.ts";

type Found = PageMarkdown | null;

/** These lists are never empty: a failed read is answered with [] (catalog.server.ts). */
function filled<T>(rows: T[], what: string): T[] {
  if (!rows.length) throw new Error(`No ${what} could be read`);
  return rows;
}

async function compare([type, ...more]: string[], ctx: MarkdownContext) {
  if (!type) return comparisonsPage(filled(await listCompareSets(), "comparisons"), ctx);
  const page = more.length ? null : await getComparePageData(type);
  return page && comparisonPage(page, ctx);
}

async function components([type, ...more]: string[], ctx: MarkdownContext) {
  if (!type) return typesPage(filled(await listComponentTypes(), "component types"), ctx);
  const page = more.length ? null : await getComponentTypePageData(type);
  return page && typePage(page, ctx);
}

async function libraries([slug, ...more]: string[], ctx: MarkdownContext) {
  if (!slug) return librariesPage(filled(await listLibraries(), "libraries"), ctx);
  const page = more.length ? null : await getLibraryDetail(slug);
  return page && libraryPage(page, ctx);
}

/** Item names may be nested: /c/<lib>/forms/date-picker. */
async function component([lib, ...item]: string[], ctx: MarkdownContext) {
  const page = lib && item.length ? await getComponentDetail(lib, item.join("/")) : null;
  return page && componentPage(page, ctx);
}

async function sites([slug, second, ...more]: string[], ctx: MarkdownContext): Promise<Found> {
  if (more.length) return null;
  if (!slug || (slug === "patterns" && !second)) return teardownsPage(await listSites(), ctx);
  if (slug === "patterns") return patternPage(second ?? "", await listSites(), ctx);
  const page = await getSitePage(slug);
  if (!page || !second) return page && productPage(page, ctx);
  const part = page.parts.find((p) => partSlug(p.key) === second);
  return part ? partPage(page, part, ctx) : null;
}

/** The sections of landing pages. They are part of the build, so this needs no catalogue. */
async function sections([slug, ...more]: string[], ctx: MarkdownContext): Promise<Found> {
  const core = await import("@cc/core/sections");
  if (!slug) {
    const kinds = core
      .sectionKindCounts()
      .filter((k) => k.count > 0)
      .map((k) => ({ ...k, sections: core.SECTIONS.filter((s) => s.kind === k.kind) }));
    return sectionsPage(kinds, ctx);
  }
  const section = more.length ? undefined : core.getSection(slug);
  if (!section) return null;
  const source = section.extracted ? (core.getSectionSource(section.extracted) ?? null) : null;
  return sectionPage(section, { kindLabel: core.SECTION_KIND_LABELS[section.kind], source }, ctx);
}

const FROM_CATALOGUE: Record<string, (rest: string[], ctx: MarkdownContext) => Promise<Found>> = {
  compare,
  components,
  libraries,
  c: component,
  sites,
};

/**
 * The page at `path`: null when there is none, undefined when this isn't a page made of data (or
 * there is no catalogue to read, as in a preview deploy). A failed read throws.
 */
export async function pageMarkdown(
  path: string,
  ctx: MarkdownContext,
): Promise<PageMarkdown | null | undefined> {
  const [first = "", ...rest] = path.slice(1).split("/").map(decodeURIComponent);
  if (first === "sections") return sections(rest, ctx);
  const read = FROM_CATALOGUE[first];
  return read && isDbConfigured() ? read(rest, ctx) : undefined;
}
