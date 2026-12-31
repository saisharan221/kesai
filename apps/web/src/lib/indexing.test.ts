import { describe, expect, test } from "bun:test";
import { readFile } from "node:fs/promises";
import { filterIndexableSitemapEntries, MIN_INDEXABLE_LIBRARY_PREVIEWS } from "./indexing.ts";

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
