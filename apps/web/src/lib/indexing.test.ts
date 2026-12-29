import { describe, expect, test } from "bun:test";
import { readFile } from "node:fs/promises";
import {
  filterIndexableSitemapEntries,
  MIN_INDEXABLE_LIBRARY_PREVIEWS,
  resolveCatalogPage,
} from "./indexing.ts";

const eligibility = {
  libraryPaths: new Set(["/libraries/ready"]),
  sitePaths: new Set(["/sites/ready"]),
};

describe("sitemap route eligibility", () => {
  test("removes noindex libraries and absent teardowns, preserving other entries", () => {
    const paths = [
      "/",
      "/libraries",
      "/libraries/ready",
      "/libraries/thin",
      "/sites",
      "/sites/ready",
      "/sites/missing",
      "/compare/combobox",
      "/c/lib/item",
      "/blog/post",
    ];
    const entries = paths.map((path) => ({ path, lastmod: "2026-12-21" }));
    const kept = filterIndexableSitemapEntries(entries, eligibility);
    expect(kept.map((entry) => entry.path)).toEqual(
      paths.filter((path) => path !== "/libraries/thin" && path !== "/sites/missing"),
    );
    expect(kept[0]).toBe(entries[0]);
    expect(entries).toHaveLength(paths.length);
    expect(kept.every((entry) => entry.lastmod === "2026-12-21")).toBe(true);
  });

  test("empty eligibility preserves static index pages and unrelated routes", () => {
    const entries = ["/libraries", "/compare/button", "/libraries/empty", "/sites/empty"].map(
      (path) => ({ path }),
    );
    expect(
      filterIndexableSitemapEntries(entries, { libraryPaths: new Set(), sitePaths: new Set() }),
    ).toEqual(entries.slice(0, 2));
  });

  test("Teardowns is listed once something is published", () => {
    const entries = [{ path: "/" }, { path: "/sites" }];
    const none = { libraryPaths: new Set<string>(), sitePaths: new Set<string>() };
    expect(filterIndexableSitemapEntries(entries, none)).toEqual([{ path: "/" }]);
    expect(filterIndexableSitemapEntries(entries, eligibility)).toEqual(entries);
  });

  test("preview threshold remains aligned with library robots metadata", async () => {
    expect(MIN_INDEXABLE_LIBRARY_PREVIEWS).toBe(3);
    const source = await readFile(
      new URL("../routes/libraries/$slug.tsx", import.meta.url),
      "utf8",
    );
    expect(source).toContain("previewCount < 3");
  });
});

describe("comparison absence versus catalog outage", () => {
  test("keeps no-database development mode", async () => {
    const unexpected = async (): Promise<never> => {
      throw new Error("must not query");
    };
    expect(await resolveCatalogPage(false, unexpected, unexpected)).toBeNull();
  });

  test("returns existing comparison without a second query", async () => {
    const page = { entries: ["combobox"] };
    expect(
      await resolveCatalogPage(
        true,
        async () => page,
        async () => {
          throw new Error("must not probe");
        },
      ),
    ).toBe(page);
  });

  test("only proven absence returns null for a not-found response", async () => {
    expect(
      await resolveCatalogPage(
        true,
        async () => null,
        async () => false,
      ),
    ).toBeNull();
  });

  test("known page with an empty fallback must not become a 404", async () => {
    await expect(
      resolveCatalogPage(
        true,
        async () => null,
        async () => true,
      ),
    ).rejects.toThrow("temporarily unavailable");
  });

  test("unknown connection state must not become a 404", async () => {
    await expect(
      resolveCatalogPage(
        true,
        async () => null,
        async () => null,
      ),
    ).rejects.toThrow("temporarily unavailable");
  });

  test("database probe failures propagate", async () => {
    await expect(
      resolveCatalogPage(
        true,
        async () => null,
        async () => {
          throw new Error("database offline");
        },
      ),
    ).rejects.toThrow("database offline");
  });

  test("initial read failures propagate", async () => {
    await expect(
      resolveCatalogPage(
        true,
        async () => {
          throw new Error("database offline");
        },
        async () => false,
      ),
    ).rejects.toThrow("database offline");
  });

  test("comparison server function handles the missing-page result", async () => {
    const source = await readFile(new URL("./catalog.functions.ts", import.meta.url), "utf8");
    expect(source).toContain("getComparisonPageForRoute(data.type)");
    expect(source).toContain("if (dbConfigured && !page) throw notFound()");
  });
});
